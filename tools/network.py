"""Refresh the compact public project graph from a reviewed Project Atlas ref."""
import json, subprocess
from pathlib import Path
root = Path(__file__).resolve().parents[1]
atlas = root.parent/'project-atlas'
ref = subprocess.check_output(['git','-C',atlas,'rev-parse','origin/main'],text=True).strip()
data = json.loads(subprocess.check_output(['git','-C',atlas,'show',ref+':data/projects.json']))
# Reviewed against Cloudflare Worker domains and public destination titles on 18 Dec 2026.
domains = {
 'alpha-infinity':'alphainfinityfoundation.com',
 'global-group-marriages':'globalgroupmarriages.com',
 'joyful-responsible-abundance':'joyfulresponsibleabundance.com',
 '500-Queens-VC-2026':'500queens.xyz',
 'gamify-democracy':'gamifydemocracy.com',
 'Sandy-Sports-Club':'sandysportsclub.com',
 'ready-set-co-op-trust-hub':'readysetco-op.com',
 'straddie-noticeboard-cloudflare':'snn.readysetco-op.com',
 'strange-but-true':'strangebuttrue.xyz',
 'sandworm-subterranean-systems':'sandwormsystems.xyz',
 'Amity-Cinema-Circle':'amity-cinema-circle.auraofintelligence.workers.dev',
 'wildlife-rescue-minjerribah':'wildlife-rescue-minjerribah.auraofintelligence.workers.dev',
 'PLFC-members-club':'plfc-clubhouse.auraofintelligence.workers.dev',
 'i-C-infinity':'iseeinfinity.com',
 'meet-me-on-straddie':'meetmeonstraddie.strangebuttrue.xyz',
 'missing-middle-financing':'missing-middle-financing.auraofintelligence.workers.dev'
}
projects = {}
for p in data['projects']:
    name = p['name']
    projects[name] = dict(title=p['title'],site=p['publicPage'],repo=p['repositoryUrl'],
        description=p['description'],topics=[x['title'] for x in p['families']],
        related=[x['name'] for x in p['neighbours']])
for key,title,desc,related in [
    ('meet-me-on-straddie','Meet Me on Straddie','University chapters, gatherings and island experiences on Minjerribah, North Stradbroke Island.',['strange-but-true','Sandy-Sports-Club']),
    ('missing-middle-financing','Missing Middle Financing','Community-owned capability and financing.',['installing-the-missing-middle']),
    ('gamify-democracy','Gamify Democracy','Explore participation in democratic life.',[])]:
    if key not in projects:
        projects[key]=dict(title=title,description=desc,topics=[],related=related,repo=None)
projects.update(json.loads((root/'tools/directory-additions.json').read_text(encoding='utf8')))
for key in ('meet-me-on-straddie','missing-middle-financing'):
    projects[key]['repo']='https://github.com/auraofintelligence/'+key
for key,host in domains.items():
    projects[key]['site']='https://'+host+'/'
# HTTPS failed on both custom domains on the last review. Retain source navigation.
for key in ('joyful-responsible-abundance','global-group-marriages'):
    projects[key]['site']=None
projects['aura-disaster-resilience']['site']='https://auraofintelligence.github.io/aura-disaster-resilience/'
for p in projects.values():
    p['related']=[x for x in p['related'] if x in projects]
out=dict(source='https://github.com/auraofintelligence/project-atlas/blob/'+ref+'/data/projects.json',
         date=data['generatedOn'],projects=projects)
(root/'network.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(len(projects),'projects')
