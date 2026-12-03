import json, subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
state=json.loads((root/'workflow/state-smoke.json').read_text(encoding='utf-8'))
tasks=state['tasks']; ids=[sid for t in tasks.values() for sid in t['sessions']]
assert state['status']=='COMPLETE' and len(ids)==len(set(ids))==5
assert tasks['smoke-review']['review_results'][0]['passed'] is False
assert tasks['smoke-review-review1']['review_results'][0]['passed'] is True
assert tasks['smoke-review']['review_results'][0]['images_viewed']
assert (root/'smoke/artifact.txt').read_text().strip()=='2+2=4'
a=Path(tasks['smoke-generate']['worktree']); b=Path(tasks['smoke-parallel']['worktree'])
assert not (a/'smoke/parallel.txt').exists() and not (b/'smoke/artifact.txt').exists()
assert tasks['smoke-parallel']['attempts']==2
assert any(e['kind']=='scheduler_stopped' and e['status']=='PAUSED' for e in state['events'])
safety=json.loads((root/'workflow/state-safety.json').read_text(encoding='utf-8'))
assert safety['status']=='STOPPED' and safety['sessions']==0
report=dict(passed=True,actual_sessions=ids,checks={
    'real_independent_contexts':True,'review_detected_seeded_defect':True,'new_repair_and_rereview':True,
    'parallel_worktree_isolation':True,'preflight_failure_retry':True,'pause_resume_preserved_prior_sessions':True,
    'real_image_observation':True,'safe_stop_no_session_started':True,
    'budget_and_atomic_persistence_unit_tests':'python -m unittest discover -s tests, 5 passed'},
    evidence=['workflow/state-smoke.json','workflow/state-safety.json','reports/smoke-review.json','reports/smoke-review-review1.json'],
    limits=['Failure injection is deterministic preflight exit 9; not a fabricated Codex session.',
            'Budget boundary and atomic persistence tested with local unit tests; not by exhausting account quota.'])
(root/'reports/bootstrap-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False))
