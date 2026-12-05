"""Make compact contact sheets for the 13-chapter phase-three captures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent / "screenshots" / "phase3"
CHAPTERS = [
    "Overview", "Background", "Related Work", "Motivation", "Contribution I",
    "Contribution II", "Contribution III", "Evolution", "Architecture",
    "Experimental Setup", "Training Process", "Experimental Results", "Conclusion",
]
FONT = next((Path(p) for p in ("C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf") if Path(p).is_file()), None)
font = ImageFont.truetype(str(FONT), 18) if FONT else ImageFont.load_default()
thumb_w, thumb_h, label_h, gap = 320, 180, 30, 14
for width in (1920, 1366):
    source = ROOT / str(width)
    sheet = Image.new("RGB", (8 * (thumb_w + gap) + gap, len(CHAPTERS) * (thumb_h + label_h + gap) + 44), "#e5ebf0")
    draw = ImageDraw.Draw(sheet)
    draw.text((gap, 12), f"HPRL / phase3 / {width}px / actual captures", font=font, fill="#152735")
    for row, chapter in enumerate(CHAPTERS):
        count = [1, 5, 8, 5, 4, 4, 4, 4, 5, 2, 2, 3, 2][row]
        for step in range(count):
            with Image.open(source / f"chapter-{row + 1:02d}-step{step}.png") as image:
                thumb = image.convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
            x = gap + step * (thumb_w + gap)
            y = 42 + row * (thumb_h + label_h + gap)
            sheet.paste(thumb, (x, y))
            draw.text((x, y + thumb_h + 4), f"{row + 1:02d} {chapter} / {step}", font=font, fill="#152735")
    sheet.save(ROOT / f"contact-{width}.png", optimize=True)
    print(f"contact-{width}.png")
