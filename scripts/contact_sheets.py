"""Contact sheets made from the actual PNG captures, including every step."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument('--scope', choices=['prototypes', 'final'], required=True)
args = parser.parse_args()
directory = Path(__file__).resolve().parent.parent / 'screenshots' / args.scope
chapters = [1, 4, 8] if args.scope == 'prototypes' else list(range(1, 11))
names = ['Opening', 'Open World', 'Beyond', 'Predictive', 'Hierarchy', 'Geometry', 'Evolution', 'Architecture', 'Evidence', 'Conclusion']
font_paths = ['C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']
font = next((ImageFont.truetype(p, 20) for p in font_paths if Path(p).is_file()), ImageFont.load_default(size=20))
thumb_w, thumb_h, label_h, gap = 384, 216, 34, 16
for width in [1366, 1920, 2560]:
    sheet = Image.new('RGB', (5 * (thumb_w + gap) + gap, len(chapters) * (thumb_h + label_h + gap) + gap + 42), '#e5ebf0')
    draw = ImageDraw.Draw(sheet)
    draw.text((gap, 12), f'HPRL / {args.scope} / source viewport {width}px / actual captures / columns STEP 0-4', font=font, fill='#152735')
    for row, chapter in enumerate(chapters):
        for step in range(5):
            file = directory / f'chapter-{chapter:02d}-{width}-step{step}.png'
            with Image.open(file) as image:
                thumb = image.convert('RGB').resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
            x, y = gap + step * (thumb_w + gap), 50 + row * (thumb_h + label_h + gap)
            sheet.paste(thumb, (x, y))
            draw.text((x, y + thumb_h + 5), f'{chapter:02d} {names[chapter - 1]} / step {step}', font=font, fill='#152735')
    sheet.save(directory / f'contact-sheet-{width}.jpg', quality=93)
    print(f'Contact sheet {width}: {len(chapters) * 5} real captures')
