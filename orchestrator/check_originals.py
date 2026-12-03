import hashlib,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
actual={str(p.relative_to(root)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((root/'references').rglob('*')) if p.is_file()}
baseline=root/'workflow/source-hashes.json'
if not baseline.exists():
    baseline.write_text(json.dumps(actual,ensure_ascii=False,indent=2),encoding='utf-8')
else:
    expected=json.loads(baseline.read_text(encoding='utf-8'))
    if actual!=expected: raise SystemExit('Original source hashes changed')
print(f'{len(actual)} original research files unchanged')
