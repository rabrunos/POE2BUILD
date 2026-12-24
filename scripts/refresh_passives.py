"""Build Atlas tree snapshots from the latest stable PoB release and PoE2DB locales."""
import argparse
import gzip
import json
import math
import re
import urllib.request
from pathlib import Path

REPO = 'PathOfBuildingCommunity/PathOfBuilding-PoE2'
DEST = Path(__file__).resolve().parents[1] / 'data' / 'passives'


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'rabrunos-POE2BUILD/1.2'})
    with urllib.request.urlopen(req, timeout=45) as response:
        return json.load(response)


def clean(text):
    return re.sub(r'\[(?:[^\]|]*\|)?([^\]]*)\]', r'\1', text).replace('\n', ' ')


def numbers(stats):
    return sorted(re.findall(r'[-+]?\d+(?:\.\d+)?', ' '.join(stats).replace(',', '.')))


def pack(src, locales, release, version):
    groups = src['groups']
    const = src['constants']
    classes = {c['name']: {a['name']:a['internalId'] for a in c['ascendancies']} for c in src['classes']}
    if len(classes)<10 or len(src['nodes'])<4900:
        raise ValueError('Incomplete tree')
    coords = {}
    sprites = locales['us']['sprites']
    for category in ['normalActive','notableActive','keystoneActive']:
        for key, pos in sprites[category]['0.5']['coords'].items():
            coords[key]=[pos[k] for k in ('x','y','w','h')]
    names = {lang:{} for lang in locales if lang!='us'}
    texts, art = {}, []
    for lang, words in names.items():
        words['asc']={a['id']:a['name'] for c in locales[lang]['classes'] for a in c.get('ascendancies',[])}
    def describe(row):
        icon = coords.get(row.get('icon','').replace('.dds','.png'))
        if icon not in art:
            art.append(icon)
        key = json.dumps([row.get('name',''),row.get('stats',[]),art.index(icon)],ensure_ascii=False)
        if key not in texts:
            texts[key]=len(texts)
        idx=texts[key]
        nid=str(row.get('skill',row.get('id')))
        for lang, words in names.items():
            if idx in words:
                continue
            data=locales[lang]
            loc=data['nodes'].get(nid) or data['skillOverrides'].get(nid)
            us=locales['us']['nodes'].get(nid) or locales['us']['skillOverrides'].get(nid)
            if not loc or not us or us.get('name')!=row.get('name'):
                continue
            stats=[clean(s) for s in loc.get('stats',[])]
            eng=[clean(s) for s in us.get('stats',[])]
            if numbers(stats)==numbers(row.get('stats',[])) and ' '.join(eng).lower()==' '.join(row.get('stats',[])).replace('\n',' ').lower():
                words[idx]=[clean(loc.get('name','')),stats]
        return idx
    nodes=[]
    for k,row in src['nodes'].items():
        if row.get('isOnlyImage') or row.get('isQuestReward'):
            continue
        group=groups[row['group']-1]
        if int(k) not in group['nodes']:
            raise ValueError('Node group mismatch')
        a=const['orbitAnglesByOrbit'][row['orbit']][row['orbitIndex']]
        r=const['orbitRadii'][row['orbit']]
        x=round(group['x']+math.sin(a)*r)
        y=round(group['y']-math.cos(a)*r)
        typ=next((t for key,t in [('classesStart','start'),('isAscendancyStart','asc'),('isKeystone','key'),('isJewelSocket','jewel'),('isNotable','notable'),('isAttribute','attr')] if row.get(key)),'small')
        opts=row.get('options',{})
        variants={k:describe(v) for k,v in opts.items() if 'stats' in v} if isinstance(opts,dict) else {}
        flags={}
        for key in ['classesStart','ascendancyName','unlockConstraint','isOnlyWeaponSet','isFreeAllocate','isMultipleChoiceOption','variantRequirement','recipe']:
            if row.get(key):
                flags[key]=row[key]
        nodes.append([int(k),x,y,describe(row),typ,[v['id'] for v in row['connections']],variants,flags])
    if len(nodes)<4700 or not all(len(words)>1600 for words in names.values()):
        raise ValueError('Missing passive data or locales')
    out=dict(release=release,version=version,classes=classes,nodes=nodes,art=art,labels=[json.loads(v) for v in texts])
    return {'tree':out,**names}


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--cache',type=Path,help='Use downloaded release and locale files for offline checks')
    args=cli.parse_args()
    cache=args.cache
    def load(file,url):
        return json.loads((cache/file).read_text()) if cache else fetch(url)
    api='https://api.github.com/repos/'+REPO
    release=load('trlatest',api+'/releases/latest')['tag_name']
    if not re.fullmatch(r'v\d+\.\d+\.\d+',release):
        raise ValueError(release)
    if cache:
        version='1_0'
    else:
        folders=fetch(api+'/contents/src/TreeData?ref='+release)
        version=max((f['name'] for f in folders if re.fullmatch(r'\d+_\d+',f['name'])), key=lambda v:tuple(map(int,v.split('_'))))
    src=load('newTree.json',f'https://raw.githubusercontent.com/{REPO}/{release}/src/TreeData/{version}/tree.json')
    patch=version.replace('_','.')
    locales={lang:load(f'tr{lang}.json',f'https://poe2db.tw/data/passive-skill-tree/{patch}/data_{lang}.json') for lang in ['us','pt','fr','de','sp']}
    files=pack(src,locales,release,patch)
    if cache:
        image=(cache/'treeskills.webp').read_bytes()
    else:
        url=f'https://poe2db.tw/data/passive-skill-tree/{patch}/assets/skills.webp'
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'rabrunos-POE2BUILD/1.2'})
            with urllib.request.urlopen(req,timeout=45) as response:
                image=response.read()
            if image[8:12]!=b'WEBP' or len(image)<100000:
                raise ValueError('Invalid image')
        except (OSError, ValueError):
            previous=json.loads(gzip.decompress((DEST/'tree.bin').read_bytes()))
            if previous['art']!=files['tree']['art']:
                raise ValueError('Cannot reuse icons with new coordinates')
            print('Keeping existing icons for unchanged atlas coordinates')
            image=(DEST/'skills.webp').read_bytes()
    if len(image)<100000 or image[8:12]!=b'WEBP':
        raise ValueError('Invalid icon atlas')
    DEST.mkdir(parents=True,exist_ok=True)
    (DEST/'skills.webp').write_bytes(image)
    for lang,values in files.items():
        raw=json.dumps(values,ensure_ascii=False,separators=(',',':')).encode()
        blob=gzip.compress(raw,compresslevel=9,mtime=0)
        print(lang,len(values),len(blob))
        (DEST/(lang+'.bin')).write_bytes(blob)
    (DEST/'version.json').write_text(json.dumps({'release':release,'version':patch})+'\n')


if __name__=='__main__':
    main()
