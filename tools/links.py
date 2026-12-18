"""Collect public navigation labels from project homepages for review. Never follows user actions."""
import json,re,sys
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit
from urllib.request import Request,urlopen
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

ROOT=Path(__file__).resolve().parents[1]
AGENT='Aura-Library-LinkCheck/1.0 (+https://github.com/auraofintelligence/sprite-and-image-library)'
class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]
        self.href=None
    def handle_starttag(self,tag,attrs):
        if tag=='a':
            self.href=dict(attrs).get('href')
            self.label=''
    def handle_data(self,data):
        if self.href:
            self.label+=data
    def handle_endtag(self,tag):
        if tag=='a' and self.href:
            self.links.append((self.href,' '.join(self.label.split())))
            self.href=None

def collect(pair):
    key,project=pair
    site=project['site']
    links={}
    if not site or not site.startswith(('https://auraofintelligence.github.io/','https://sandwormsystems.xyz/','https://meetmeonstraddie.strangebuttrue.xyz/','https://strangebuttrue.xyz/','https://gamifydemocracy.com/','https://readysetco-op.com/','https://sandysportsclub.com/','https://500queens.xyz/','https://snn.readysetco-op.com/')):
        return key,links
    try:
        with urlopen(Request(site,headers={'User-Agent':AGENT}),timeout=12) as response:
            if not response.url.startswith(site) or response.headers.get_content_type()!='text/html':
                return key,links
            parser=Links()
            parser.feed(response.read(1500000).decode('utf8','replace'))
        for href,title in parser.links:
            url=urljoin(site,href).split('#')[0]
            path=urlsplit(url).path
            if not url.startswith(site) or url in (site,site+'index.html') or '?' in url:continue
            if not re.fullmatch(r'[/a-zA-Z0-9_-]+(?:\.html?)?',path):continue
            if re.search('admin|login|logout|sign-in|account|member-only|private|delete|reset|invite|token|callback|auth/|checkout|signup|unsubscribe|staging',path,re.I):continue
            if not 3<=len(title)<=86 or not re.search('[a-zA-Z]',title):continue
            if re.fullmatch('read more|open|explore|learn more|next|back|here|home|details|visit|view|start',title,re.I):continue
            links.setdefault(url,title)
    except OSError as ex:
        print(key,str(ex)[:45],file=sys.stderr)
    return key,links

if __name__=='__main__':
    projects=json.loads((ROOT/'network.json').read_text(encoding='utf8'))['projects']
    with ThreadPoolExecutor(5) as pool:
        result={k:v for k,v in pool.map(collect,projects.items()) if v}
    print(json.dumps(result,indent=2))
