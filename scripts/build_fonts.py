"""Write the fonts into css/fonts.css, so the first paint already has them and the header never shifts.

    python3 scripts/build_fonts.py   # after adding an icon or changing a font, needs fonttools and brotli

Icons are the glyphs that any stylesheet names, such as content: '\\eb2e'. The full files stay in assets/fonts/.
"""
import base64
import io
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SHEET = ROOT / 'css/fonts.css'
FONTS = [('Inter', '100 900', 'inter'), ('Cinzel', '600', 'cinzel'), ('Tabler', '400', 'tabler')]
MARK = ' */\n'


def icons():
    sheets = '\n'.join(path.read_text() for path in sorted((ROOT / 'css').glob('*.css')))
    return sorted({int(code, 16) for code in re.findall(r"content:\s*'\\([ef][0-9a-f]{3})'", sheets)})


def embed(name):
    path = ROOT / f'assets/fonts/{name}.woff2'
    if name != 'tabler':
        return path.read_bytes()
    font = TTFont(path)
    tool = subset.Subsetter(subset.Options(layout_features=[], notdef_outline=False, hinting=False))
    tool.populate(unicodes=icons())
    tool.subset(font)
    missing = set(icons()) - set(font.getBestCmap())
    if missing:
        raise SystemExit('Not in the icon font: ' + ', '.join(f'{code:x}' for code in sorted(missing)))
    # The source says that every drawing starts at the left edge. Without its margin an icon sits off centre.
    for glyph, (width, _) in font['hmtx'].metrics.items():
        drawing = font['glyf'][glyph]
        drawing.recalcBounds(font['glyf'])
        font['hmtx'].metrics[glyph] = (width, getattr(drawing, 'xMin', 0))
    font.flavor = 'woff2'
    out = io.BytesIO()
    font.save(out)
    return out.getvalue()


def main():
    rules = SHEET.read_text().rsplit(MARK, 1)[-1]
    faces = ''
    for family, weight, name in FONTS:
        data = embed(name)
        print(family, len(data), 'bytes')
        faces += (
            f'@font-face {{\n  font-family: {family};\n  font-weight: {weight};\n  font-display: block;\n'
            f"  src: url('data:font/woff2;base64,{base64.b64encode(data).decode()}') format('woff2');\n}}\n"
        )
    listed = '/* Icons: ' + ' '.join(f'{code:x}' for code in icons()) + MARK
    SHEET.write_text('/* Written by scripts/build_fonts.py. Add icon rules at the end and run it again. */\n' + faces + listed + rules)


if __name__ == '__main__':
    main()
