"""Render link previews and thumbnails for the almanac from the bundled artwork packs.

Chat apps do not run JavaScript, so each almanac page needs a real image file.
Only entries whose source artwork changed are rendered again. Needs Pillow.
"""
import argparse
import base64
import hashlib
import io
import json
import re
import unicodedata
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PREVIEWS = ROOT / 'assets' / 'preview'
THUMBS = ROOT / 'assets' / 'thumb'
SIZE = (800, 420)
# Gem icons are 88px squares, so a smaller preview loses nothing.
GEM_SIZE = (600, 315)
THUMB = 96
# Same route names as src/share.js.
ROUTES = {'I': 'item', 'G': 'skill', 'S': 'support', 'H': 'item-skill'}
# Background, glow and frame follow the card colours in css/catalog.css.
TONES = {
    'I': ((21, 22, 25), (104, 76, 44), (201, 158, 98)),
    'G': ((17, 25, 27), (45, 92, 83), (122, 190, 172)),
    'H': ((17, 25, 27), (45, 92, 83), (122, 190, 172)),
    'S': ((23, 21, 28), (84, 62, 102), (176, 148, 204)),
}


def read(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def route(entry):
    name = ' '.join(entry['source'].split('|')[1:])
    name = unicodedata.normalize('NFD', name)
    name = re.sub('[\u0300-\u036f\'’]', '', name).lower()
    return ROUTES[entry['kind']] + '/' + re.sub('[^a-z0-9]+', '-', name).strip('-')


def backdrop(kind):
    base, glow, line = TONES[kind]
    w, h = SIZE
    image = Image.new('RGB', SIZE, base)
    light = ImageChops.invert(Image.radial_gradient('L')).resize((w, int(h * 1.5)), Image.Resampling.BICUBIC)
    light = light.crop((0, int(h * 0.25), w, int(h * 0.25) + h)).point(lambda v: max(0, v - 70) * 255 // 185)
    image.paste(Image.new('RGB', SIZE, glow), mask=light)
    # Draw the frame at 3x, then reduce it for smooth diagonals.
    k, cx, cy = 3, w * 3 // 2, h * 3 // 2
    frame = Image.new('L', (w * k, h * k))
    draw = ImageDraw.Draw(frame)
    draw.ellipse([cx - 178 * k, cy - 178 * k, cx + 178 * k, cy + 178 * k], outline=46, width=10 * k)
    draw.ellipse([cx - 164 * k, cy - 164 * k, cx + 164 * k, cy + 164 * k], outline=96, width=k)
    r = 190 * k
    draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], outline=120, width=k)
    draw.rectangle([14 * k, 14 * k, (w - 14) * k, (h - 14) * k], outline=58, width=k)
    image.paste(Image.new('RGB', SIZE, line), mask=frame.resize(SIZE, Image.Resampling.LANCZOS))
    return image


def fit(art, box, limit=2.3):
    # Small artwork turns blurry when it is stretched to the whole box.
    ratio = min(box[0] / art.width, box[1] / art.height, limit)
    size = (max(1, round(art.width * ratio)), max(1, round(art.height * ratio)))
    return art.resize(size, Image.Resampling.LANCZOS)


def preview(art, kind, scene):
    image = scene.copy()
    art = fit(art, (380, 348) if kind == 'I' else (196, 196))
    x, y = (SIZE[0] - art.width) // 2, (SIZE[1] - art.height) // 2
    shadow = Image.new('L', SIZE)
    shadow.paste(art.getchannel('A'), (x, y + 10))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12)).point(lambda v: v * 3 // 4)
    image.paste(Image.new('RGB', SIZE), mask=shadow)
    image.paste(art, (x, y), art)
    return image if kind == 'I' else image.resize(GEM_SIZE, Image.Resampling.LANCZOS)


def thumbnail(art):
    canvas = Image.new('RGBA', (THUMB, THUMB))
    art = fit(art, (THUMB, THUMB))
    canvas.paste(art, ((THUMB - art.width) // 2, (THUMB - art.height) // 2))
    return canvas


def cover(arts):
    """Preview for the home page and the almanac index."""
    image = backdrop('I')
    for art, x, height in arts:
        art = fit(art, (220, height))
        image.paste(art, (x - art.width // 2, (SIZE[1] - art.height) // 2), art)
    return image


def save(image, path, **options):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, **options)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--all', action='store_true', help='render every image again')
    args = parser.parse_args()
    catalog = read('data/catalog.json')['resources']
    entries = [x for key in ('items', 'gems') for path in catalog[key] for x in read(path)]
    packs, art_index = {}, read('data/art.json')
    manifest_path = PREVIEWS / 'index.json'
    known = json.loads(manifest_path.read_text()) if manifest_path.exists() and not args.all else {}
    scenes = {kind: backdrop(kind) for kind in TONES}
    manifest, rendered, originals = {}, 0, {}

    for entry in entries:
        key = f"i{entry['i']}" if entry['kind'] == 'I' else entry['im']
        pack = art_index[key]
        if pack not in packs:
            packs[pack] = read(pack)
        raw = base64.b64decode(packs[pack][key].split(',', 1)[1])
        name = route(entry)
        if name in manifest:
            raise ValueError('Duplicate route: ' + name)
        manifest[name] = hashlib.sha1(raw).hexdigest()[:8]
        originals[name] = raw
        large, small = PREVIEWS / (name + '.jpg'), THUMBS / (name + '.webp')
        if known.get(name) == manifest[name] and large.exists() and small.exists():
            continue
        art = Image.open(io.BytesIO(raw)).convert('RGBA')
        save(preview(art, entry['kind'], scenes[entry['kind']]), large, quality=80, optimize=True, progressive=True)
        save(thumbnail(art), small, quality=80, method=6)
        rendered += 1

    for folder in (PREVIEWS, THUMBS):
        for path in folder.glob('*/*'):
            if path.relative_to(folder).with_suffix('').as_posix() not in manifest:
                path.unlink()

    atlas = PREVIEWS / 'atlas.jpg'
    if args.all or not atlas.exists():
        open_art = lambda name: Image.open(io.BytesIO(originals[name])).convert('RGBA')
        lineup = [('item/atziris-disdain', 130, 190), ('item/astramentis', 670, 170)]
        lineup += [('item/hand-of-wisdom-and-action', 265, 250), ('item/headhunter', 535, 130)]
        lineup += [('item/kaoms-heart', 400, 330)]
        lineup = [row for row in lineup if row[0] in originals]
        save(cover([(open_art(n), x, h) for n, x, h in lineup]), atlas, quality=84, optimize=True, progressive=True)

    manifest_path.write_text(json.dumps(dict(sorted(manifest.items())), indent=0) + '\n')
    print(f'{len(manifest)} entries, {rendered} rendered')


if __name__ == '__main__':
    main()
