import json
from collections import Counter
from pathlib import Path
root=Path(__file__).resolve().parents[1]
for p in (root/'workflow').glob('state*.json'):
    if p.name!='state.json': continue
    s=json.loads(p.read_text(encoding='utf-8')); print(s['status'], 'sessions',s['sessions'])
    counts=Counter(t['status'] for t in s['tasks'].values())
    print(dict(counts))
    blocked=[(t['id'],t.get('error',t.get('remaining_issues',''))) for t in s['tasks'].values() if t['status']=='BLOCKED']
    if blocked: print('BLOCKED',blocked)
    for t in s['tasks'].values():
        if t['status']=='RUNNING':
            p=root/'logs'/f"{t['id']}-a{t['attempts']}.jsonl"
            events=[]
            if p.exists():
                for line in p.read_text(encoding='utf-8',errors='replace').splitlines():
                    try: e=json.loads(line)
                    except ValueError: continue
                    item=e.get('item',{})
                    if item.get('type')=='agent_message': events.append(item.get('text','')[:600])
                print(t['id'], 'latest:',events[-1:] or 'Working')
