"""Build a self-contained catalogue from reviewed records. Requires Pillow."""
import hashlib,io,json,re
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
def load(path):return json.loads((ROOT/path).read_text(encoding='utf8'))
def require(ok,msg):
    if not ok:raise ValueError(msg)
def digest(data):return hashlib.sha256(data).hexdigest()
def slug(s):
    require(re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*',s),s)
    return s

def build():
    projects=load('network.json')['projects']
    uses=load('usage.json')+load('placements.json')
    pages=load('links.json')
    for project,links in pages.items():
        require(all(url.startswith(projects[project]['site']) for url in links),project)
    records={}
    exported=[]
    hashes={}
    for file in sorted((ROOT/'packs').glob('*.json')):
        p=load(file)
        version=p['version']
        prefix=slug(p['key'])
        require(type(version)==int and version>0 and file.stem==f'{prefix}-v{version}',file)
        require(p['project'] in projects and p['credit'] and p['style'] and p['uses'],file)
        require(re.fullmatch('[0-9a-f]{40}',p['commit']) and re.fullmatch(r'[\w.-]+',p['source']),file)
        repo='https://github.com/auraofintelligence/'+p['source']+'/blob/'+p['commit']+'/'
        folder=f'assets/{prefix}/v{version}/'
        def ident(key):return f'{prefix}.{slug(key)}@{version}'
        def add(item,image,path,kind,**extra):
            uid=ident(item['key'])
            require(uid not in records and item['title'].strip(),uid)
            sha=digest((ROOT/path).read_bytes())
            require(sha not in hashes,f'Duplicate bytes {uid} and {hashes.get(sha)}')
            hashes[sha]=uid
            preview='previews/'+uid+'.webp'
            thumb=image.copy()
            thumb.thumbnail((600,390) if kind!='sprite' else (260,260))
            thumb.save(ROOT/preview,quality=83,method=4)
            records[uid]=dict(id=uid,title=item['title'],alt=item.get('alt',item['title']),kind=kind,
                collection=p['collection'],edition=p.get('edition',1),project=p['project'],tags=p['tags']+item['tags'],uses=item.get('uses',p['uses']),
                style=p['style'],file=path,preview=preview,width=image.width,height=image.height,
                transparent='A' in image.getbands() and image.getextrema()[-1][0]<255,sha256=sha,
                source=repo+original['sourcePath'],evidence=repo+p['evidence'],credit=p['credit'],licence=repo+p.get('licence','LICENCE.md'),
                pages=[],animated=getattr(image,'is_animated',False),bytes=(ROOT/path).stat().st_size,**extra)
        for original in p['items']:
            ext=Path(original['sourcePath']).suffix
            require(ext in ('.png','.webp','.jpg','.jpeg'),ext)
            path=folder+slug(original['key'])+ext
            data=(ROOT/path).read_bytes()
            require(digest(data)==original['sha256'],f'Changed original {path}')
            im=Image.open(io.BytesIO(data))
            require(im.format=={'.webp':'WEBP','.png':'PNG','.jpg':'JPEG','.jpeg':'JPEG'}[ext],path)
            if original['kind']=='sheet':
                cols,rows=original['grid']
                cells=original['cells']
                require(cols>0 and rows>0 and len(cells)==cols*rows and im.width>=cols and im.height>=rows,path)
                add(original,im,path,'sheet',fps=original.get('fps'),grid=[cols,rows],cells=[ident(c['key']) for c in cells])
                w,h=im.width//cols,im.height//rows
                for i,cell in enumerate(cells):
                    x,y=round(i%cols*im.width/cols),round((i//cols)*im.height/rows)
                    w,h=round((i%cols+1)*im.width/cols)-x,round((i//cols+1)*im.height/rows)-y
                    x,y,w,h=cell.get('rect',[x,y,w,h])
                    require(0<=x<x+w<=im.width and 0<=y<y+h<=im.height,path)
                    if original.get('exports'):
                        exported.append((ident(cell['key']),ident(original['key']),[x,y,w,h],i+1))
                        continue
                    tile=im.crop((x,y,x+w,y+h))
                    target=folder+slug(cell['key'])+'.png'
                    require(all(target!=folder+a['key']+Path(a['sourcePath']).suffix for a in p['items']),target)
                    tile.save(ROOT/target,compress_level=6)
                    add(cell,tile,target,'sprite',sheet=ident(original['key']),rect=[x,y,w,h],cell=i+1,frame=bool(original.get('fps')))
            else:
                require(original['kind'] in ('sprite','art'),path)
                add(original,im,path,original['kind'],prompt=original.get('prompt'),redraw=original.get('redraw'),screens=original.get('screens',[]))
    for uid,sheet,rect,cell in exported:
        require(records[uid]['kind']=='sprite' and 'sheet' not in records[uid],uid)
        records[uid].update(sheet=sheet,rect=rect,cell=cell,exported=True)
    for page in uses:
        site=projects[page['project']]['site']
        require(site and site.startswith('https://') and page['url'].startswith(site),page)
        prefix,version=page['pack'].rsplit('-v',1)
        for key in page['keys']:
            rec=records[f'{prefix}.{key}@{version}']
            rec['pages'].append({k:page[k] for k in ('title','url','project','evidence')})
    (ROOT/'catalog.json').write_text(json.dumps(dict(schema=1,assets=list(records.values())),ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(len(records),'assets,',len(uses),'page records')
if __name__=='__main__':
    from storage import audit
    build()
    audit(5)
