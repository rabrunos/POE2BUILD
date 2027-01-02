"""Refresh the skill tutorial index. Keep known links on partial or failed reads."""
import datetime
import json
import re
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'data/videos.json'
CLIP = re.compile(r'''data-video-url=["']https://cdn\.poe2db\.tw/image/Art/Videos/SkillTutorials/([a-zA-Z0-9_ -]{1,120})\.webm["']''')
SLUG = re.compile(r'[a-zA-Z0-9_%-]{1,160}')
UA = 'poe2-almanac/1.0 (+https://github.com/rabrunos/poe2-almanac)'


def read_page(slug):
    if not SLUG.fullmatch(slug):
        return ''
    time.sleep(1.1)
    request = Request('https://poe2db.tw/us/' + slug, headers={'User-Agent': UA})
    try:
        with urlopen(request, timeout=15) as response:
            return response.read(8_000_000).decode('utf-8', errors='replace')
    except HTTPError as exc:
        if exc.code in (403, 429):
            raise
    except (URLError, TimeoutError):
        pass
    return ''


def candidates():
    resources = json.loads((ROOT / 'data/catalog.json').read_text())['resources']
    bundled = {g['u'] for path in resources['gems']
               for g in json.loads((ROOT / path).read_text()) if g['kind'] in ('G', 'H')}
    # Also pick up newly listed gems outside the bundled snapshot.
    for page in ('Skill_Gems', 'Spirit_Gems'):
        section = read_page(page).partition('GemsGemcutting"')[2].partition('</table>')[0]
        bundled.update(re.findall(r'href="/us/([A-Za-z0-9_%-]+)"', section))
    return sorted(bundled)


def main():
    files = json.loads(INDEX.read_text())
    # Spread refreshes over the week. Walk the entire list once per week.
    bucket = datetime.datetime.now(datetime.timezone.utc).weekday()
    targets = candidates()[bucket::7]
    successes = 0
    for slug in targets:
        page = read_page(slug)
        if 'GemPopup' not in page:
            continue
        successes += 1
        found = CLIP.search(page)
        if found:
            files[slug] = found[1]
    if successes < len(targets) // 2 or not successes:
        raise RuntimeError('Insufficient source coverage, keeping existing index')
    INDEX.write_text(json.dumps(files, sort_keys=True, indent=2) + '\n')
    print(f'Checked {successes} skill pages, {len(files)} video links indexed')


if __name__ == '__main__':
    main()
