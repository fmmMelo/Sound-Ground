"""Bundle local panels. All media is embedded for offline CEP and Electron."""
import base64
import json
import shutil
from pathlib import Path

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
files = sorted((dist / 'SFX').glob('*.wav'))
if len(files) != 30:
    raise SystemExit('Run make bank first.')
bank = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in files}
for name in ('premiere','resolve','standalone'):
    target = dist / name / 'com.soundground.panel'
    shutil.copytree(root/'panel',target,dirs_exist_ok=True)
    if name != 'standalone':
        shutil.copytree(root/'hosts'/name,target,dirs_exist_ok=True)
    (target/'bank.js').write_text('window.soundBank='+json.dumps(bank)+';')
    shutil.copy(root/'LICENSE',target)
