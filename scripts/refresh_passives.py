"""Build Atlas tree snapshots from the latest stable PoB release and PoE2DB locales.

Each game version has its own folder, so builds keep the tree they were made with.
A refresh only writes the newest version. Older folders are never replaced.
Use --archive 0_4 0_5 to add an older tree that Path of Building still ships.
"""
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
    req = urllib.request.Request(url, headers={'User-Agent': 'rabrunos-poe2-almanac/1.2'})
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
    nodes=layout(src,describe)
    if len(nodes)<4700 or not all(len(words)>1600 for words in names.values()):
        raise ValueError('Missing passive data or locales')
    out=dict(release=release,version=version,classes=classes,nodes=nodes,art=art,labels=[json.loads(v) for v in texts])
    return {'tree':out,**names}


def layout(src, describe):
    groups, const, nodes = src['groups'], src['constants'], []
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
    return nodes


def read_bin(path):
    return json.loads(gzip.decompress(path.read_bytes()))


def write_bins(version, files):
    folder=DEST/version
    folder.mkdir(parents=True,exist_ok=True)
    for name,values in files.items():
        raw=json.dumps(values,ensure_ascii=False,separators=(',',':')).encode()
        blob=gzip.compress(raw,compresslevel=9,mtime=0)
        print(version,name,len(values),len(blob))
        (folder/(name+'.bin')).write_bytes(blob)


def write_index():
    trees=[read_bin(path) for path in DEST.glob('*/tree.bin')]
    trees.sort(key=lambda t:tuple(map(int,t['version'].split('.'))),reverse=True)
    rows=[{'version':t['version'],'release':t['release']} for t in trees]
    (DEST/'index.json').write_text(json.dumps(rows,indent=1)+'\n')


NUMBER=re.compile(r'\d+(?:[.,]\d+)?')


def phrases(labels, table):
    """Names and single lines, with every number replaced by a slot."""
    names, lines = {}, {}
    for i,(name,stats,_) in enumerate(labels):
        text=table.get(str(i))
        if not text:
            continue
        names.setdefault(name,text[0])
        if len(stats)!=len(text[1]):
            continue
        for english,local in zip(stats,text[1]):
            english=english.replace('\n',' ')
            lines[english]=local
            # Only reuse a line for other values when its numbers keep their order.
            if NUMBER.findall(english)==[n.replace(',','.') for n in NUMBER.findall(local)]:
                lines.setdefault(NUMBER.sub('#',english),NUMBER.sub('#',local))
    return names, lines


def translate(line, lines):
    line=line.replace('\n',' ')
    if line in lines:
        return lines[line]
    pattern=lines.get(NUMBER.sub('#',line))
    if not pattern:
        return None
    values=iter(NUMBER.findall(line))
    return re.sub('#',lambda _:next(values),pattern)


def archive(version, src, base_src, release):
    """Older trees have no artwork or translations of their own. Reuse those with the same icon or text."""
    newest=json.loads((DEST/'index.json').read_text())[0]['version']
    base=read_bin(DEST/newest/'tree.bin')
    label={row[0]:base['labels'][row[3]] for row in base['nodes']}
    icons={row['icon']:label[int(k)][2] for k,row in base_src['nodes'].items() if int(k) in label}
    words={}
    for path in (DEST/newest).glob('*.bin'):
        if path.stem!='tree':
            words[path.stem]=read_bin(path)
    memory={lang:phrases(base['labels'],table) for lang,table in words.items()}
    texts={}
    def describe(row):
        item=json.dumps([row.get('name',''),row.get('stats',[]),icons.get(row.get('icon'))],ensure_ascii=False)
        return texts.setdefault(item,len(texts))
    nodes=layout(src,describe)
    labels=[json.loads(v) for v in texts]
    files={'tree':dict(
        release=release,version=version,sprite=newest,art=base['art'],nodes=nodes,labels=labels,
        classes={c['name']:{a['name']:a['internalId'] for a in c['ascendancies']} for c in src['classes']},
    )}
    for lang,table in words.items():
        found={'asc':table['asc']}
        names,lines=memory[lang]
        for i,(name,stats,_) in enumerate(labels):
            text=[translate(line,lines) for line in stats]
            if name in names and all(text):
                found[i]=[names[name],text]
        files[lang]=found
    write_bins(version,files)


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--cache',type=Path,help='Use downloaded release and locale files for offline checks')
    cli.add_argument('--archive',nargs='+',default=[],metavar='0_5',help='Add older trees from the newest release')
    args=cli.parse_args()
    cache=args.cache
    if args.archive:
        newest=json.loads((DEST/'index.json').read_text())[0]
        raw=f"https://raw.githubusercontent.com/{REPO}/{newest['release']}/src/TreeData/"
        load=lambda v:json.loads((cache/(v+'.json')).read_text()) if cache else fetch(raw+v+'/tree.json')
        base=load(newest['version'].replace('.','_'))
        for folder in args.archive:
            archive(folder.replace('_','.'),load(folder),base,newest['release'])
        write_index()
        return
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
            req=urllib.request.Request(url,headers={'User-Agent':'rabrunos-poe2-almanac/1.2'})
            with urllib.request.urlopen(req,timeout=45) as response:
                image=response.read()
            if image[8:12]!=b'WEBP' or len(image)<100000:
                raise ValueError('Invalid image')
        except (OSError, ValueError):
            folder=DEST/patch
            previous=read_bin(folder/'tree.bin')
            if previous['art']!=files['tree']['art']:
                raise ValueError('Cannot reuse icons with new coordinates')
            print('Keeping existing icons for unchanged atlas coordinates')
            image=(folder/'skills.webp').read_bytes()
    if len(image)<100000 or image[8:12]!=b'WEBP':
        raise ValueError('Invalid icon atlas')
    write_bins(patch,files)
    (DEST/patch/'skills.webp').write_bytes(image)
    write_index()


if __name__=='__main__':
    main()
