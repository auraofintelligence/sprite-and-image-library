"""Report only failed public destinations and redirects. No changes to records."""
import json,sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request,urlopen
from urllib.parse import urlsplit
from links import ROOT,AGENT
def check(url):
    try:
        with urlopen(Request(url,headers={'User-Agent':AGENT}),timeout=12) as r:
            if urlsplit(r.url).hostname!=urlsplit(url).hostname:return url,'cross-domain redirect'
            if r.headers.get_content_type()!='text/html':return url,'non-HTML'
            r.read(1024)
    except OSError as e:return url,str(e)[:64]
def read(name):return json.loads((ROOT/name).read_text(encoding='utf8'))
if __name__=='__main__':
    urls={p['url'] for file in ['placements.json','usage.json'] for p in read(file)}
    if '--all' in sys.argv:
        urls.update(u for links in read('links.json').values() for u in links)
        urls.update(p['site'] for p in read('network.json')['projects'].values() if p['site'])
    with ThreadPoolExecutor(5) as pool:
        failures=list(filter(None,pool.map(check,sorted(urls))))
    print(json.dumps(dict(checked=len(urls),issues=failures),indent=2))
