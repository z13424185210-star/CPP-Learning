"""Bounded, resumable external Codex CLI workflow. No API keys or simulated agents."""
from __future__ import annotations
import argparse, concurrent.futures, contextlib, datetime as dt, hashlib, json, os
from pathlib import Path
import shutil, signal, subprocess, sys, threading, time

ROOT = Path(__file__).resolve().parents[1]
STATES = {'PENDING','READY','RUNNING','REVIEWING','REPAIRING','ACCEPTED','BLOCKED'}
PHASE2_BOOTSTRAP_FILES = [
    'PHASE2_RELATED_WORK.md', 'orchestrator/run.py', 'orchestrator/generate_phase2.py',
    'tests/test_orchestrator.py', 'reports/phase2-bootstrap-baseline.json', 'workflow/config.json',
    'workflow/PHASE2_REQUEST.txt', 'workflow/phase2-plan.json', 'workflow/structured-delivery.schema.json',
    *[f'orchestrator/phase2_qa/{name}' for name in (
        'capture-motion.mjs','capture.mjs','contact_sheets.py','lib.mjs','motion_sheets.py','raster_edges.py','verify.mjs','windows_launcher.py')],
    *[f'prompts/phase2-{name}.txt' for name in (
        'delivery','final-academic','final-capture','final-engineering','final-visual','integration',
        'repair-final','repair-upgrade','upgrade-architecture','upgrade-context','upgrade-creative-review',
        'upgrade-design','upgrade-geometry','upgrade-motivations','upgrade-motion-capture','upgrade-motion-review','upgrade-opening')],
]

def stamp():
    return dt.datetime.now(dt.timezone.utc).isoformat()

if os.name=='nt':
    import ctypes
    from ctypes import wintypes
    _query_active_time=ctypes.WinDLL('kernel32').QueryUnbiasedInterruptTime
    _query_active_time.argtypes=[ctypes.POINTER(ctypes.c_ulonglong)]
    _query_active_time.restype=wintypes.BOOL

def activity_time():
    if os.name!='nt': return time.monotonic()
    ticks=ctypes.c_ulonglong()
    if not _query_active_time(ctypes.byref(ticks)): raise OSError('Windows active runtime clock unavailable')
    return ticks.value/10_000_000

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

def command(args, cwd=ROOT, timeout=90, env=None, stdin=None):
    r = subprocess.run(args, cwd=cwd, env=env, input=stdin, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout)
    if r.returncode: raise RuntimeError(f'{args[0]} failed: {r.stderr[-2000:]} {r.stdout[-1000:]}')
    return r.stdout.rstrip('\r\n')

def within(path, base=ROOT):
    return Path(path).resolve().is_relative_to(base.resolve())

def owns(path, allowed):
    return any(path == p.rstrip('/') or path.startswith(p.rstrip('/')+'/') for p in allowed)

def changed_paths(tree):
    changes=command(['git','diff','--name-only','-z','HEAD'],tree).split('\0')
    changes+=command(['git','ls-files','--others','--exclude-standard','-z'],tree).split('\0')
    changes+=command(['git','ls-files','--deleted','-z'],tree).split('\0')
    return list(dict.fromkeys(path for path in changes if path))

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

def materialize_delivery(tree, task, last_message):
    """Validate a model's structured text as data before writing permitted artifacts."""
    result=json.loads(last_message.read_text(encoding='utf-8-sig'))
    if result.get('baseCommit')!=task['git_head'] or command(['git','rev-parse','HEAD'],tree)!=task['git_head']:
        raise ValueError('Structured base commit mismatch')
    files=result['files']; targets={}
    for item in files:
        name=item['path']; content=item['content']; dest=tree/name
        parts=Path(name).parts
        if (not isinstance(content,str) or not name or '\\' in name or ':' in name or
            Path(name).is_absolute() or '..' in parts or name in targets or
            not within(dest,tree) or not owns(name,task['allowed'])):
            raise ValueError(f'Invalid structured delivery path: {name!r}')
        actual = hashlib.sha256(dest.read_bytes()).hexdigest() if dest.is_file() else None
        if actual != task['input_hashes'].get(name):
            raise ValueError(f'Structured file baseline changed: {name}')
        if len(content.encode('utf-8'))>1_500_000:
            raise ValueError(f'Structured file exceeds limit: {name}')
        targets[name]=content
    for name in task.get('outputs',[]):
        dest=tree/name
        if name not in targets and not (name in task.get('preflight_outputs',[]) and dest.is_file()):
            raise ValueError(f'Structured response omitted {name}')
    for name, content in targets.items():
        dest=tree/name; dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_text(content,encoding='utf-8')

def source_hash(tree):
    digest=hashlib.sha256()
    files=[]
    for directory in ['src','scripts']:
        if (tree/directory).exists(): files.extend(p for p in (tree/directory).rglob('*') if p.is_file() and '__pycache__' not in p.parts)
    files.extend(tree/p for p in ['package.json','package-lock.json','index.html','Start-HPRL.ps1','Start-HPRL.cmd','RESEARCH.md','STORYBOARD.md','TALK_SCRIPT.md','DESIGN.md'] if (tree/p).exists())
    for p in sorted(files):
        try: payload=p.read_bytes()
        except FileNotFoundError: continue
        digest.update(str(p.relative_to(tree)).encode()); digest.update(payload)
    return digest.hexdigest()

def build_identity_of(tree):
    node=shutil.which('node') or 'node'
    module=(ROOT/'orchestrator/phase2_qa/lib.mjs').as_uri()
    return json.loads(command([node,'--input-type=module','-e',
        f'import {{buildIdentity}} from {json.dumps(module)}; process.stdout.write(JSON.stringify(await buildIdentity()));'],
        tree,env=dict(os.environ,HPRL_QA_ROOT=str(tree))))

