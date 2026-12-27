"""Assemble the local browser captures. Requires Pillow and DejaVu Sans.
python3 scripts/obstacle-sheets.py /path/to/captures docs/art
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

source, target = (Path(p) for p in sys.argv[1:])
target.mkdir(parents=True, exist_ok=True)
titles = [
    "Home", "River", "Wind", "Moth", "Glowing Forest", "Crystal Cave",
    "Frozen Forest", "Tree of Life", "Still Marsh", "Wind Cliffs",
    "Echo Cavern", "Dawn Summit"
]
groups = [[] for _ in titles]
for row in (source / "before.log").read_text().splitlines():
    stage, pose, calls, triangles = row.split()
    groups[int(stage)].append(pose)

bold = ImageFont.truetype("DejaVuSans-Bold.ttf", 18)
small = ImageFont.truetype("DejaVuSans.ttf", 15)
bg, cream, mint = "#0b1624", "#fff3d1", "#8dd6c5"


def save(canvas, name):
    canvas.save(target / (name + ".webp"), quality=85, method=5)


def capture(folder, pose):
    with Image.open(source / folder / (pose + ".png")) as photo:
        return photo.convert("RGB")


# Keep actual internal pixels in the two matching columns. The third column
# is a second render from the same position with the lens zoomed in.
for stage, names in enumerate(groups):
    w, h = 360, 246
    sheet = Image.new("RGB", (3 * (w + 6) + 6, 54 + len(names) * (h + 30) + 6), bg)
    draw = ImageDraw.Draw(sheet)
    draw.text((8, 5), f"Elowisp   /   {stage:02}    {titles[stage]}", cream, bold)
    for i, caption in enumerate(["Before    ·    main 602f999", "After    ·    High", "Detail    ·    1.8× lens"]):
        draw.text((8 + i * (w + 6), 33), caption, mint, small)
    for r, pose in enumerate(names):
        y = 54 + r * (h + 30)
        draw.text((8, y+4), pose, cream, small)
        for i, (folder, key) in enumerate([("before", pose), ("after", pose), ("after", pose + "-detail")]):
            shot = capture(folder, key)
            assert shot.size == (360, 640)
            top = (276 if i == 2 else 244) if stage == 0 else (258 if i == 2 else 225)
            if pose in ("dive", "rest", "bloom", "heart"):
                top -= 36
            if pose == "reflection":
                top += 26
            sheet.paste(shot.crop((0, top, w, top+h)), (6 + i * (w + 6), y+26))
    save(sheet, f"{stage:02}")

for filename, groups, poses in [
    ("wide", ["base-high", "after-high"], ["charge", "bridge", "split"]),
    ("quality", ["after-low", "after-medium", "after-high"], ["vine", "ice"])
]:
    sheet = Image.new("RGB", (856, 6 + len(groups) * len(poses) * 420), bg)
    draw = ImageDraw.Draw(sheet)
    for j, pose in enumerate(poses):
        for i, folder in enumerate(groups):
            y = 6 + (j * len(groups) + i) * 420
            draw.text((8, y), f"{pose}    /    {folder}", mint, small)
            photo = capture(folder, pose)
            assert photo.size == (844, 390)
            sheet.paste(photo, (6, y+23))
    save(sheet, filename)

frames = []
for f in sorted((source / "motion").glob("*.png")):
    with Image.open(f) as image:
        frames.append(image.convert("RGB").crop((0, 204, 360, 484)))
if frames:
    frames[0].save(target / "charge.webp", save_all=True, append_images=frames[1:],
                   duration=100, loop=0, quality=87, method=4)


# Reference shots below preserve HTML controls and the full portrait crop.
if (source / "gates" / "wall-open.png").exists():
    sheet = Image.new("RGB", (3 * 396 + 6, 886), bg)
    draw = ImageDraw.Draw(sheet)
    for j, pose in enumerate(["warning", "bump", "wall-open"]):
        shot = capture("gates", pose)
        assert shot.size == (390, 844)
        draw.text((9 + j*396, 8), pose, mint, bold)
        sheet.paste(shot, (6 + j*396, 36))
    save(sheet, "touch")

if (source / "quiet" / "split.png").exists():
    sheet = Image.new("RGB", (4 * 366 + 6, 682), bg)
    draw = ImageDraw.Draw(sheet)
    for j, pose in enumerate(["fold", "charge", "split", "twins"]):
        shot = capture("quiet", pose)
        assert shot.size == (360, 640)
        draw.text((9 + j*366, 8), pose, mint, bold)
        sheet.paste(shot, (6 + j*366, 36))
    save(sheet, "reduced")

# Compact review panel for the pull request, at the same native scale.
cases = [
    ("Moth", "charge"), ("Glowing Forest", "vine"),
    ("Wind Cliffs", "bridge"), ("Echo Cavern", "split"), ("Dawn Summit", "ice")
]
sheet = Image.new("RGB", (750, 54 + len(cases) * 209), bg)
draw = ImageDraw.Draw(sheet)
for j, label in enumerate(["Before", "After"]):
    draw.text((11 + j*370, 12), label, cream, bold)
for i, (name, pose) in enumerate(cases):
    y = 43 + 209*i
    draw.text((10, y), name, mint, small)
    for j, folder in enumerate(["before", "after"]):
        photo = capture(folder, pose)
        sheet.paste(photo.crop((0, 270, 360, 448)), (10 + 370*j, y+22))
save(sheet, "highlights")
