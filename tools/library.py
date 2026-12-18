"""Search, copy, verify and discover assets from any sibling checkout. Standard library only."""
import argparse, hashlib, json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://auraofintelligence.github.io/sprite-and-image-library/'
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def fail(message):
    raise SystemExit(message)
def read(path):
    return json.loads(path.read_text(encoding='utf8'))
def normalise(value):
    return re.sub(r'[-./_@]+',' ',str(value).casefold())
def inventory(repo,known):
    paths=subprocess.check_output(['git','-C',repo,'ls-files','-z']).decode().split('\0')
    for name in paths:
        if not re.search(r'\.(?:png|webp|jpe?g|gif|avif|svg)$',name,re.I):continue
        path=repo/name
        if not path.is_file() or not path.resolve().is_relative_to(repo.resolve()):continue
        sha=digest(path)
        yield dict(repo=repo.name,path=name,sha256=sha,match=known.get(sha))
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='cmd',required=True)
    search=commands.add_parser('search')
    search.add_argument('terms',nargs='*')
    search.add_argument('--kind',choices=['sprite','sheet','art'])
    search.add_argument('--latest',action='store_true',help='Only the most recent library batch')
    search.add_argument('--sort',choices=['name','latest','project','collection','pages','sheet','largest','smallest','bytes'])
    search.add_argument('--json',action='store_true')
    for name in ['show','copy','where']:
        command=commands.add_parser(name)
        command.add_argument('id')
        if name=='copy':command.add_argument('directory',type=Path)
    commands.add_parser('verify')
    scan=commands.add_parser('scan',help='Print tracked images, duplicate hashes and library matches locally')
    scan.add_argument('repos',nargs='+',type=Path)
    args=parser.parse_args()
    assets=read(ROOT/'catalog.json')['assets']
    by_id={a['id']:a for a in assets}
    known={a['sha256']:a['id'] for a in assets}
    if args.cmd=='scan':
        seen={}
        for repo in args.repos:
            for row in inventory(repo,known):
                first=seen.setdefault(row['sha256'],row['repo']+'/'+row['path'])
                if first!=row['repo']+'/'+row['path']:row['duplicateOf']=first
                print(json.dumps(row))
        return
    if args.cmd=='search':
        terms=normalise(' '.join(args.terms)).split()
        results=[]
        latest=max(a['edition'] for a in assets)
        for a in assets:
            if args.latest and a['edition']!=latest:continue
            if args.kind and args.kind!=a['kind']:continue
            fields=[a.get(k) for k in ('title','id','collection','tags','alt','uses','pages','project','sheet','file','source','sha256','screens')]
            if all(t in normalise(fields) for t in terms):results.append(a)
        keys={
            'name':lambda a:a['title'].casefold(),
            'latest':lambda a:-a['edition'],
            'project':lambda a:a['project'].casefold(),
            'collection':lambda a:a['collection'].casefold(),
            'pages':lambda a:-len(a['pages']),
            'sheet':lambda a:(a.get('sheet',a['id']),a.get('cell',0)),
            'largest':lambda a:-a['width']*a['height'],
            'smallest':lambda a:a['width']*a['height'],
            'bytes':lambda a:a['bytes'],
        }
        if args.sort:results.sort(key=keys[args.sort])
        if args.json:print(json.dumps(results,indent=2))
        else:
            for a in results:print(a['id'],a['title'],a['width'],'x',a['height'],len(a['pages']),'pages')
        return
    if args.cmd=='verify':
        if len(known)!=len(assets) or len(by_id)!=len(assets):fail('Duplicate IDs or bytes')
        for a in assets:
            if a['bytes']!=(ROOT/a['file']).stat().st_size or not isinstance(a['edition'],int) or a['edition']<1:fail(a['id'])
            if digest(ROOT/a['file'])!=a['sha256'] or not (ROOT/a['preview']).is_file():fail(a['id'])
            for i,uid in enumerate(a.get('cells',[]),1):
                b=by_id[uid]
                if b['sheet']!=a['id'] or b['cell']!=i:fail(uid)
                x,y,w,h=b['rect']
                if not (0<=x<x+w<=a['width'] and 0<=y<y+h<=a['height'] and (b.get('exported') or (w,h)==(b['width'],b['height']))):fail(uid)
        print('Verified',len(assets),'files, previews and sheet relationships')
        return
    a=by_id.get(args.id)
    if not a:fail('Unknown ID. Include the @version.')
    if args.cmd=='show':print(json.dumps(a,indent=2))
    if args.cmd=='where':print(json.dumps(a['pages'],indent=2))
    if args.cmd=='copy':
        path=ROOT/a['file']
        if digest(path)!=a['sha256']:fail('Source checksum mismatch')
        folder=args.directory
        folder.mkdir(parents=True,exist_ok=True)
        dest=folder/(a['id']+path.suffix)
        receipt=folder/(a['id']+'.asset.json')
        record={k:a[k] for k in ('id','sha256','credit','licence','source','alt','width','height')}
        record.update(file=dest.name,library=BASE+'?asset='+a['id'])
        data=json.dumps(record,indent=2)+'\n'
        if dest.exists() and digest(dest)!=a['sha256']:fail('Refusing to overwrite '+str(dest))
        if receipt.exists() and receipt.read_text(encoding='utf8')!=data:fail('Receipt differs '+str(receipt))
        if not dest.exists():
            with dest.open('xb') as f:f.write(path.read_bytes())
        if digest(dest)!=a['sha256']:fail('Destination checksum mismatch')
        if not receipt.exists():
            with receipt.open('x',encoding='utf8') as f:f.write(data)
        print(dest,receipt)
if __name__=='__main__':main()