def release_media_files(tree,still,motion):
    base=tree/'screenshots/final'
    paths=[(item['path'],item['viewport']) for item in still['screenshots']]
    paths.extend((item['path'],{'width':1920,'height':1080})
                 for item in still['conditionFrames']+still.get('supervisionFrames',[]))
    paths.extend((name,None) for name in still['contactSheets']+[still['baselineComparison']])
    for clip in motion['clips']:
        paths.extend(('screenshots/final/motion/'+frame['filename'],clip['viewport']) for frame in clip['frames'])
    for clip in motion['recordings']:
        paths.extend(('screenshots/final/motion/'+frame['filename'],{'width':clip['captureWidth'],'height':540}) for frame in clip['frames'])
    paths.extend((f'screenshots/final/motion/contact-{width}.png',None) for width in [1366,1920,2560])
    from PIL import Image
    files={}
    for name,viewport in paths:
        file=tree/name
        if not within(file,base) or not file.is_file(): raise ValueError(f'Missing release evidence: {name}')
        if name in files: continue
        with Image.open(file) as image:
            if viewport and image.size!=(viewport['width'],viewport['height']):
                raise ValueError(f'Wrong evidence dimensions: {name}')
            image.load()
        files[name]=hashlib.sha256(file.read_bytes()).hexdigest()
    digest=hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()
    return dict(files=len(files),manifest_sha256=digest,screenshots=len(still['screenshots']),keyframe_sequences=len(motion['clips']),
                continuous_recordings=len(motion['recordings']),continuous_frames=sum(len(clip['frames']) for clip in motion['recordings']))

def preserved_final_capture(tree, task):
    """Revalidate completed machine evidence without launching Chromium or recapturing it."""
    if command(['git','rev-parse','HEAD'],tree)!=task.get('git_head'):
        raise ValueError('Preserved final capture refers to a different Git commit')
    if source_hash(tree)!=task.get('source_hash') or source_hash(ROOT)!=task['source_hash']:
        raise ValueError('Preserved final capture refers to different candidate source')
    related=changed_paths(tree)
    if any(not owns(path,['screenshots/final',task['engineering_report']]) for path in related):
        raise ValueError('Preserved evidence worktree contains unrelated changes')
    build=build_identity_of(tree)
    base=tree/'screenshots/final'
    report=json.loads((tree/task['engineering_report']).read_text(encoding='utf-8-sig'))
    still=json.loads((base/'manifest.json').read_text(encoding='utf-8-sig'))
    motion=json.loads((base/'motion/manifest.json').read_text(encoding='utf-8-sig'))
    if any(item['build']!=build for item in (still,motion,report)):
        raise ValueError('Preserved final capture does not match its built files')
    if report['status']!='passed' or (len(still['screenshots']),len(motion['clips']),len(motion['recordings']))!=(150,60,9):
        raise ValueError('Preserved final capture did not complete the browser preflight')
    paths=[item['path'] for item in still['screenshots']+still['conditionFrames']]
    paths.extend(item['path'] for item in still.get('supervisionFrames',[]) if item['path'] not in paths)
    paths.extend(still['contactSheets']+[still['baselineComparison']])
    paths.extend('screenshots/final/motion/'+frame['filename'] for item in motion['clips']+motion['recordings'] for frame in item['frames'])
    paths.extend(f'screenshots/final/motion/contact-{width}.png' for width in [1366,1920,2560])
    if len(paths)!=len(set(paths)) or any(not within(tree/path,base) or not (tree/path).is_file() or not (tree/path).stat().st_size for path in paths):
        raise ValueError('Preserved final capture has a missing or duplicate artifact')
    return dict(build=build, verified_files=len(paths), checks=report['summary'])

def npm_args(*arguments):
    exe=shutil.which('npm.cmd') or shutil.which('npm')
    if not exe: raise RuntimeError('npm unavailable')
    cli=Path(exe).parent/'node_modules/npm/bin/npm-cli.js'
    if cli.exists(): return [shutil.which('node') or 'node',str(cli),*arguments]
    return [exe,*arguments]

