"""Build user archives without third-party native modules or signing keys."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from xml.etree.ElementTree import parse
import wave

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
parse(dist/'premiere/com.soundground.panel/CSXS/manifest.xml')
parse(dist/'resolve/com.soundground.panel/manifest.xml')
for file in (dist/'SFX').glob('*.wav'):
    with wave.open(str(file)) as src:
        assert src.getparams()[:3] == (2, 3, 48000)
        assert src.getnframes() > 0
for folder, label in [('standalone','Standalone'), ('resolve','Resolve'), ('SFX','SFX')]:
    source = dist / folder
    with ZipFile(dist/f'SoundGround-{label}.zip', 'w', ZIP_DEFLATED) as archive:
        for file in sorted(source.rglob('*')):
            if file.is_file() and file.suffix not in {'.node','.p12'}:
                archive.write(file, file.relative_to(source))
        if folder=='resolve':
            for script in sorted((root/'installers').glob('Resolve-*')):
                archive.write(script,script.name)
        archive.write(root/'README.md','README.md')
        archive.write(root/'LICENSE','LICENSE')
    with ZipFile(dist/f'SoundGround-{label}.zip') as archive:
        assert archive.testzip() is None
