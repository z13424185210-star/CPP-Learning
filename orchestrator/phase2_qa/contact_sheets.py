"""Contact sheets made from the actual PNG captures, including every step."""
from pathlib import Path
import argparse
from io import BytesIO
import os
import subprocess
from zipfile import ZipFile
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument('--scope', choices=['prototypes', 'upgrade', 'final'], required=True)
args = parser.parse_args()
root = Path(os.environ['HPRL_QA_ROOT']) if 'HPRL_QA_ROOT' in os.environ else Path(__file__).resolve().parents[2]
directory = root / 'screenshots' / args.scope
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
    sheet.save(directory / f'contact-{width}.png', optimize=True)
    print(f'Contact sheet {width}: {len(chapters) * 5} real captures')

if args.scope == 'final':
    workspace = Path(__file__).resolve().parents[2]
    archive = workspace / 'HPRL_Review.zip'
    baseline_git = subprocess.check_output(['git', 'rev-parse', 'hprl-phase1-candidate'], cwd=root, text=True).strip()
    comparison_steps = [2, 3, 3, 4, 2, 3, 3, 3, 3, 4]
    comparison = Image.new('RGB', (1300, 1800), '#e5ebf0')
    draw = ImageDraw.Draw(comparison)
    draw.text((12, 8), f'Phase 1 ten-chapter candidate {baseline_git[:12]} | 1920 x 1080 browser captures', font=font, fill='#152735')

    def make_baseline_panel(load):
        for chapter, step in enumerate(comparison_steps, start=1):
            name = f'chapter-{chapter:02d}-1920-step{step}.png'
            x = 12 + ((chapter - 1) % 2) * 644
            y = 40 + ((chapter - 1) // 2) * 347
            draw.text((x, y), f'{chapter:02d} {names[chapter - 1]} / STEP {step}', font=font, fill='#152735')
            with Image.open(BytesIO(load(name))) as original:
                if original.size != (1920, 1080):
                    raise ValueError(f'Unexpected baseline size for {name}: {original.size}')
                comparison.paste(original.convert('RGB').resize((560, 315), Image.Resampling.LANCZOS), (x, y + 26))

    if archive.is_file():
        with ZipFile(archive) as baseline:
            make_baseline_panel(lambda filename: baseline.read(f'screenshots/candidate/{filename}'))
    else:
        make_baseline_panel(lambda filename: subprocess.check_output(
            ['git', 'show', f'{baseline_git}:screenshots/final/{filename}'], cwd=root))
    comparison.save(directory / 'phase1-comparison-1920.png', optimize=True)