def validate_report(report, tree, bootstrap_evidence=None):
    required = ['task_id','reviewer_role','git_version','passed','scores','evidence','issues','unverified']
    if any(k not in report for k in required): raise ValueError('Review schema missing fields')
    if type(report['passed']) is not bool or not isinstance(report['issues'],list): raise ValueError('Invalid report types')
    if not report['evidence']: raise ValueError('Review has no evidence')
    for e in report['evidence']:
        if not isinstance(e, dict) or not e.get('path') or not e.get('observation'): raise ValueError('Evidence requires path and observation')
        entered=Path(e['path'])
        p=entered if entered.is_absolute() else tree/entered
        if not p.exists() and not entered.is_absolute() and bootstrap_evidence:
            key=entered.as_posix()
            if key in bootstrap_evidence:
                original=ROOT/entered
                if within(original) and original.is_file() and hashlib.sha256(original.read_bytes()).hexdigest()==bootstrap_evidence[key]:
                    p=original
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
        plan = json.loads(self.plan_path.read_text(encoding='utf-8'))
        self.tasks = plan['tasks']
        self.delivery_gate = plan.get('delivery_gate', self.plan_path.name == 'plan.json')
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
            if t['status']=='PENDING' and t.get('repair_report') and t['id'].endswith('-fix1'):
                base=t['id'].rsplit('-fix',1)[0]
                specification=next((item for item in self.tasks if item['id']==base),{})
                if specification.get('repair_first_round_allowed'):
                    t['allowed']=specification['repair_first_round_allowed']
        bp=ROOT/'workflow/budget.json'
        self.budget=json.loads(bp.read_text()) if bp.exists() else {
            'started':self.state['started'], 'sessions':sum(json.loads(p.read_text(encoding='utf-8'))['sessions'] for p in (ROOT/'workflow').glob('state*.json')),
            'limit':self.config['max_sessions']}
        self.budget_path=bp
        self.budget['limit']=self.config['max_sessions']
        self.budget['max_hours']=self.config['max_hours']
        # Keep the finite active-runtime budget; account quota downtime is excluded.
        if 'active_seconds' not in self.budget:
            self.budget['active_seconds']=sum(json.loads(p.read_text(encoding='utf-8')).get('elapsed_seconds',0) for p in (ROOT/'workflow').glob('state*.json'))
            self.budget['accounting']='cumulative scheduler active runtime; quota/offline downtime excluded'
        self.budget_base=self.budget['active_seconds']; self.budget_clock=activity_time()
        self.deadline=self.budget_clock+max(0,self.config['max_hours']*3600-self.budget_base)
        atomic(bp,self.budget)
        self.max_completions=max_completions; self.completed=0
        self.started=activity_time(); self.previous_elapsed=self.state['elapsed_seconds']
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
        self.state['elapsed_seconds']=self.previous_elapsed+activity_time()-self.started
        for tid,pid in list(self.run_pids.items()): self.state['tasks'][tid]['pid']=pid
        atomic(self.path,self.state)
        self.budget['active_seconds']=self.budget_base+activity_time()-self.budget_clock
        atomic(self.budget_path,self.budget)

    def event(self, kind, **data):
        self.state['events'].append(dict(time=stamp(),kind=kind,**data)); self.save()
        print(json.dumps(dict(kind=kind,**data),ensure_ascii=False),flush=True)

    def budget_ok(self):
        if hasattr(self,'budget'):
            return self.budget['sessions'] < self.config['max_sessions'] and activity_time()<self.deadline
        return self.state['sessions'] < self.config['max_sessions'] and self.state['elapsed_seconds'] < self.config['max_hours']*3600

    def reconcile_standby(self):
        if os.name!='nt' or self.state['status']!='BUDGET_LIMIT':
            raise ValueError('Standby reconciliation requires a Windows budget stop')
        events=self.state['events']
        stop=next(event for event in reversed(events) if event['kind']=='scheduler_stopped')
        start=next(event for event in reversed(events) if event['kind']=='bootstrap_snapshot_integrated')
        begin,end=(dt.datetime.fromisoformat(event['time']) for event in (start,stop))
        ps=("$ErrorActionPreference='Stop'; "
            f"$start=[DateTimeOffset]::Parse('{begin.isoformat()}').LocalDateTime; "
            f"$end=[DateTimeOffset]::Parse('{end.isoformat()}').LocalDateTime; "
            "Get-WinEvent -FilterHashtable @{LogName='System';ProviderName='Microsoft-Windows-Kernel-Power';"
            "Id=506,507;StartTime=$start;EndTime=$end} | Sort-Object RecordId | "
            "ForEach-Object { [pscustomobject]@{id=$_.Id;record=$_.RecordId;"
            "utc=$_.TimeCreated.ToUniversalTime().ToString('o')} } | ConvertTo-Json -AsArray -Compress")
        observed=json.loads(command(['pwsh','-NoProfile','-NonInteractive','-Command',ps]))
        intervals=[]
        entry=None
        for event in observed:
            if event['id']==506:
                if entry is not None: raise ValueError('Unpaired Windows standby start')
                entry=event
            elif entry is not None:
                started,ended=(dt.datetime.fromisoformat(record['utc']) for record in (entry,event))
                if not begin<=started<ended<=end: raise ValueError('Standby record outside stopped scheduler run')
                seconds=(ended-started).total_seconds()
                if seconds<=0: raise ValueError('Nonpositive Windows standby interval')
                intervals.append(dict(start=entry,end=event,seconds=seconds)); entry=None
        excluded=sum(interval['seconds'] for interval in intervals)
        if not 0<excluded<min(self.budget_base,self.previous_elapsed) or self.budget_base-excluded>=self.config['max_hours']*3600:
            raise ValueError('Windows records do not establish a recoverable activity budget')
        wakes=[dt.datetime.fromisoformat(interval['end']['utc']) for interval in intervals]
        recovered=[]
        for task in self.state['tasks'].values():
            wake_timeouts=[event for event in events if event.get('task')==task['id'] and
                           event['kind'] in {'task_failed','prepare_failed'} and
                           any(marker in event.get('error','').lower() for marker in ('timeout','timed out')) and
                           any(0<=(dt.datetime.fromisoformat(event['time'])-wake).total_seconds()<=15 for wake in wakes)]
            if task['status']!='BLOCKED' or not wake_timeouts: continue
            task['status']='PENDING'; task['failure_count']=0; task['prepare_failure_count']=0
            task['standby_recovery']={'preserved_failures':wake_timeouts,'recorded_at':stamp()}
            if task.get('repair_report') and task.get('runs'):
                last=task['runs'][-1]
                tree=ROOT/'.worktrees'/Path(last['log']).stem
                if last.get('timeout') and last.get('session_ids') and within(tree) and tree.is_dir():
                    task['resume_session']=last['session_ids'][-1]; task['resume_worktree']=str(tree)
            recovered.append(task['id'])
        if not recovered: raise ValueError('No blocked task correlates with a verified resume from standby')
        before=self.budget_base
        self.budget_base-=excluded; self.previous_elapsed-=excluded
        self.deadline=self.budget_clock+self.config['max_hours']*3600-self.budget_base
        self.state['status']='PAUSED'
        self.event('host_standby_excluded',seconds=excluded,previous_active_seconds=before,
                   corrected_active_seconds=self.budget_base,retained_launches=self.budget['sessions'],
                   unchanged_limits={key:self.config[key] for key in ('max_hours','max_sessions')},
                   intervals=intervals,recovered=recovered)

    def snapshot_phase2_bootstrap(self):
        if self.plan_path.name!='phase2-plan.json' or command(['git','branch','--show-current'])!='candidate':
            raise ValueError('Phase 2 Bootstrap changes can only be integrated on the candidate branch')
        if any(not (ROOT/path).is_file() or not within(ROOT/path) for path in PHASE2_BOOTSTRAP_FILES):
            raise ValueError('Phase 2 Bootstrap file list is incomplete')
        if command(['git','diff','--cached','--name-only']):
            raise ValueError('Cannot include unrelated staged changes in the Bootstrap snapshot')
        selected=[path for path in changed_paths(ROOT) if path in PHASE2_BOOTSTRAP_FILES]
        if not selected:
            return
        command([sys.executable,'-m','unittest','discover','-s','tests'])
        command(['git','diff','--check','--']+selected)
        command(['git','--literal-pathspecs','add','--pathspec-from-file=-','--pathspec-file-nul'],
                stdin='\0'.join(selected)+'\0')
        command(['git','-c','user.name=HPRL Bootstrap','-c','user.email=hprl-bootstrap@example.invalid',
                 'commit','-m','Preserve Phase 2 scheduler, bounded recovery and browser QA'])
        self.event('bootstrap_snapshot_integrated',commit=command(['git','rev-parse','HEAD']),paths=selected)

    def phase2_evidence(self, tree, task, audit_only=False):
        """Produce local browser evidence with fixed Bootstrap-owned commands."""
        scope=task['evidence_scope']
        if scope not in {'upgrade','final'} or not within(tree): raise ValueError('Invalid evidence scope')
        qa=ROOT/'orchestrator/phase2_qa'
        node=shutil.which('node') or 'node'
        env=os.environ.copy(); env['HPRL_QA_ROOT']=str(tree)
        dest=task['engineering_report']
        if not within(tree/dest,tree): raise ValueError('Invalid engineering report location')
        log=ROOT/'logs'/f"{task['id']}-a{task['attempts']}.preflight.log"
        cap_timeout=int(max(1,min(1200,self.deadline-activity_time())))
        with log.open('w',encoding='utf-8') as output:
            commands=[]
            independent=audit_only and task['id'].startswith('final-engineering')
            if independent:
                guarded=[tree/'screenshots/final/manifest.json',tree/'screenshots/final/motion/manifest.json',
                         tree/'reports/phase2-engineering-actual.json']
                before=[hashlib.sha256(path.read_bytes()).hexdigest() for path in guarded]
                for target in ('typecheck','build'):
                    result=subprocess.run(npm_args('run',target),cwd=tree,env=env,timeout=cap_timeout,stdout=output,stderr=subprocess.STDOUT)
                    commands.append(dict(command=f'npm run {target}',exit_code=result.returncode))
                    if result.returncode: raise RuntimeError(f'Independent npm {target} failed')
            scripts=['verify.mjs'] if audit_only else ['capture.mjs','capture-motion.mjs','verify.mjs']
            for script in scripts:
                args=[node,str(qa/script),'--scope',scope]
                if script=='verify.mjs': args+=['--no-capture','--report',dest]
                result=subprocess.run(args,cwd=tree,env=env,timeout=cap_timeout,stdout=output,stderr=subprocess.STDOUT)
                commands.append(dict(command=f'node orchestrator/phase2_qa/{script} --scope {scope}'+ (f' --no-capture --report {dest}' if script=='verify.mjs' else ''),exit_code=result.returncode))
                if result.returncode and (script!='verify.mjs' or not (tree/dest).is_file()):
                    raise RuntimeError(f'{script} failed; see {log.name}')
            if independent:
                result=json.loads((tree/dest).read_text(encoding='utf-8-sig'))
                after=[hashlib.sha256(path.read_bytes()).hexdigest() for path in guarded]
                result['independentRun']={'worktree':tree.name,'gitVersion':command(['git','rev-parse','HEAD'],tree),
                    'commands':commands,'unchangedInputs':[dict(path=path.relative_to(tree).as_posix(),before=old,after=new)
                        for path,old,new in zip(guarded,before,after)],
                    'originalResearch':command([sys.executable,'-X','utf8','orchestrator/check_originals.py'],tree)}
                if before!=after: raise RuntimeError('Independent engineering audit changed preserved evidence')
                atomic(tree/dest,result)
        return dest

    def prepare(self,t):
        idx=t['attempts']; branch=f"hprl/{t['id']}-a{idx}"
        tree=Path(t['resume_worktree']) if t.get('resume_session') else ROOT/'.worktrees'/f"{t['id']}-a{idx}"
        if t.get('resume_session'): branch=command(['git','branch','--show-current'],tree)
        tree.parent.mkdir(exist_ok=True)
        if not within(tree): raise RuntimeError('Worktree escapes workspace')
        if not tree.exists(): command(['git','worktree','add','-b',branch,str(tree),'HEAD'])
        t['worktree']=str(tree); t['branch']=branch
        if t['id']=='final-capture' and t.get('resume_session'):
            proof=preserved_final_capture(tree,t)
            self.event('completed_capture_reused',task=t['id'],worktree=str(tree),**proof)
        t['source_hash']=source_hash(tree)
        if t.get('build_env') and not (tree/'node_modules').exists() and (ROOT/'node_modules').is_dir():
            shutil.copytree(ROOT/'node_modules',tree/'node_modules',ignore=shutil.ignore_patterns('.tmp','.vite'))
        if t.get('evidence_scope') and not (t['id']=='final-capture' and t.get('resume_session')):
            self.phase2_evidence(tree,t,t.get('evidence_audit_only',False))
        if t.get('parent_review') and t.get('require_engineering_pass') and t.get('qa_after_repair'):
            t['engineering_recheck_path']='tmp/phase2-upgrade-engineering-recheck.json'
            self.phase2_evidence(tree,dict(t,evidence_scope=t['qa_after_repair']['evidence_scope'],
                                          engineering_report=t['engineering_recheck_path']),audit_only=True)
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
            if t.get('standby_recovery') and t.get('repair_report'):
                prompt='恢复同一独立修复任务。Windows 待机导致连接中断。复用原工作树和前文已核对内容，完成已指定的源码与文稿修复。\n'+prompt
            else:
                prompt='恢复同一任务：上次因使用额度耗尽中断，现已获用户恢复授权。调度器已校验可复用的取证和现有产物。本轮只完成尚未写出的指定报告，禁止重复生成已完成的截图和浏览器取证。\n'+prompt
        if t.get('error') and t.get('attempts',0)>1:
            prompt += '\nPrevious validation result: '+str(t['error'])[-3600:]+'\n'
        if t.get('structured_delivery'):
            prompt += '\nWindows 文件工具当前不可用。用本提示附带的只读文本和原图工作。交付必须为符合 JSON Schema 的 files 数组，每项是 path 和完整 content。不要调用 shell、编辑工具或尝试切换权限，也不要声称运行过任何未实际运行的检查。审查 JSON 放在指定报告的 content 中；git_version 使用以下精确版本。\n'
            t['git_head']=command(['git','rev-parse','HEAD'],tree)
            t['input_hashes']={}
            for path in t['allowed']:
                target=tree/path
                candidates=target.rglob('*') if target.is_dir() else [target]
                for file in candidates:
                    if file.is_file() and within(file,tree):
                        t['input_hashes'][file.relative_to(tree).as_posix()]=hashlib.sha256(file.read_bytes()).hexdigest()
            prompt += 'GIT_HEAD='+t['git_head']+'（返回 JSON 的 baseCommit 必须等于该 SHA）\n'
            t['bootstrap_evidence']={}
            inputs=list(t.get('structured_inputs',[]))
            if t['id']=='delivery':
                accepted_reports={}
                for task_id in ('final-academic','final-visual','final-engineering'):
                    original=self.state['tasks'][task_id]
                    latest=self.state['tasks'][original.get('accepted_after',task_id)]
                    if latest['status']!='ACCEPTED' or latest.get('source_hash')!=t['source_hash']:
                        raise ValueError(f'No current accepted independent report for {task_id}')
                    accepted_reports[original['report']]=latest['report']
                inputs=[dict(entry,path=accepted_reports.get(entry['path'],entry['path'])) for entry in inputs]
                prompt+='\n使用当前版本已通过的独立报告：'+json.dumps(accepted_reports,ensure_ascii=False)+'\n'
            if t.get('parent_review'):
                parent=self.state['tasks'][t['parent_review']]['report']
                if not any(entry['path']==parent for entry in inputs): inputs.append({'path':parent,'characters':24000})
                task_id=t.get('base_id',t['id'])
                specification=next(item for item in self.tasks if item['id']==task_id)
                extras={entry['path']:entry for entry in specification.get('structured_inputs',[])}
                extras.update({entry['path']:entry for entry in inputs})
                inputs=list(extras.values())
                t['images']=list(dict.fromkeys(t.get('images',[])+specification.get('images',[])))
            if t.get('minimum_scores'):
                prompt+='\n以下为硬性分数下限，overall 或百分制等附加分不能代替。任一门禁未达时 passed=false；明确原始证据、严重程度、具体可修复文件及复审条件。分数下限：'+json.dumps(t['minimum_scores'])+'\n'
            machine_report=t.get('engineering_recheck_path') or t.get('engineering_report')
            if machine_report:
                verification=json.loads((tree/machine_report).read_text(encoding='utf-8-sig'))
                outcome=dict(report=machine_report,status=verification['status'],summary=verification['summary'],
                             checks=[dict(name=check['name'],status=check['status'],error=check.get('error','')[:500])
                                     for check in verification['checks']])
                if 'independentRun' in verification: outcome['independentRun']=verification['independentRun']
                prompt+='\n独立工作树内的最新浏览器机器报告摘要：'+json.dumps(outcome,ensure_ascii=False)+'\n'
            if t.get('engineering_recheck_path'):
                inputs.append({'path':t['engineering_recheck_path'],'characters':32000})
            if t.get('repair_report'):
                if t['id'].startswith('final-') and t['id'].endswith('-fix1'):
                    inputs=[entry for entry in inputs if not entry['path'].startswith('src/') or owns(entry['path'],t['allowed'])]
                inputs.append({'path':t['repair_report'],'characters':32000})
                repair_base=t['id'].rsplit('-fix',1)[0]
                task_spec=next((item for item in self.tasks if item['id']==repair_base),{})
                included={entry['path'] for entry in inputs}
                inputs.extend(entry for entry in task_spec.get('repair_source_inputs',[])
                              if entry['path'] not in included and owns(entry['path'],t['allowed']))
            for entry in inputs:
                name,limit=entry['path'],entry.get('characters',24000)
                location=ROOT/name if entry.get('bootstrap') else tree/name
                if not within(location): raise ValueError('Input outside workspace')
                if entry.get('bootstrap'):
                    t['bootstrap_evidence'][Path(name).as_posix()]=hashlib.sha256(location.read_bytes()).hexdigest()
                text=location.read_text(encoding='utf-8-sig')
                view=text[:limit]; truncated=len(text)>limit
                prompt+=f'\n--- INPUT {name} (truncated={truncated}) ---\n{view}\n--- END INPUT ---\n'
        logdir=ROOT/'logs'; logdir.mkdir(exist_ok=True)
        (logdir/f"{t['id']}-a{idx}.prompt.txt").write_text(prompt,encoding='utf-8')
        return tree,prompt

    def worker(self,t,tree,prompt):
        log=ROOT/'logs'/f"{t['id']}-a{t['attempts']}.jsonl"
        err=log.with_suffix('.stderr.txt')
        args=[shutil.which(self.config['codex']) or self.config['codex'],'--no-daemon','-a','never','-s',self.config.get('worker_sandbox','workspace-write'),'-C',str(tree),'exec']
        if t.get('browser_qa') and not t.get('structured_delivery'): args+=['-c','sandbox_workspace_write.network_access=true']
        if t.get('resume_session'): args+=['resume']
        args+=['--json']
        if self.config.get('model'): args+=['-m',self.config['model']]
        for img in t.get('images',[]): args+=['-i',str((tree/img).resolve())]
        last_message=log.with_suffix('.last.txt')
        if t.get('structured_delivery'):
            schema=ROOT/'workflow/structured-delivery.schema.json'
            args+=['--output-schema',str(schema)]
        args+=['-o',str(last_message)]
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
            deadline=activity_time()+t.get('timeout',self.config['default_timeout'])
            timed_out=False
            while p.poll() is None:
                if self.stop.is_set() or activity_time()>deadline or activity_time()>self.deadline or (ROOT/'workflow/STOP').exists():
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
        changed=changed_paths(tree)
        for p in changed:
            if not owns(p,t['allowed']): raise RuntimeError(f'Unauthorized modification: {p}')
        for p in t.get('outputs',[]):
            if not (tree/p).exists(): raise RuntimeError(f'Missing artifact: {p}')
        if t.get('report'):
            report=json.loads((tree/t['report']).read_text(encoding='utf-8-sig'))
            validate_report(report,tree,t.get('bootstrap_evidence'))
            engineering_evidence=t.get('engineering_recheck_path') or t.get('require_engineering_pass')
            if report['passed'] and engineering_evidence:
                evidence=json.loads((tree/engineering_evidence).read_text(encoding='utf-8-sig'))
                if evidence.get('status')!='passed': raise ValueError('Engineering review passed despite failed checks')
            if t.get('visual_required') and (report.get('visual_review') is not True or not report.get('images_viewed')):
                raise ValueError('Visual review must record actually viewed evidence')
            if report['task_id']!=t['id']: raise ValueError('Review task ID mismatch')
            if report['git_version']!=command(['git','rev-parse','HEAD'],tree): raise ValueError('Review Git evidence mismatch')
            if report['passed'] and t.get('minimum_scores'):
                for key,minimum in t['minimum_scores'].items():
                    value=sum((report['scores'].get(k) or 0) for k in ['academic','narrative','visual','interaction','engineering']) if key=='total' else (report['scores'].get(key) or 0)
                    if value<minimum: raise ValueError(f'Below quality threshold: {key}')
            t['review_results'].append(report)
        if changed:
            command(['git','--literal-pathspecs','add','--pathspec-from-file=-','--pathspec-file-nul'],tree,stdin='\0'.join(changed)+'\0')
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
        repair=dict(id=repair_id,role='Repair Session',kind='development',deps=[],prompt=t.get('repair_prompt','prompts/repair.txt'),allowed=t.get('repair_allowed',['src']),outputs=t.get('repair_outputs',[]),repair_report=t['report'],build_env=t.get('build_env',False),browser_qa=t.get('browser_qa',False),status='PENDING',attempts=0,sessions=[],review_results=[])
        if n==1 and t.get('repair_first_round_allowed'):
            repair['allowed']=t['repair_first_round_allowed']
        if t.get('structured_delivery'):
            repair['structured_delivery']=True
            repair['structured_inputs']=[i for i in t.get('structured_inputs',[]) if not i['path'].startswith(('screenshots/','tmp/'))]
            if t.get('qa_after_repair'): repair['qa_after_repair']=t['qa_after_repair']
        review=dict(t,id=review_id,deps=[repair_id],status='PENDING',attempts=0,sessions=[],review_results=[],round=n,base_id=t.get('base_id',t['id']),parent_review=t['id'])
        for key in ['runs','pid','commit','actual_outputs','completed_at','error','resume_session','resume_worktree','resource_interruptions','waiting_for']:
            review.pop(key,None)
        # Review result gets its own report so previous evidence is never overwritten.
        review['report']=f"reports/{review_id}.json"; review['allowed']=[review['report']]; review['outputs']=[review['report']]
        if t.get('evidence_audit_only') and t.get('engineering_report','').startswith('reports/'):
            review['allowed'].append(t['engineering_report'])
            review['outputs'].append(t['engineering_report'])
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
            if t.get('structured_delivery'):
                last_message=(ROOT/result['log']).with_suffix('.last.txt')
                tree=Path(t['worktree'])
                materialize_delivery(tree,t,last_message)
                if t.get('build_env') and not t.get('report'):
                    command([shutil.which('node') or 'node','node_modules/typescript/bin/tsc','-b'],tree,180)
                    command([shutil.which('node') or 'node','node_modules/vite/bin/vite.js','build'],tree,300)
            if t.get('repair_report') and t.get('qa_after_repair'):
                self.phase2_evidence(Path(t['worktree']),dict(t,**t['qa_after_repair']))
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
        latest=next((run for run in reversed(t.get('runs',[]))
                     if (run.get('exit_code')==0 or run.get('turn_completed')) and run.get('session_ids')),None)
        if latest is None: raise RuntimeError('No completed real CLI turn to adopt')
        if task_id=='foundation':
            report=json.loads((Path(t['worktree'])/'reports/engineering-actual.json').read_text(encoding='utf-8-sig'))
            if report.get('status')!='passed': raise RuntimeError('Foundation actual checks did not pass')
        tree=Path(t['worktree'])
        if t.get('report') and t.get('structured_delivery') and t.get('qa_after_repair'):
            completed_tree=ROOT/'.worktrees'/Path(latest['log']).stem
            if within(completed_tree) and completed_tree.is_dir(): tree=completed_tree
            unowned=[item for item in changed_paths(tree) if not owns(item,t['allowed'])]
            scope=t['qa_after_repair']['evidence_scope']
            generated=[f'screenshots/{scope}',t['qa_after_repair']['engineering_report']]
            if unowned and all(owns(item,generated) for item in unowned):
                # An earlier coordinator captured repair evidence in a report-only worktree.
                # Recover the actual report on its exact reviewed commit without carrying those writes.
                base=command(['git','rev-parse','HEAD'],tree)
                if base!=t.get('git_head'): raise ValueError('Cannot recover review on a different commit')
                recovery=ROOT/'.worktrees'/f"{Path(latest['log']).stem}-report-recovery"
                if not within(recovery): raise ValueError('Review recovery outside workspace')
                if not recovery.exists(): command(['git','worktree','add','--detach',str(recovery),base])
                if command(['git','rev-parse','HEAD'],recovery)!=base:
                    raise ValueError('Review recovery source mismatch')
                t['original_worktree']=str(tree); tree=recovery; t['worktree']=str(tree)
                self.event('review_worktree_recovered',task=task_id,original=t['original_worktree'],worktree=str(tree),reviewed_commit=base)
            else:
                t['worktree']=str(tree)
        if t.get('structured_delivery') and not t.get('bootstrap_evidence'):
            prompt_path=(ROOT/latest['log']).with_suffix('.prompt.txt')
            if prompt_path.is_file():
                prompt=prompt_path.read_text(encoding='utf-8-sig')
                t['bootstrap_evidence']={}
                for entry in t.get('structured_inputs',[]):
                    if not entry.get('bootstrap'): continue
                    name=entry['path']; original=ROOT/name
                    if not within(original) or not original.is_file(): continue
                    text=original.read_text(encoding='utf-8-sig'); limit=entry.get('characters',24000)
                    packet=f'--- INPUT {name} (truncated={len(text)>limit}) ---\n{text[:limit]}\n--- END INPUT ---'
                    if packet in prompt:
                        t['bootstrap_evidence'][Path(name).as_posix()]=hashlib.sha256(original.read_bytes()).hexdigest()
        if t.get('structured_delivery') and not all((tree/name).is_file() for name in t.get('outputs',[])):
            materialize_delivery(tree,t,(ROOT/latest['log']).with_suffix('.last.txt'))
            if t.get('build_env') and not t.get('report'):
                command([shutil.which('node') or 'node','node_modules/typescript/bin/tsc','-b'],tree,180)
                command([shutil.which('node') or 'node','node_modules/vite/bin/vite.js','build'],tree,300)
        self.integrate(t,tree)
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
                for previous in ('accepted_after','resume_session','resume_worktree'):
                    t.pop(previous,None)
                self.event('source_changed_recheck_required',task=tid)

    def validate_phase2_release_directory(self,delivery):
        still=json.loads((ROOT/'screenshots/final/manifest.json').read_text(encoding='utf-8'))
        motion=json.loads((ROOT/'screenshots/final/motion/manifest.json').read_text(encoding='utf-8'))
        try: build=build_identity_of(ROOT)
        except (RuntimeError,FileNotFoundError): build=None
        if build!=still['build']:
            self.event('building_delivery_directory')
            if not (ROOT/'node_modules').exists(): command(npm_args('ci'),timeout=600)
            command(npm_args('run','build'),timeout=300)
            build=build_identity_of(ROOT)
        if build!=still['build'] or build!=motion['build']:
            raise RuntimeError('Delivery build identity does not match the accepted capture evidence')
        engineering=self.state['tasks']['final-engineering']
        latest=self.state['tasks'][engineering.get('accepted_after','final-engineering')]
        existing=latest.get('engineering_report')
        cached=json.loads((ROOT/existing).read_text(encoding='utf-8')) if existing else {}
        if cached.get('status')=='passed' and cached.get('build')==build and latest.get('source_hash')==source_hash(ROOT):
            rootreport=dict(cached,validatedBySameBuildEvidence=existing)
        else:
            self.phase2_evidence(ROOT,dict(delivery,evidence_scope='final',engineering_report='reports/root-engineering.json'),audit_only=True)
            rootreport=json.loads((ROOT/'reports/root-engineering.json').read_text(encoding='utf-8'))
        if rootreport.get('status')!='passed': raise RuntimeError('Delivery directory verification failed')
        rootreport['gitVersion']=command(['git','rev-parse','HEAD'])
        rootreport['captureIntegrity']=release_media_files(ROOT,still,motion)
        fingerprints={name:hashlib.sha256((ROOT/name).read_bytes()).hexdigest() for name in (
            'Start-HPRL.cmd','Start-HPRL.ps1','scripts/serve.py')}
        receipt_path=ROOT/'tmp/phase2-windows-launch-receipt.json'
        receipt=json.loads(receipt_path.read_text(encoding='utf-8')) if receipt_path.is_file() else {}
        if receipt.get('build')==build and receipt.get('launcher_sha256')==fingerprints and receipt.get('result',{}).get('httpStatus')==200:
            rootreport['windowsLauncher']=dict(receipt['result'],evidence_reused=True,provenance=receipt['provenance'])
        else:
            rootreport['windowsLauncher']=json.loads(command([
                sys.executable,'-X','utf8','orchestrator/phase2_qa/windows_launcher.py'],timeout=40))
        return rootreport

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
                    # Finalizing a task may include lengthy local checks. Re-read controls before dispatch.
                    stopping=stopping or (ROOT/'workflow/STOP').exists() or self.stop.is_set()
                    paused=paused or (ROOT/'workflow/PAUSE').exists() or (self.max_completions is not None and self.completed>=self.max_completions)
                    if not stopping and not paused and not self.resource_stop and self.budget_ok():
                        for t in list(self.state['tasks'].values()):
                            if len(self.active)>=self.config['max_parallel'] or not self.budget_ok(): break
                            if t['status']!='PENDING': continue
                            if t['id']=='final-capture' and any('-fix' in item['id'] and item['id'].startswith('final-')
                                    and item['status'] in {'PENDING','READY','RUNNING'} for item in self.state['tasks'].values()):
                                continue
                            if not all(self.state['tasks'][d]['status']=='ACCEPTED' for d in t.get('deps',[])): continue
                            if any(overlaps(t['allowed'],self.state['tasks'][a]['allowed']) for a in self.active): continue
                            t['status']='READY'; t['attempts']+=1; t.setdefault('runs',[])
                            if t.get('inject_fail_once') and t['attempts']==1:
                                # Deterministic preflight failure; no fake Codex execution or fake session.
                                t['status']='PENDING'; t['error']='Injected preflight exit 9'; self.event('preflight_failed',task=t['id'],exit_code=9); continue
                            try: tree,prompt=self.prepare(t)
                            except Exception as e:
                                t['prepare_failure_count']=t.get('prepare_failure_count',0)+1
                                t['status']='PENDING' if t['prepare_failure_count']<=self.config['retries'] else 'BLOCKED'
                                t['error']=str(e); self.event('prepare_failed',task=t['id'],error=str(e)); continue
                            t['status']='RUNNING'; t['started_at']=stamp(); self.state['sessions']+=1
                            self.budget['sessions']+=1; atomic(self.budget_path,self.budget)
                            self.save(); self.active[t['id']]=pool.submit(self.worker,t,tree,prompt)
                            self.event('task_started',task=t['id'],attempt=t['attempts'],worktree=str(tree))
                    if not self.active:
                        statuses=[t['status'] for t in self.state['tasks'].values()]
                        if all(s=='ACCEPTED' for s in statuses):
                            if self.delivery_gate and 'delivery' in self.state['tasks']:
                                # Candidate workspace holds unreviewed integration; accepted/master move only after all gates pass.
                                final=json.loads((ROOT/'reports/final-acceptance.json').read_text(encoding='utf-8-sig'))
                                if not final['passed']: self.state['status']='BLOCKED'; break
                                try:
                                    if self.plan_path.name=='phase2-plan.json':
                                        rootreport=self.validate_phase2_release_directory(self.state['tasks']['delivery'])
                                    else:
                                        self.event('building_delivery_directory')
                                        if not (ROOT/'node_modules').exists(): command(npm_args('ci'),timeout=600)
                                        command(npm_args('run','typecheck'),timeout=180)
                                        command(npm_args('run','build'),timeout=300)
                                        command([shutil.which('node') or 'node','scripts/verify.mjs','--report','reports/root-engineering.json'],timeout=900)
                                        rootreport=json.loads((ROOT/'reports/root-engineering.json').read_text(encoding='utf-8-sig'))
                                    if rootreport.get('status') != 'passed': raise RuntimeError('Delivery directory verification failed')
                                    command([sys.executable,'-X','utf8','orchestrator/check_originals.py'])
                                    if self.plan_path.name=='phase2-plan.json':
                                        atomic(ROOT/'reports/root-engineering.json',rootreport)
                                        refs={'capture':'reports/final-capture.json',
                                              'automated':'reports/phase2-engineering-actual.json',
                                              'root':'reports/root-engineering.json',
                                              'acceptance':'reports/final-acceptance.json'}
                                        review_versions={}
                                        for name in ('final-academic','final-visual','final-engineering'):
                                            original=self.state['tasks'][name]
                                            accepted=self.state['tasks'][original.get('accepted_after',name)]
                                            refs[name]=accepted['report']
                                            review_versions[name]=accepted['review_results'][-1]['git_version']
                                        release=dict(build=rootreport['build'],release_input=rootreport['gitVersion'],
                                                     source_hash=source_hash(ROOT),captured_commit=self.state['tasks']['final-capture']['git_head'],
                                                     report_paths=refs,reviewed_commits=review_versions,
                                                     capture_integrity=rootreport['captureIntegrity'],
                                                     captures='screenshots/final/manifest.json',motion='screenshots/final/motion/manifest.json',
                                                     script='TALK_SCRIPT.md',windows_launcher='Start-HPRL.cmd')
                                        atomic(ROOT/'reports/phase2-release.json',release)
                                        if command(['git','diff','--cached','--name-only']):
                                            raise RuntimeError('Unexpected staged changes before release')
                                        command(['git','add','--','reports/root-engineering.json','reports/phase2-release.json'])
                                        if command(['git','diff','--cached','--name-only']):
                                            command(['git','-c','user.name=HPRL Session','-c','user.email=hprl-session@example.invalid',
                                                     'commit','-m','Record the verified offline release and production build identity'])
                                    self.state['root_verification']=rootreport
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
    ap.add_argument('--snapshot-phase2-bootstrap',action='store_true')
    ap.add_argument('--recover-standby',action='store_true')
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
        if a.recover_standby: scheduler.reconcile_standby()
        if a.snapshot_phase2_bootstrap:
            scheduler.snapshot_phase2_bootstrap()
            if not a.resume: return 0
        if a.adopt_task:
            scheduler.adopt_completed(a.adopt_task); return 0
        return scheduler.run()
    finally: lock.unlink(missing_ok=True)

if __name__=='__main__': sys.exit(main())
