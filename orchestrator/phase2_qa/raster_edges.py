"""Separate very small edge-local raster differences from visual mismatches."""
from pathlib import Path
import json
import sys
from PIL import Image, ImageChops, ImageFilter, ImageOps

first, second, output = map(Path, sys.argv[1:])
a, b = (Image.open(name).convert('RGB') for name in (first, second))
if a.size != b.size:
    raise ValueError('Cannot compare frames with different dimensions')
channels = ImageChops.difference(a, b).split()
mask = ImageChops.lighter(ImageChops.lighter(*channels[:2]), channels[2]).point(lambda x: 255 if x else 0)
channel_distance = ImageChops.add(ImageChops.add(*channels[:2]), channels[2])


def edges(image):
    bands = [band.filter(ImageFilter.FIND_EDGES).point(lambda x: 255 if x >= 28 else 0) for band in image.split()]
    return ImageChops.lighter(ImageChops.lighter(*bands[:2]), bands[2]).filter(ImageFilter.MaxFilter(3))


shared = ImageChops.multiply(edges(a), edges(b))
outside_mask = ImageChops.subtract(mask, shared)
outside = outside_mask.histogram()[255]
material_outside = ImageChops.multiply(outside_mask, channel_distance.point(lambda x: 255 if x > 1 else 0)).histogram()[255]
changed = mask.histogram()[255]
fraction = changed / (a.width * a.height)
if fraction > 0.001 or material_outside or outside > 32:
    classification = 'material-raster-difference'
elif outside:
    classification = 'edge-plus-unit-rounding'
else:
    classification = 'strict-edge-only'
ImageOps.colorize(mask, '#071421', '#ff944d').save(output.with_suffix('.png'))
output.write_text(json.dumps({
    'classification': classification,
    'changedPixels': changed,
    'pixelsOutsideSharedEdgeNeighborhood': outside,
    'materialPixelsOutsideSharedEdgeNeighborhood': material_outside,
    'fraction': fraction,
}, indent=2), encoding='utf-8')
