"""Bounded, resumable external Codex CLI workflow. No API keys or simulated agents."""
from __future__ import annotations
import argparse, concurrent.futures, contextlib, datetime as dt, hashlib, json, os
from pathlib import Path
import shutil, signal, subprocess, sys, threading, time

ROOT = Path(__file__).resolve().parents[1]
STATES = {'PENDING','READY','RUNNING','REVIEWING','REPAIRING','ACCEPTED','BLOCKED'}

def stamp():
    return dt.datetime.now(dt.timezone.utc).isoformat()

def atomic(path, obj):
    path = Path(path); path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix+'.tmp')
    with tmp.open('w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2); f.flush(); os.fsync(f.fileno())
    for attempt in range(20):
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            if attempt==19: raise
            time.sleep(min(.05*(attempt+1),.5))

def command(args, cwd=ROOT, timeout=90):
    r = subprocess.run(args, cwd=cwd, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout)
    if r.returncode: raise RuntimeError(f'{args[0]} failed: {r.stderr[-2000:]} {r.stdout[-1000:]}')
    return r.stdout.strip()

def within(path, base=ROOT):
    return Path(path).resolve().is_relative_to(base.resolve())

def owns(path, allowed):
    return any(path == p.rstrip('/') or path.startswith(p.rstrip('/')+'/') for p in allowed)

def overlaps(left, right):
    return any(owns(a,[b]) or owns(b,[a]) for a in left for b in right)

def stop_owned_pid(pid, tree):
    # Never kill an arbitrary reused PID: verify it is our CLI with the exact worktree.
    if os.name=='nt':
        ps=f"[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $p=Get-CimInstance Win32_Process -Filter 'ProcessId = {int(pid)}'; if($p){{$p | Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress}}"
        r=subprocess.run(['powershell','-NoProfile','-Command',ps],capture_output=True,text=True,encoding='utf-8',errors='replace')
        if r.stdout.strip():
            data=json.loads(r.stdout)
            if 'codex' in (data.get('CommandLine') or '').lower() and str(tree).lower() in (data.get('CommandLine') or '').lower():
                subprocess.run(['taskkill','/PID',str(pid),'/T','/F'],capture_output=True)

def collect_log(log):
    ids=[]; usage=[]
    if Path(log).exists():
        for line in Path(log).read_text(encoding='utf-8',errors='replace').splitlines():
            with contextlib.suppress(ValueError):
                e=json.loads(line)
                if e.get('type')=='thread.started': ids.append(e.get('thread_id'))
                if e.get('usage'): usage.append(e['usage'])
    return ids,usage

def resource_failure(log):
    path=Path(log)
    if not path.exists(): return None
    for line in reversed(path.read_text(encoding='utf-8',errors='replace').splitlines()):
        with contextlib.suppress(ValueError):
            event=json.loads(line)
            if event.get('type') in ['error','turn.failed']:
                message=event.get('message') or event.get('error',{}).get('message','')
                if any(s in message.lower() for s in ['usage limit','insufficient_quota','quota exceeded','usage_limit','not authenticated','authentication required']): return message
    return None

def source_hash(tree):
    digest=hashlib.sha256()
    files=[]
    for directory in ['src','scripts']:
        if (tree/directory).exists(): files.extend(p for p in (tree/directory).rglob('*') if p.is_file() and '__pycache__' not in p.parts)
    files.extend(tree/p for p in ['package.json','package-lock.json','index.html','Start-HPRL.ps1','Start-HPRL.cmd','RESEARCH.md','STORYBOARD.md','TALK_SCRIPT.md','DESIGN.md'] if (tree/p).exists())
    for p in sorted(files): digest.update(str(p.relative_to(tree)).encode()); digest.update(p.read_bytes())
    return digest.hexdigest()

def npm_args(*arguments):
    exe=shutil.which('npm.cmd') or shutil.which('npm')
    if not exe: raise RuntimeError('npm unavailable')
    cli=Path(exe).parent/'node_modules/npm/bin/npm-cli.js'
    if cli.exists(): return [shutil.which('node') or 'node',str(cli),*arguments]
    return [exe,*arguments]

def validate_report(report, tree):
    required = ['task_id','reviewer_role','git_version','passed','scores','evidence','issues','unverified']
    if any(k not in report for k in required): raise ValueError('Review schema missing fields')
    if type(report['passed']) is not bool or not isinstance(report['issues'],list): raise ValueError('Invalid report types')
    if not report['evidence']: raise ValueError('Review has no evidence')
    for e in report['evidence']:
        if not isinstance(e, dict) or not e.get('path') or not e.get('observation'): raise ValueError('Evidence requires path and observation')
        p = Path(e['path']); p = p if p.is_absolute() else tree / p
        if not p.exists(): raise ValueError(f'Missing evidence {p}')
    for issue in report['issues']:
        if issue.get('severity') not in ['blocker','major','minor']: raise ValueError('Invalid severity')
        if any(not issue.get(k) for k in ['page','defect','recommendation','recheck']): raise ValueError('Incomplete issue evidence')
    if report['passed'] and any(i['severity'] in ['blocker','major'] for i in report['issues']): raise ValueError('Passed review with major defects')
    if report.get('visual_review') and not report.get('images_viewed'): raise ValueError('No image observation')

class Scheduler:
    def __init__(self, plan, state_path, max_completions=None, recover_resources=False):
        self.config = json.loads((ROOT/'workflow/config.json').read_text(encoding='utf-8'))
        self.plan_path = Path(plan).resolve(); self.path = Path(state_path).resolve()
        self.tasks = json.loads(self.plan_path.read_text(encoding='utf-8'))['tasks']
        self.state = json.loads(self.path.read_text(encoding='utf-8')) if self.path.exists() else {
            'started':stamp(), 'elapsed_seconds':0, 'sessions':0, 'tasks':{}, 'events':[], 'status':'RUNNING'}
        for t in self.tasks:
            self.state['tasks'].setdefault(t['id'], dict(t, status='PENDING', attempts=0, sessions=[], review_results=[]))
            if self.state['tasks'][t['id']]['status']=='PENDING':
                self.state['tasks'][t['id']].update(t)
        for t in self.state['tasks'].values():
            if t['status'] in ['RUNNING','READY']:
                if t.get('pid'): stop_owned_pid(t['pid'],t.get('worktree',''))
                oldlog=ROOT/'logs'/f"{t['id']}-a{t['attempts']}.jsonl"
                ids,usage=collect_log(oldlog); t['sessions']+=list(set(ids)-set(t['sessions']))
                t.setdefault('recovered_usage',[]).extend(usage)
                events=[]
                if oldlog.exists():
                    for line in oldlog.read_text(encoding='utf-8',errors='replace').splitlines():
                        with contextlib.suppress(ValueError): events.append(json.loads(line))
                if events and events[-1].get('type')=='turn.completed':
                    recovered=dict(exit_code=None,turn_completed=True,recovered_after_coordinator_crash=True,session_ids=ids,usage=usage,log=str(oldlog.relative_to(ROOT)),stderr=str(oldlog.with_suffix('.stderr.txt').relative_to(ROOT)))
                    if not any(r.get('log')==recovered['log'] for r in t.get('runs',[])): t.setdefault('runs',[]).append(recovered)
                    t['completed_artifacts_to_validate']=True
                t['status']='PENDING'; t['interrupted_at']=stamp()
        bp=ROOT/'workflow/budget.json'
        self.budget=json.loads(bp.read_text()) if bp.exists() else {
            'started':self.state['started'], 'sessions':sum(json.loads(p.read_text(encoding='utf-8'))['sessions'] for p in (ROOT/'workflow').glob('state*.json')),
            'limit':self.config['max_sessions']}
        self.budget_path=bp
        # Keep the finite active-runtime budget; account quota downtime is excluded.
        if 'active_seconds' not in self.budget:
            self.budget['active_seconds']=sum(json.loads(p.read_text(encoding='utf-8')).get('elapsed_seconds',0) for p in (ROOT/'workflow').glob('state*.json'))
            self.budget['accounting']='cumulative scheduler active runtime; quota/offline downtime excluded'
        self.budget_base=self.budget['active_seconds']; self.budget_clock=time.monotonic()
        self.deadline=time.time()+max(0,self.config['max_hours']*3600-self.budget_base)
        atomic(bp,self.budget)
        self.max_completions=max_completions; self.completed=0
        self.started=time.monotonic(); self.previous_elapsed=self.state['elapsed_seconds']
        self.active={}; self.stop=threading.Event(); self.run_pids={}
        self.resource_stop=False
        if recover_resources:
            for t in self.state['tasks'].values():
                if t['status']!='BLOCKED': continue
                interrupted=[]
                for run in t.get('runs',[]):
                    message=resource_failure(ROOT/run.get('log','__missing__'))
                    if message: interrupted.append(dict(run=run,message=message))
                if not interrupted: continue
                first=interrupted[0]['run']; ids=first.get('session_ids',[])
                first_attempt=Path(first['log']).name.rsplit('-a',1)[-1].split('.')[0]
                t['resource_interruptions']=interrupted; t['failure_count']=0; t['status']='PENDING'
                if ids:
                    t['resume_session']=ids[0]
                    t['resume_worktree']=str(ROOT/'.worktrees'/f"{t['id']}-a{first_attempt}")
                t['recovered_at']=stamp()
                self.state['events'].append(dict(time=stamp(),kind='resource_interruption_recovered',task=t['id'],resume_session=t.get('resume_session'),preserved_launches=len(interrupted)))
        self.save()

    def save(self):
        self.state['elapsed_seconds']=self.previous_elapsed+time.monotonic()-self.started
        for tid,pid in list(self.run_pids.items()): self.state['tasks'][tid]['pid']=pid
        atomic(self.path,self.state)
        self.budget['active_seconds']=self.budget_base+time.monotonic()-self.budget_clock
        atomic(self.budget_path,self.budget)

    def event(self, kind, **data):
        self.state['events'].append(dict(time=stamp(),kind=kind,**data)); self.save()
        print(json.dumps(dict(kind=kind,**data),ensure_ascii=False),flush=True)

    def budget_ok(self):
        if hasattr(self,'budget'):
            return self.budget['sessions'] < self.config['max_sessions'] and time.time()<self.deadline
        return self.state['sessions'] < self.config['max_sessions'] and self.state['elapsed_seconds'] < self.config['max_hours']*3600

    def prepare(self,t):
        idx=t['attempts']; branch=f"hprl/{t['id']}-a{idx}"
        tree=Path(t['resume_worktree']) if t.get('resume_session') else ROOT/'.worktrees'/f"{t['id']}-a{idx}"
        if t.get('resume_session'): branch=command(['git','branch','--show-current'],tree)
        tree.parent.mkdir(exist_ok=True)
        if not within(tree): raise RuntimeError('Worktree escapes workspace')
        if not tree.exists(): command(['git','worktree','add','-b',branch,str(tree),'HEAD'])
        t['worktree']=str(tree); t['branch']=branch
        t['source_hash']=source_hash(tree)
        # CLI tasks receive only bounded files and explicit source context, never chat history.
        prompt=(ROOT/t['prompt']).read_text(encoding='utf-8')
        report=t.get('report','')
        prompt += f"\n\nTASK_ID={t['id']}\nREPOSITORY={tree}\nAUTHORITATIVE_PROJECT={ROOT}\n"
        prompt += f"Allowed modifications ONLY: {t['allowed']}\nRequired outputs: {t.get('outputs',[])}\n"
        prompt += 'Read AGENTS.md and your necessary documents. Do not modify workflow/orchestrator/config, start Codex/subagents, commit, push, or access auth. Use local tools. Finish actual artifacts.\n'
        if report:
            prompt += f"Write strict JSON review to {report}. Fields: task_id, reviewer_role, git_version (actual git rev-parse HEAD), passed boolean, scores, evidence array of {{path, observation}}, issues array of {{severity: blocker|major|minor, page, defect, recommendation, recheck}}, unverified array. Reference real existing evidence. A visual review additionally needs visual_review:true and images_viewed array with detailed observations of actual attached images. Do not claim unseen images.\n"
        if t.get('repair_report'):
            prompt += f"Repair ONLY evidence-backed defects in {t['repair_report']}; then run relevant checks.\n"
        prompt += 'NEVER WRITE TO AUTHORITATIVE_PROJECT; only your worktree. Shared root contains source evidence only. Your own worktree is the sole write destination.\n'
        if t.get('resume_session'):
            prompt='恢复同一任务：上次因使用额度耗尽中断，现已获用户恢复授权。复用已经核查过的资料和中间结论，不重复整份资料理解或规划。完成尚未写出的指定审查报告。\n'+prompt
        logdir=ROOT/'logs'; logdir.mkdir(exist_ok=True)
        (logdir/f"{t['id']}-a{idx}.prompt.txt").write_text(prompt,encoding='utf-8')
        return tree,prompt

    def worker(self,t,tree,prompt):
        log=ROOT/'logs'/f"{t['id']}-a{t['attempts']}.jsonl"
        err=log.with_suffix('.stderr.txt')
        args=[shutil.which(self.config['codex']) or self.config['codex'],'--no-daemon','-a','never','-s','danger-full-access','-C',str(tree),'exec']
        if t.get('resume_session'): args+=['resume']
        args+=['--json']
        if self.config.get('model'): args+=['-m',self.config['model']]
        for img in t.get('images',[]): args+=['-i',str((ROOT/img).resolve())]
        args+=['-o',str(log.with_suffix('.last.txt'))]
        if t.get('resume_session'): args+=[t['resume_session']]
        args+=['-']
        env=os.environ.copy(); env.pop('OPENAI_API_KEY',None); env.pop('AZURE_OPENAI_API_KEY',None)
        env.pop('CODEX_API_KEY',None)
        env['PYTHONIOENCODING']='utf-8'; env['HPRL_MANAGED_SESSION']='1'
        flags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0
        with log.open('w',encoding='utf-8') as out,err.open('w',encoding='utf-8') as er:
            p=subprocess.Popen(args,cwd=tree,env=env,stdin=subprocess.PIPE,stdout=out,stderr=er,text=True,encoding='utf-8',creationflags=flags)
            self.run_pids[t['id']]=p.pid
            p.stdin.write(prompt); p.stdin.close()
            deadline=time.monotonic()+t.get('timeout',self.config['default_timeout'])
            timed_out=False
            while p.poll() is None:
                if self.stop.is_set() or time.monotonic()>deadline or time.time()>self.deadline or (ROOT/'workflow/STOP').exists():
                    timed_out=True
                    if os.name=='nt': subprocess.run(['taskkill','/PID',str(p.pid),'/T','/F'],capture_output=True,creationflags=flags)
                    else: p.terminate()
                    break
                time.sleep(.5)
            rc=p.wait(); self.run_pids.pop(t['id'],None)
        ids,usage=collect_log(log)
        return dict(exit_code=rc,timeout=timed_out,session_ids=ids,usage=usage,log=str(log.relative_to(ROOT)),stderr=str(err.relative_to(ROOT)),resource_error=resource_failure(log))

    def integrate(self,t,tree):
        # Report-only reviewers are also constrained by the changed-file ownership gate.
        changed=command(['git','diff','--name-only','HEAD'],tree).splitlines()+command(['git','ls-files','--others','--exclude-standard'],tree).splitlines()
        deleted=command(['git','ls-files','--deleted'],tree).splitlines()
        changed=list(dict.fromkeys(changed+deleted))
        for p in changed:
            if not owns(p,t['allowed']): raise RuntimeError(f'Unauthorized modification: {p}')
        for p in t.get('outputs',[]):
            if not (tree/p).exists(): raise RuntimeError(f'Missing artifact: {p}')
        if t.get('report'):
            report=json.loads((tree/t['report']).read_text(encoding='utf-8-sig'))
            validate_report(report,tree)
            if report['task_id']!=t['id']: raise ValueError('Review task ID mismatch')
            if report['git_version']!=command(['git','rev-parse','HEAD'],tree): raise ValueError('Review Git evidence mismatch')
            if report['passed'] and t.get('minimum_scores'):
                for key,minimum in t['minimum_scores'].items():
                    value=sum(report['scores'].get(k,0) for k in ['academic','narrative','visual','interaction','engineering']) if key=='total' else report['scores'].get(key,0)
                    if value<minimum: raise ValueError(f'Below quality threshold: {key}')
            t['review_results'].append(report)
        if changed:
            command(['git','add','--']+changed,tree)
            command(['git','-c','user.name=HPRL Session','-c','user.email=hprl-session@example.invalid','commit','-m',f"{t['id']}: isolated delivery"],tree)
            t['commit']=command(['git','rev-parse','HEAD'],tree)
            try: command(['git','merge','--no-edit',t['commit']])
            except Exception:
                with contextlib.suppress(Exception): command(['git','merge','--abort'])
                raise
        t['actual_outputs']=t.get('outputs',[])

    def repair(self,t):
        base_id=t.get('base_id',t['id'])
        base=self.state['tasks'][base_id]
        n=base.get('repair_count',0)+1
        base['repair_count']=n
        limit=self.config['repair_rounds']+self.config['special_repair_rounds']
        if n>limit: t['status']='BLOCKED'; t['remaining_issues']='Finite repair limit reached'; return
        repair_id=f"{base_id}-fix{n}"
        review_id=f"{base_id}-review{n}"
        repair=dict(id=repair_id,role='Repair Session',kind='development',deps=[],prompt=t.get('repair_prompt','prompts/repair.txt'),allowed=t.get('repair_allowed',['src']),outputs=t.get('repair_outputs',[]),repair_report=t['report'],status='PENDING',attempts=0,sessions=[],review_results=[])
        review=dict(t,id=review_id,deps=[repair_id],status='PENDING',attempts=0,sessions=[],review_results=[],round=n,base_id=t.get('base_id',t['id']),parent_review=t['id'])
        for key in ['runs','pid','commit','actual_outputs','completed_at','error','resume_session','resume_worktree','resource_interruptions','waiting_for']:
            review.pop(key,None)
        # Review result gets its own report so previous evidence is never overwritten.
        review['report']=f"reports/{review_id}.json"; review['allowed']=[review['report']]; review['outputs']=[review['report']]
        if t.get('base_id',t['id']).startswith('final-'): review['deps'].append('final-capture')
        t['status']='REVIEWING'; t['waiting_for']=review_id
        self.state['tasks'][repair_id]=repair; self.state['tasks'][review_id]=review
        self.event('repair_scheduled',task=t['id'],repair=repair_id,recheck=review_id)

    def done(self,t,future):
        try:
            result=future.result(); t['runs'].append(result); t['sessions']+=result['session_ids']
            if result.get('resource_error'):
                t['status']='BLOCKED'; t['error']=result['resource_error']; t['block_reason']='RESOURCE_LIMIT'
                self.resource_stop=True
                self.event('resource_limit',task=t['id'],sessions=result['session_ids'],message=result['resource_error'])
                return
            if result['exit_code'] or not result['session_ids']: raise RuntimeError(f"CLI failed or missing real session ID: {result}")
            self.integrate(t,Path(t['worktree']))
            if t.get('report') and not t['review_results'][-1]['passed']:
                self.repair(t)
            else:
                t['status']='ACCEPTED'; t['completed_at']=stamp()
                parent=t.get('parent_review')
                while parent:
                    pt=self.state['tasks'][parent]; pt['status']='ACCEPTED'; pt['completed_at']=stamp(); pt['accepted_after']=t['id']; pt['source_hash']=t['source_hash']; parent=pt.get('parent_review')
            self.completed+=1
            self.event('task_completed',task=t['id'],status=t['status'],sessions=t['sessions'])
        except Exception as e:
            t['error']=str(e)
            t['failure_count']=t.get('failure_count',0)+1
            t['status']='PENDING' if t['failure_count']<=self.config['retries'] else 'BLOCKED' 
            self.event('task_failed',task=t['id'],status=t['status'],error=str(e))

    def adopt_completed(self, task_id):
        t=self.state['tasks'][task_id]
        if t['status']=='ACCEPTED': return
        if t['status'] not in ['PENDING','BLOCKED']: raise RuntimeError('Cannot adopt an active task')
        latest=t.get('runs',[])[-1]
        if (latest.get('exit_code')!=0 and not latest.get('turn_completed')) or not latest.get('session_ids'): raise RuntimeError('No completed real CLI turn to adopt')
        if task_id=='foundation':
            report=json.loads((Path(t['worktree'])/'reports/engineering-actual.json').read_text(encoding='utf-8-sig'))
            if report.get('status')!='passed': raise RuntimeError('Foundation actual checks did not pass')
        self.integrate(t,Path(t['worktree']))
        if t.get('report') and not t['review_results'][-1]['passed']: self.repair(t)
        else:
            t['status']='ACCEPTED'; t['completed_at']=stamp(); t['adopted_existing_artifacts']=True
            parent=t.get('parent_review')
            while parent:
                pt=self.state['tasks'][parent]; pt['status']='ACCEPTED'; pt['completed_at']=stamp(); pt['accepted_after']=t['id']; pt['source_hash']=t['source_hash']; parent=pt.get('parent_review')
        t.pop('completed_artifacts_to_validate',None)
        self.event('existing_artifacts_validated',task=task_id,commit=t.get('commit'),new_sessions=0)

    def refresh_final_gate(self):
        current=source_hash(ROOT)
        for tid in ['final-capture','final-academic','final-visual','final-engineering']:
            t=self.state['tasks'].get(tid)
            if t and t['status']=='ACCEPTED' and t.get('source_hash')!=current:
                t['status']='PENDING'; t.setdefault('stale_reviews',[]).append(dict(hash=t.get('source_hash'),time=stamp()))
                t.pop('accepted_after',None)
                self.event('source_changed_recheck_required',task=tid)

    def run(self):
        self.state['status']='RUNNING'; self.save()
        for t in list(self.state['tasks'].values()):
            if t.get('completed_artifacts_to_validate'): self.adopt_completed(t['id'])
        with concurrent.futures.ThreadPoolExecutor(max_workers=self.config['max_parallel']) as pool:
            try:
                while True:
                    self.save()
                    stopping=(ROOT/'workflow/STOP').exists() or self.stop.is_set()
                    paused=(ROOT/'workflow/PAUSE').exists() or (self.max_completions is not None and self.completed>=self.max_completions)
                    for tid,fut in list(self.active.items()):
                        if fut.done(): self.active.pop(tid); self.done(self.state['tasks'][tid],fut)
                    self.refresh_final_gate()
                    # Recompute after completion: max-completion pauses are deterministic batch boundaries.
                    paused=paused or (self.max_completions is not None and self.completed>=self.max_completions)
                    if not stopping and not paused and not self.resource_stop and self.budget_ok():
                        for t in list(self.state['tasks'].values()):
                            if len(self.active)>=self.config['max_parallel'] or not self.budget_ok(): break
                            if t['status']!='PENDING': continue
                            if not all(self.state['tasks'][d]['status']=='ACCEPTED' for d in t.get('deps',[])): continue
                            if any(overlaps(t['allowed'],self.state['tasks'][a]['allowed']) for a in self.active): continue
                            t['status']='READY'; t['attempts']+=1; t.setdefault('runs',[])
                            if t.get('inject_fail_once') and t['attempts']==1:
                                # Deterministic preflight failure; no fake Codex execution or fake session.
                                t['status']='PENDING'; t['error']='Injected preflight exit 9'; self.event('preflight_failed',task=t['id'],exit_code=9); continue
                            try: tree,prompt=self.prepare(t)
                            except Exception as e:
                                t['status']='PENDING' if t['attempts']<=self.config['retries'] else 'BLOCKED'
                                t['error']=str(e); self.event('prepare_failed',task=t['id'],error=str(e)); continue
                            t['status']='RUNNING'; t['started_at']=stamp(); self.state['sessions']+=1
                            self.budget['sessions']+=1; atomic(self.budget_path,self.budget)
                            self.save(); self.active[t['id']]=pool.submit(self.worker,t,tree,prompt)
                            self.event('task_started',task=t['id'],attempt=t['attempts'],worktree=str(tree))
                    if not self.active:
                        statuses=[t['status'] for t in self.state['tasks'].values()]
                        if all(s=='ACCEPTED' for s in statuses):
                            if self.plan_path.name=='plan.json' and 'delivery' in self.state['tasks']:
                                # Candidate workspace holds unreviewed integration; accepted/master move only after all gates pass.
                                final=json.loads((ROOT/'reports/final-acceptance.json').read_text(encoding='utf-8-sig'))
                                if not final['passed']: self.state['status']='BLOCKED'; break
                                try:
                                    # Ignored build outputs do not merge from worktrees. Materialize and test the actual user's launch directory.
                                    self.event('building_delivery_directory')
                                    command(npm_args('ci'),timeout=600)
                                    command(npm_args('run','typecheck'),timeout=180)
                                    command(npm_args('run','build'),timeout=300)
                                    command([shutil.which('node') or 'node','scripts/verify.mjs','--report','reports/root-engineering.json'],timeout=900)
                                    rootreport=json.loads((ROOT/'reports/root-engineering.json').read_text(encoding='utf-8-sig'))
                                    self.state['root_verification']=rootreport
                                    if rootreport.get('passed') is False: raise RuntimeError('Delivery directory verification failed')
                                    command([sys.executable,'-X','utf8','orchestrator/check_originals.py'])
                                except Exception as e:
                                    self.state['status']='BLOCKED'; self.event('delivery_directory_failed',error=str(e)); break
                                command(['git','branch','-f','accepted','HEAD'])
                                command(['git','branch','-f','master','HEAD'])
                                self.state['accepted_commit']=command(['git','rev-parse','HEAD'])
                            self.state['status']='COMPLETE'; break
                        if stopping: self.state['status']='STOPPED'; break
                        if paused: self.state['status']='PAUSED'; break
                        if self.resource_stop: self.state['status']='RESOURCE_LIMIT'; break
                        if not self.budget_ok(): self.state['status']='BUDGET_LIMIT'; break
                        runnable=any(t['status']=='PENDING' and all(self.state['tasks'][d]['status']=='ACCEPTED' for d in t.get('deps',[])) for t in self.state['tasks'].values())
                        if not runnable: self.state['status']='BLOCKED'; break
                    time.sleep(.5)
            except KeyboardInterrupt:
                self.stop.set(); self.state['status']='STOPPED'
            finally: self.save()
        self.event('scheduler_stopped',status=self.state['status'],sessions=self.state['sessions'])
        return 0 if self.state['status'] in ['COMPLETE','PAUSED'] else 2

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--plan',default='workflow/plan.json'); ap.add_argument('--state',default='workflow/state.json'); ap.add_argument('--max-completions',type=int)
    ap.add_argument('--pause',action='store_true'); ap.add_argument('--resume',action='store_true'); ap.add_argument('--stop',action='store_true'); ap.add_argument('--recover-resources',action='store_true'); ap.add_argument('--adopt-task')
    a=ap.parse_args()
    if a.pause or a.stop:
        (ROOT/'workflow'/('STOP' if a.stop else 'PAUSE')).write_text(stamp()); return 0
    if a.resume:
        for name in ['PAUSE','STOP']: (ROOT/'workflow'/name).unlink(missing_ok=True)
    lock=ROOT/'workflow/scheduler.lock'
    if lock.exists():
        old=int(lock.read_text())
        try: os.kill(old,0)
        except OSError: lock.unlink()
        else: raise SystemExit('Another scheduler owns the state lock')
    fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY); os.write(fd,str(os.getpid()).encode()); os.close(fd)
    try:
        scheduler=Scheduler(ROOT/a.plan,ROOT/a.state,a.max_completions,a.recover_resources)
        if a.adopt_task:
            scheduler.adopt_completed(a.adopt_task); return 0
        return scheduler.run()
    finally: lock.unlink(missing_ok=True)

if __name__=='__main__': sys.exit(main())
