"""Publish matched, lossless crops from portal-views.mjs. Requires Pillow and DejaVu Sans."""
from pathlib import Path
import csv
import json
import sys
from PIL import Image, ImageDraw, ImageFont

root, out = map(Path, sys.argv[1:3])
out.mkdir(exist_ok=True, parents=True)
font = ImageFont.truetype("DejaVuSans.ttf", 14)
gold = "#ebd19a"
ink = "#101e28"
stages = ["River", "Wind", "Moth", "Glowing Forest", "Crystal Cave", "Frozen Forest",
          "Tree of Life", "Still Marsh", "Wind Cliffs", "Echo Cavern", "Dawn Summit"]
bounds = json.loads((root / "original/bounds.json").read_text())
assert bounds == json.loads((root / "final/bounds.json").read_text())


def read(folder, key):
    with Image.open(root / folder / (key + ".png")) as im:
        return im.convert("RGB")


def detail(folder, key, isolated=False):
    x0, y0, x1, y1 = bounds[key]["box"]
    x, y = (x1 + x0) // 2, (y1 + y0) // 2
    assert x1 - x0 < 122 and y1 - y0 < 146
    return read(folder, key + ("-solo" if isolated else "")).crop((x-62, y-74, x+62, y+74))


def grid(name, rows):
    w, h = rows[0][0][1].size
    sheet = Image.new("RGB", ((w+6)*len(rows[0])+6, (h+32)*len(rows)+6), ink)
    draw = ImageDraw.Draw(sheet)
    for i, row in enumerate(rows):
        for j, (title, im) in enumerate(row):
            assert im.size == (w, h)
            x, y = j*(w+6)+6, i*(h+32)
            draw.text((x+w//2, y+17), title, font=font, anchor="mm", fill=gold)
            sheet.paste(im, (x, y+30))
    if name in ("mobile", "landscape", "desktop", "routes"):
        sheet.save(out / (name+".webp"), lossless=True)
    else:
        sheet.save(out / (name+".png"))


pairs = [("Before", "original"), ("After", "final")]
grid("crossings", [[(title+"   ·   "+label, read(folder, key).crop(rect))
                    for label, folder in pairs]
                   for title, key, rect in [
                       ("Forest", "trio", (0, 245, 360, 453)),
                       ("Locked", "lock", (0, 245, 360, 453)),
                       ("Return from River", "entry1", (0, 211, 360, 419)),
                       ("River exit", "exit1", (0, 223, 360, 431))]])
grid("carvings", [[(label+"   ·   "+arm, detail(folder, key, True).resize(
    (372, 444), Image.Resampling.NEAREST)) for arm, key in [
        ("Solar Relic", "gold"), ("Verdant Astral", "tide"), ("Blooming Sanctuary", "rose")]]
    for label, folder in pairs])
rows = []
for n, stage in enumerate(stages, 1):
    forest = ["tide", "gold", "rose"][n-1] if n <= 3 else "forest"+str(n)
    row = []
    for role, key in [("Home", forest), ("Return", "entry"+str(n)), ("Exit", "exit"+str(n))]:
        for label, folder in pairs:
            if key in bounds:
                row.append((stage if not row else role+" · "+label, detail(folder, key)))
            else:
                assert role == "Exit" and n in (7, 11)
                row.append(("No exit gate", Image.new("RGB", (124, 148), ink)))
    rows.append(row)
grid("routes", rows)
frames = [read("reel", f"idle{i:02d}").crop((0, 258, 360, 434)) for i in range(60)]
frames[0].save(out / "idle.webp", lossless=True, save_all=True, append_images=frames[1:],
               duration=100, loop=0)
grid("arrival", [[(f"{i*80} ms", read("reel", "arrival"+str(i)).crop(
    (167, 273, 283, 419)).resize((232, 292), Image.Resampling.NEAREST)) for i in (0, 2, 4, 8)]])
if (root / "A/trio.png").exists():
    grid("studies", [[(title, read(folder, "trio").crop((0, 268, 360, 426)))
                     for folder, title in row] for row in [
                         [("A", "A   ·   Bronze relief"), ("B", "B   ·   Climbing roots")],
                         [("C", "C   ·   Hybrid"), ("final", "Final   ·   Destination seals")]]])
grid("detail", [[(label, read(folder, "trio").crop((0, 253, 360, 445)))
                 for folder, label in row] for row in [
                     [("low", "Low"), ("medium", "Medium")],
                     [("final", "High"), ("quiet", "Reduced motion and effects")]]])
for size, name in [("1920x1080x1", "desktop"), ("844x390x2", "landscape")]:
    grid(name, [[(label+"   ·   "+size, read(prefix+"-"+size, "trio"))]
                for label, prefix in [("Before", "base"), ("After", "new")]])
grid("mobile", [[(stage, read("smoke", "arrival-"+str(n))) for n, stage in
                  enumerate(stages[:3], 1)]])

# Save the measurements beside the images. A named pose has independent
# origin, angle and inclusive raster bounds in each input.
def measurements(folder):
    rows = json.loads((root / folder / "bounds.json").read_text())
    for line in (root / (folder+".log")).read_text().splitlines():
        name, draws, triangles, box = line.split()
        record = rows[name]
        assert list(map(int, box.split(","))) == record["box"]
        record["stats"] = [int(draws), int(triangles)]
    return rows


with (out / "comparisons.csv").open("w", newline="") as stream:
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(["viewport_dpr", "pose", "x", "y", "z", "yaw", "left", "top", "right", "bottom",
                     "old_draws", "old_triangles", "new_draws", "new_triangles"])
    for size in ["360x640x2", "320x480x2", "390x844x3", "412x915x3", "430x932x3",
                 "768x1024x2", "844x390x2", "1920x1080x1"]:
        a, b = ("original", "final") if size == "360x640x2" else ("base-"+size, "new-"+size)
        old, new = measurements(a), measurements(b)
        assert old.keys() == new.keys()
        for name, item in old.items():
            assert all(item[k] == new[name][k] for k in ("box", "origin", "yaw"))
            writer.writerow([size, name, *item["origin"], item["yaw"], *item["box"],
                             *item["stats"], *new[name]["stats"]])
