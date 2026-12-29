"""QA only. Assemble WebGL captures without reshooting, painting or stretching.
python3 scripts/cinematic-sheets.py ../before ../after ../scratch/world-shots ../scratch/farewell
Set SHEETS=high to review the first pass while other presets render.
"""
import csv
import json
import os
from pathlib import Path
import sys
from PIL import Image

old, new, gates, film = map(Path, sys.argv[1:])
out = Path('docs/cinematic-world-overhaul/gallery')
out.mkdir(parents=True, exist_ok=True)
stages = ['depths12', 'depths13', 'depths14', 'depths15', 'dawn12', 'dawn13', 'dawn14', 'dawn15']
names = ['luminous-caverns', 'crimson-silk', 'astral-ocean', 'ember-depths',
         'rain-gardens', 'amber-conservatory', 'moonshadow-observatory', 'sea-of-memories']
originals = ['home'] + ['original'+str(i) for i in range(1, 12)]
poses = ['entry', 'early', 'middle', 'late', 'secret', 'landmark', 'ending']
# Top left corners of 384 x 320 native crops from the 720 x 1280 portrait buffer.
details = [('early', 41, 138), ('landmark', 180, 62), ('early', 297, 71), ('early', 160, 102),
           ('early', 12, 175), ('landmark', 230, 139), ('early', 104, 90), ('landmark', 213, 195)]
tiers = ['low','medium','high','ultra']
mode = os.getenv('SHEETS', 'all')


def sheet(name, frames, columns, w, h, *, crop=None, quality=87):
    assert len(frames) % columns == 0
    gap = 5
    canvas = Image.new('RGB', ((w+gap)*columns-gap, (h+gap)*(len(frames)//columns)-gap), '#0c1322')
    for i, path in enumerate(frames):
        with Image.open(path) as frame:
            if crop:
                x, y = crop
                assert x+w <= frame.width and y+h <= frame.height
                frame = frame.crop((x, y, x+w, y+h))
            elif frame.size != (w, h):
                # A fractional target may ceil to 480 x 854. Both dimensions
                # must agree with the intended scale within a physical pixel.
                assert frame.width >= w and abs(frame.height - frame.width*h/w) < 1
                frame = frame.resize((w, h), Image.Resampling.LANCZOS)
            canvas.paste(frame, ((i % columns)*(w+gap), (i // columns)*(h+gap)))
    canvas.save(out/(name+'.webp'), quality=quality, method=4)


def view(stage, pose, direction='tall', tier='high'):
    return '-'.join([tier, direction, stage, pose])+'.webp'


def compare(tier):
    def read(folder):
        rows = json.loads((folder/(tier+'.json')).read_text())
        files = {r['file']: r for r in rows}
        assert len(files) == len(rows) == (136 if tier in ['high', 'ultra'] else 40)
        return files
    a, b = read(old), read(new)
    assert a.keys() == b.keys()
    for name in sorted(a):
        left, right = a[name], b[name]
        assert all(left.get(k) == right.get(k) for k in ('name', 'stone', 'buffer', 'player', 'id', 'route', 'at')), name
        assert max(abs(x-y) for x,y in zip(left['camera'], right['camera'])) < 1e-7, name
        for folder, row in [(old, left), (new, right)]:
            assert not row['error'] and row['calls'] <= 100 and row['triangles'] <= 150000
            with Image.open(folder/name) as image:
                assert list(image.size) == row['buffer']
        yield [name, *right['buffer'], right['stone'], *[r[k] for r in (left, right)
               for k in ('calls','triangles','geometries','textures','points','programs')]]


if mode in ('high', 'all'):
    list(compare('high'))
    for i, (stage, slug) in enumerate(zip(stages, names)):
        frames = [folder / view(stage, pose) for pose in ('entry','early','middle','late') for folder in (old, new)]
        sheet(slug, frames, 4, 270, 480)
        frames = [folder / view(stage, pose, 'wide') for pose in ('secret','landmark','ending') for folder in (old, new)]
        sheet(slug+'-wide', frames, 2, 576, 324)
        pose, x, y = details[i]
        sheet(slug+'-detail', [folder/view(stage, pose) for folder in (old,new)],
              2, 384, 320, crop=(x,y), quality=97)
    for j in range(0,12,6):
        frames = [folder / view(stage, 'route') for stage in originals[j:j+6] for folder in (old,new)]
        sheet('forest-'+str(j), frames, 4, 216, 384)
    sheet('home', [folder/view('home','route','wide') for folder in (old,new)], 1, 960, 540)

if mode in ('extras','all'):
    portals = json.loads((gates/'portals.json').read_text())
    assert len(portals) == 8
    sheet('portals', [gates/(p['id']+'.webp') for p in portals], 4, 336, 416, quality=95)
    for width in (320,640):
        (out/f'map-{width}.png').write_bytes((gates/f'map-{width}.png').read_bytes())
    frames = [film/(name+'.png') for name in ('01-salute','02-turn','03-bank','04-dive','05-departure')]
    for i, path in enumerate(frames):
        with Image.open(path) as frame:
            frame.save(out/f'farewell-{i}.webp', quality=92, method=4)
    sheet('farewell-hud', [film/'02-turn-hud.png'], 1, 960, 540)

if mode in ('tiers','all'):
    with (out/'measurements.csv').open('w') as dest:
        writer = csv.writer(dest,lineterminator='\n')
        writer.writerow(['frame','width','height','stone'] + [version + '_' + key
            for version in ('before','after') for key in ('calls','triangles','geometries','textures','points','programs')])
        for tier in tiers:
            writer.writerows(compare(tier))
    for j in (0,4):
        sheet('presets-'+str(j), [new/view(stage,'early',tier=t) for stage in stages[j:j+4] for t in tiers], 4, 234, 416)
        sheet('ultra-'+str(j), [folder/view(stage,'landmark','wide','ultra') for stage in stages[j:j+4]
              for folder in (old,new)], 2, 576, 324)
    sheet('ultra-eye', [folder/view('depths14','early',tier='ultra') for folder in (old,new)],
          2, 570, 480, crop=(445,106), quality=97)
