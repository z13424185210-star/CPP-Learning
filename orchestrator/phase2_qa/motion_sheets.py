"""Compose only real sequential browser frames into labeled contact sheets."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

directory = Path(sys.argv[1]).resolve()
manifest = json.loads((directory / 'manifest.json').read_text(encoding='utf-8'))
font = ImageFont.load_default(size=18)
for width in (1366, 1920, 2560):
    clips = [clip for clip in manifest['clips'] if clip['viewport']['width'] == width]
    recordings = [item for item in manifest.get('recordings', []) if item['viewport']['width'] == width]
    thumb_w, thumb_h, h = 320, 180, 222
    sheet = Image.new('RGB', (5 * (thumb_w+8)+8, 36+len(clips)*h+len(recordings)*116), '#eef3f7')
    draw = ImageDraw.Draw(sheet)
    draw.text((10, 7), f'HPRL normal motion | {width}px source | BEFORE / EARLY / MIDDLE / LATE / END', fill='#14263a', font=font)
    for row, clip in enumerate(clips):
        y = 36 + row*h
        draw.text((8,y), f"{clip['chapter']:02d}/{clip['step']} to {clip['nextChapter']:02d}/{clip['nextStep']}  {clip['id']}", fill='#14263a', font=font)
        for col, frame in enumerate(clip['frames']):
            x=8+col*(thumb_w+8)
            with Image.open(directory/frame['filename']) as png:
                thumb=png.convert('RGB').resize((thumb_w,thumb_h), Image.Resampling.LANCZOS)
            sheet.paste(thumb,(x,y+22))
            draw.text((x,y+202), frame['label'] + (f"  {frame['elapsedMs']}ms" if frame['elapsedMs'] is not None else ''), fill='#14263a', font=font)
    for row, recording in enumerate(recordings):
        y = 36 + len(clips)*h + row*116
        frames = recording['frames']
        draw.text((8,y), f"Compositor recording | {recording['id']} | {len(frames)} recorded frames", fill='#14263a', font=font)
        start = max(0, len(frames) // 3 - 5)
        for col, frame in enumerate(frames[start:start+11]):
            x = 8 + col*147
            with Image.open(directory/frame['filename']) as jpg:
                sheet.paste(jpg.convert('RGB').resize((140,79),Image.Resampling.LANCZOS), (x,y+22))
            draw.text((x,y+100), f"{frame['elapsedMs']} ms", fill='#14263a', font=font)
    sheet.save(directory/f'contact-{width}.png', optimize=True)
