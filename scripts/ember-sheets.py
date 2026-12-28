"""Package actual Playwright captures. Requires Pillow and DejaVu Sans."""
from pathlib import Path
from sys import argv
from PIL import Image, ImageDraw, ImageFont

root, out = map(Path, argv[1:])
out.mkdir(parents=True, exist_ok=True)
font = ImageFont.truetype("DejaVuSans.ttf", 18)
bold = ImageFont.truetype("DejaVuSans-Bold.ttf", 20)
stages = [
    ("entrance", "Entrance"), ("first", "I   Quenching"),
    ("second", "II   The split sanctuary"), ("secret", "Cinder Lily route"),
    ("third", "III   The vents"), ("fourth", "IV   Launch stone"),
    ("lift", "Updraft"), ("gate", "Exit"), ("end", "Completion"),
    ("t3.5", "3.5 s   Opening shot"),
]


def panel(filename, rows, columns, size):
    width, height = size
    gap, top = 12, 44
    board = Image.new("RGB", (gap + (width + gap) * columns,
                              gap + (height + top) * (len(rows) // columns)), "#100e1b")
    ink = ImageDraw.Draw(board)
    for i, (label, frame) in enumerate(rows):
        x = gap + (i % columns) * (width + gap)
        y = (i // columns) * (height + top)
        ink.text((x, y + 12), label, font=bold if width > 350 else font,
                 fill="#efb96b" if i % 2 else "#ece2cf")
        if frame.size != size:
            frame = frame.resize(size, Image.Resampling.LANCZOS)
        board.paste(frame, (x, y + top))
    board.save(out / (filename + ".webp"), quality=91, method=4)


def shot(name, orientation="landscape", quality="high", old=False):
    folder = "before" if old else ("enriched" if quality == "medium" else "hd")
    return Image.open(root / folder / f"{quality}-{orientation}-{name}.png").convert("RGB")


for orientation, size, cols in [("portrait", (292, 584), 4), ("landscape", (606, 303), 2)]:
    pairs = []
    for name, caption in stages:
        pairs += [(caption, shot(name, orientation, old=True)),
                  ("Remaster", shot(name, orientation))]
    panel(orientation, pairs, cols, size)

for orientation, size in [("portrait", (366, 732)), ("landscape", (702, 351))]:
    cuts = [("3.5", "Awakening"), ("6.9", "Ash eclipse"), ("8.7", "Unfurling"),
            ("10", "Lift"), ("12.5", "West fall"), ("14", "Dive"),
            ("17.5", "The turn"), ("20", "Dance of embers"),
            ("23", "Approach"), ("26.5", "The gift"), ("29", "Departure"), ("33", "First light")]
    panel("acts-" + orientation, [(t + " s    " + caption, shot("t" + t, orientation, "medium"))
                                   for t, caption in cuts], 3 if orientation == "portrait" else 2, size)

# 360 CSS pixels at DPR 3 give 1080 physical pixels across the screenshot.
# These crops preserve the Ultra pixels one for one, including any occlusion.
details = []
for name, caption, box in [
        ("fourth", "Guardian", (344, 520, 1064, 1030)),
        ("first", "Quenched paving", (226, 1050, 946, 1560)),
        ("entrance", "Surface flow", (68, 1600, 788, 2110)),
        ("second", "Fissures", (340, 345, 1060, 855))]:
    for old in [True, False]:
        details.append((caption if old else "Remaster", shot(name, "portrait", "ultra", old).crop(box)))
panel("details", details, 2, (720, 510))

tiers = [(quality.title() + "   /   " + caption, shot(name, "landscape", quality))
         for quality in ["medium", "high", "ultra"] for name, caption in
         [("fourth", "Hearth IV"), ("t26.5", "Feather")]]
panel("presets", tiers, 2, (720, 360))
