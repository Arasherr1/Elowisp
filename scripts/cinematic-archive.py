"""Bundle matched captures for offline inspection. No repository or network access at viewing time."""
from pathlib import Path
import sys
import zipfile

old, new, target = map(Path, sys.argv[1:])
here = Path(__file__).resolve().parent
proof = here.parent/'docs/cinematic-world-overhaul/gallery'
with zipfile.ZipFile(target, 'x', allowZip64=True) as bundle:
    bundle.write(here/'cinematic-review.html','index.html')
    bundle.write(proof/'measurements.csv','measurements.csv')
    for root, label in [(old,'before'),(new,'after')]:
        paths = sorted(root.glob('*-*-*-*.webp'))
        assert len(paths)==352
        for frame in paths:
            bundle.write(frame, label+'/'+frame.name)
        for tier in ('high','ultra','medium','low'):
            bundle.write(root/(tier+'.json'),label+'/'+tier+'.json')
    for pattern in ['portals.webp','map-*.png','farewell-*.webp']:
        for f in proof.glob(pattern):
            bundle.write(f,'field-notes/'+f.name)
with zipfile.ZipFile(target) as check:
    assert check.testzip() is None
