"""Run Start-HPRL.cmd and verify its browser handoff and production response."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from urllib.request import urlopen

root = Path(__file__).resolve().parents[2]
scratch = root / 'tmp'
scratch.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix='windows-launcher-', dir=scratch) as directory:
    target = Path(directory) / 'url.txt'
    observer = Path(directory) / 'observe_browser.py'
    observer.write_text(
        'from pathlib import Path\nimport sys\nPath(sys.argv[1]).write_text(sys.argv[2], encoding="utf-8")\n',
        encoding='utf-8',
    )
    env = dict(os.environ, PYTHONUNBUFFERED='1')
    env['BROWSER'] = f'"{Path(sys.executable).as_posix()}" "{observer.as_posix()}" "{target.as_posix()}" %s'
    process = subprocess.Popen([os.environ['COMSPEC'], '/d', '/c', 'Start-HPRL.cmd'], cwd=root,
                               env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                               creationflags=subprocess.CREATE_NO_WINDOW)
    try:
        until = time.monotonic() + 20
        while not (target.is_file() and target.stat().st_size):
            if process.poll() is not None:
                raise RuntimeError(f'Windows launcher exited {process.returncode}')
            if time.monotonic() >= until:
                raise TimeoutError('Windows launcher did not request a browser URL')
            time.sleep(0.1)
        url = target.read_text(encoding='utf-8')
        if not url.startswith('http://127.0.0.1:'):
            raise ValueError(f'Launcher yielded non-loopback URL: {url}')
        with urlopen(url, timeout=5) as response:
            page = response.read().decode()
            if response.status != 200 or 'HPRL LAB' not in page or '/assets/' not in page:
                raise ValueError('Windows launcher did not serve the production HTML')
            print(json.dumps({ 'entrypoint': 'Start-HPRL.cmd', 'server': '127.0.0.1', 'httpStatus': response.status,
                               'productionEntryLoaded': True, 'browserHandoffCaptured': True }))
    finally:
        if process.poll() is None:
            subprocess.run(['taskkill', '/PID', str(process.pid), '/T', '/F'], capture_output=True, timeout=8)
