"""Extract exact page uses from pinned static sites and optionally compare with live HTML."""
import json,re,io,tarfile,subprocess,sys,html
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request,urlopen
from pathlib import Path
from links import ROOT,AGENT

def scan(doc,pack):
    hits=set()
    for item in pack['items']:
        name=Path(item['sourcePath']).name
        for match in re.finditer(r'(?:<span ([^>]*?)>\s*)?<img\b[^>]*?\bsrc=["\'](?:[^"\']*/)?'+re.escape(name)+r'(?:\?[^"\']*)?["\']',doc,re.I):
            hits.add(item['key'])
            if item['kind']!='sheet':continue
            attrs=match[1] or ''
            theme=re.search(r'data-theme="(\d)"',attrs)
            exp=re.search(r'data-sprite="(.*?)"',attrs)
            xy=re.findall(r'--sprite-[xy]:(-?\d+)%',attrs)
            if theme: index=int(theme[1])
            elif exp:index='conversation projects workshop music-film shared-table stay'.split().index(exp[1])
            elif len(xy)==2:index=(-int(xy[0])-3*int(xy[1]))//100
            else:raise ValueError('Unknown sheet mapping '+name)
            hits.add(item['cells'][index]['key'])
    return sorted(hits)

def check(pair):
    page,p=pair
    try:
        with urlopen(Request(page['url'],headers={'User-Agent':AGENT}),timeout=12) as r:
            if not r.url.startswith(projects[page['project']]['site']):return
            hits=scan(r.read().decode('utf8'),p)
            if hits==page['keys'] and hits:page['evidence']='live HTML'
            elif page['evidence']!='script':print(page['url'],hits,page['keys'])
    except Exception as e:print(page['url'],type(e).__name__)

if __name__=='__main__':
    projects=json.loads((ROOT/'network.json').read_text(encoding='utf8'))['projects']
    pending=[]
    for file in sorted((ROOT/'packs').glob('*.json')):
        p=json.loads(file.read_text(encoding='utf8'))
        # Other packs use CSS, JS, alternative exports or gated pages.
        # Only scan sites reviewed for this static img adapter.
        if p['key'] not in ('straddie','sandworm','geode','tourism','hives'):continue
        base=projects[p['project']]['site']
        archive=subprocess.check_output(['git','-C',ROOT.parent/p['source'],'archive',p['commit'],p['webroot']+'*.html'])
        for entry in (tar:=tarfile.open(fileobj=io.BytesIO(archive),mode='r:')):
            if not entry.isfile():continue
            path=entry.name[len(p['webroot']):]
            if '/' in path:continue
            doc=tar.extractfile(entry).read().decode('utf8')
            keys=scan(doc,p)
            evidence='source HTML'
            if p['key']=='sandworm' and path in ('tunnel-studio.html','smbi-subway.html'):
                keys=sorted(set(keys+['coastal-station','dune-entrance','station-lift']))
                evidence='script'
            if not keys:continue
            title=html.unescape(re.search(r'<title.*?>(.*?)</title>',doc,re.I|re.S)[1]).split(' | ')[0].strip()
            route='' if path=='index.html' else path.removesuffix('.html') if '.github.io/' not in base else path
            pending.append((dict(project=p['project'],pack=file.stem,url=base+route,title=title,source=entry.name,keys=keys,evidence=evidence),p))
    if '--live' in sys.argv:
        with ThreadPoolExecutor(4) as pool:list(pool.map(check,pending))
    pages=[x for x,_ in pending]
    print(len(pages),'pages,',sum(x['evidence']=='live HTML' for x in pages),'live HTML matches')
    (ROOT/'usage.json').write_text(json.dumps(pages,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
