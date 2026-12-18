'use strict';
const $ = id=>document.getElementById(id);
const esc = s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(url,label)=>/^https:\/\//.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`:'';
const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5.8a5.4 5.4 0 0 0-8 .4 5.4 5.4 0 0 0-8-.4C-.4 10.2 4.6 15 12 21c7.4-6 12.4-10.8 8-15.2Z"/></svg>';
$('glass').innerHTML='<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
const kinds={all:'All assets',sprite:'Sprites',sheet:'Sheets',art:'GenAI artwork'};
const label={sprite:'Sprite',sheet:'Sheet',art:'GenAI artwork'};
const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[-./_@]+/g,' ');
let saved=new Set();
try {saved=new Set(JSON.parse(localStorage.getItem('aura.library.saved')||'[]'))}catch{}
const dialog=$('detail');
let latestEdition,assets,sites,pages,items,projectList,shown,limit,view,filters,focusId;
const featured='queens.skydeck straddie.beach-camp map.community-sports geode.crystal-workstation sandy.club-sessions sandworm.ferry-hall fishing.finnius-full-body-frame-01 sandy-play.balanced-01-adult-mixed-volleyball anglers.angler-01-in-motion straddie.planet-telescope tourism.seaside-concert straddie.island-ferry hives.coastal-beekeeper learning.course-builder notice.radio-mast straddie.amethyst-key carnival.duck-pond geode.golden-orbits sandy.club-navigation straddie.sunset-guitar sandworm.terminal-cafe'.split(' ').map(x=>x+'@1');
let report;
const flagged=new Map();
const mb=n=>(n/1e6).toFixed(1)+' MB';
const bytes=n=>n>=1e6?(n/1e6).toFixed(2)+' MB':Math.round(n/1000)+' KB';
const reasons={lossless:'Lossless WebP',webp:'Quality review',large:'Large file',manual:'Manual check'};
function reviews(a){
 return (flagged.get(a.id)||[]).filter(r=>!filters.review||filters.review==='all'||filters.review===r.reason||filters.review===r.role);
}
const saving=a=>reviews(a).reduce((sum,r)=>sum+r.saving,0);
function auditPanel(){
 const active=report&&filters.review&&['assets','saved'].includes(view);
 $('audit').hidden=!active;
 if(!active)return;
 const rows=shown.flatMap(reviews);
 const savings=rows.reduce((sum,r)=>sum+r.saving,0);
 $('audit').innerHTML=`<div class="usage"><strong>Archive · ${mb(report.total)} of 1 GB</strong>
 <meter value="${report.total}" max="${report.budget}" high="${report.warning}" optimum="0" aria-label="Archive usage"></meter>
 <span>${mb(report.originals)} originals · ${mb(report.previews)} previews · ${mb(report.total-report.originals-report.previews)} other files</span></div>
 <div><strong>${rows.length} files for review · ${mb(savings)} potential saving</strong>
 <p>Estimates cover the current results. Lossless trials preserve every pixel. Quality trials need a visual check. Large files without a qualifying saving count as zero. No files were replaced.</p>
 <a href="storage.json">Review data ↗</a> · <a href="https://github.com/auraofintelligence/sprite-and-image-library#storage-review">How files are flagged ↗</a></div>`;
}
function reviewText(r){
 const role=r.role==='preview'?'Preview':'Original';
 return `${role} · ${reasons[r.reason]} · ${bytes(r.bytes)}${r.saving?' → '+bytes(r.bytes-r.saving)+' (−'+Math.round(100*r.saving/r.bytes)+'%)':''}`;
}
function init([catalog,network,links,storage]){
 sites=network.projects;
 assets=catalog.assets;
 if(storage?.count===assets.length){
   report=storage;
   for(const row of report.review){
     if(!flagged.has(row.id))flagged.set(row.id,[]);
     flagged.get(row.id).push(row);
   }
   $('storage').hidden=false;
   const warn=report.total>=report.warning;
   $('storage').classList.toggle('warn',warn);
   $('storage').textContent=`${warn?'Storage alert · ':''}${mb(report.total)} / 1 GB · WebP review (${flagged.size}) →`;
 }
 latestEdition=assets.reduce((v,a)=>Math.max(v,a.edition),1);
 items=new Map(assets.map(a=>[a.id,a]));
 const index=new Map();
 const key=url=>url.replace(/\.html$/,'').replace(/\/$/,'');
 function register(project,url,title,id){
   const k=key(url);
   if(!index.has(k))index.set(k,{project,url,title,ids:[]});
   const row=index.get(k);
   if(id&&!row.ids.includes(id))row.ids.push(id);
 }
 for(const a of assets){
   for(const p of a.pages) register(p.project,p.url,p.title,a.id);
   a.format=a.file.split('.').pop().toUpperCase();
   a.search=norm([a.id,a.format,a.frame?'animation frame':'',a.animated?'animated':'',a.title,a.collection,a.tags,a.alt,a.uses,a.project,sites[a.project].title,a.file,a.source,a.sha256,a.transparent?'transparent':'',a.kind,label[a.kind],items.get(a.sheet)?.title,a.cells?.map(id=>items.get(id).title),a.screens,a.pages.map(p=>[p.title,p.url])].join(' '));
 }
 for(const [project,rows] of Object.entries(links))for(const [url,title] of Object.entries(rows))register(project,url,title);
 pages=mix([...index.values()],p=>p.project);
 pages.sort((a,b)=>Boolean(b.ids.length)-Boolean(a.ids.length));
 for(const p of pages)p.search=norm([p.title,p.url,p.project,sites[p.project].title,p.ids.map(id=>items.get(id).title)].join(' '));
 projectList=Object.entries(sites).map(([key,s])=>{
   s.key=key;s.pages=pages.filter(p=>p.project===key);s.assets=assets.filter(a=>a.project===key||a.pages.some(p=>p.project===key));
   s.search=norm([key,s.site,s.title,s.description,s.topics,s.pages.map(p=>p.title),s.assets.map(a=>a.title)].join(' '));return s;
 }).sort((a,b)=>b.assets.length-a.assets.length||b.pages.length-a.pages.length);
 const rank=a=>featured.includes(a.id)?featured.indexOf(a.id):a.frame?2000:a.id.startsWith('prototype.')?1000:50;
 assets=mix(assets,a=>a.collection);
 assets.sort((a,b)=>rank(a)-rank(b));
 restore();
}
function restore(){
 const p=new URLSearchParams(location.search);
 view=['sites','pages','saved'].includes(p.get('view'))?p.get('view'):'assets';
 filters={kind:p.get('kind')||'all'};
 for(const key of fields)filters[key]=p.get(key)||'';
 if(!report)filters.review='';
 if(view==='pages'&&filters.sort==='With artwork'){filters.coverage=filters.sort;filters.sort=''}
 if(filters.project&&!Object.hasOwn(sites,filters.project))filters.project=projectList.find(s=>s.title===filters.project)?.key||'';
 panelOpen=fields.some(k=>k!=='sort'&&filters[k]);
 $('q').value=p.get('q')||'';render(false);
 if(p.get('asset')&&items.has(p.get('asset')))showAsset(p.get('asset'),false);
 else if(Object.hasOwn(sites,p.get('site')))showSite(p.get('site'),false);
 else if(dialog.open)dialog.close();
}
function url(extra={},push=false){
 const p=new URLSearchParams();
 for(const [k,v] of Object.entries({view,q:$('q').value.trim(),...filters,...extra}))if(v&&!(k==='kind'&&v==='all')&&!(k==='view'&&v==='assets'))p.set(k,v);
 history[push?'pushState':'replaceState']({},'',location.pathname+(p.size?'?'+p:''));
}
const compare=new Intl.Collator('en-AU',{numeric:true,sensitivity:'base'}).compare;
const byName=(a,b)=>compare(a.title,b.title);
const alpha=['Name A–Z','Name Z–A'];
const fields=['collection','use','sort','project','shape','format','placement','type','size','coverage','topic','edition','review'];
const sorts={
 'WebP savings':(a,b)=>saving(b)-saving(a)||b.bytes-a.bytes,
 'Latest additions':(a,b)=>b.edition-a.edition,
 'Name A–Z':byName,'Name Z–A':(a,b)=>byName(b,a),
 'Collection':(a,b)=>compare(a.collection,b.collection)||byName(a,b),
 'Project':(a,b)=>compare(sites[a.project].title,sites[b.project].title)||byName(a,b),
 'Most pages':(a,b)=>b.pages.length-a.pages.length||byName(a,b),
 'Most assets':(a,b)=>(b.ids||b.assets).length-(a.ids||a.assets).length||byName(a,b),
 'Largest':(a,b)=>b.width*b.height-a.width*a.height,
 'Smallest':(a,b)=>a.width*a.height-b.width*b.height,
 'File size ↑':(a,b)=>a.bytes-b.bytes,
 'File size ↓':(a,b)=>b.bytes-a.bytes,
 'Sheet order':(a,b)=>compare(a.sheet||a.id,b.sheet||b.id)||(a.cell||0)-(b.cell||0)
};
function mix(rows,key){
 const groups=new Map();
 const ranked=rows.map(x=>{
   const k=key(x),i=groups.get(k)||0;
   groups.set(k,i+1);
   return [i,x];
 });
 return ranked.sort((a,b)=>a[0]-b[0]).map(entry=>entry[1]);
}
const unique=rows=>[...new Set(rows)].sort(compare);
function select(name,placeholder,values){
 const options=values.map(v=>{
   const [value,text]=Array.isArray(v)?v:[v,v];
   return `<option value="${esc(value)}" ${filters[name]===value?'selected':''}>${esc(text)}</option>`;
 }).join('');
 return `<select aria-label="${esc(placeholder)}" data-filter="${name}" class="${filters[name]?'applied':''}"><option value="">${placeholder}</option>${options}</select>`;
}
function assetPanel(){
 return select('project','All projects',projectList.filter(s=>s.assets.length).sort(byName).map(s=>[s.key,s.title]))+
 select('edition','All batches',[['latest','Latest batch'],...unique(assets.map(a=>String(a.edition))).reverse().map(n=>[n,'Batch '+n])])+
 (report?select('review','WebP review',[['all','All flagged'],['file','Flagged originals'],['preview','Flagged previews'],...Object.entries(reasons).filter(([k])=>report.review.some(r=>r.reason===k))]):'')+
 select('collection','All collections',unique(assets.map(a=>a.collection)))+
 select('use','All uses',unique(assets.flatMap(a=>a.uses)))+
 select('shape','Any shape',['Landscape','Portrait','Square'])+
 select('type','Any type',['Transparent','Animated','Sheet cells','Animation frames','Standalone sprites','Prototype icons','Exclude prototypes'])+
 select('format','Any format',unique(assets.map(a=>a.format)))+
 select('size','Any width',['Under 256 px','256–511 px','512–1023 px','1024 px or more'])+
 select('placement','Any page use',['With page links','No page links','Live HTML match']);
}
function assetMatches(a){
 const f=filters;
 if(f.edition&&a.edition!==(f.edition==='latest'?latestEdition:Number(f.edition)))return false;
 if(f.review&&!reviews(a).length)return false;
 if(f.project&&a.project!==f.project&&!a.pages.some(p=>p.project===f.project))return false;
 if(f.collection&&a.collection!==f.collection||f.use&&!a.uses.includes(f.use)||f.format&&a.format!==f.format)return false;
 if(f.shape&&f.shape!==(a.width===a.height?'Square':a.width>a.height?'Landscape':'Portrait'))return false;
 if(f.size&&f.size!==(a.width<256?'Under 256 px':a.width<512?'256–511 px':a.width<1024?'512–1023 px':'1024 px or more'))return false;
 if(f.placement==='With page links'&&!a.pages.length||f.placement==='No page links'&&a.pages.length||f.placement==='Live HTML match'&&!a.pages.some(p=>p.evidence==='live HTML'))return false;
 switch(f.type){
   case 'Transparent':return a.transparent;
   case 'Animated':return a.animated||a.fps;
   case 'Sheet cells':return a.sheet;
   case 'Animation frames':return a.frame;
   case 'Standalone sprites':return a.kind==='sprite'&&!a.sheet;
   case 'Prototype icons':return a.id.startsWith('prototype.');
   case 'Exclude prototypes':return !a.id.startsWith('prototype.');
   default:return true;
 }
}
let panelOpen=false;
function render(update=true){
 if(update)url();limit=36;
 const query=norm($('q').value.trim()).split(/\s+/).filter(Boolean);
 const match=x=>query.every(w=>x.search.includes(w));
 const score=a=>query.reduce((n,w)=>n+(norm(a.title).includes(w)?3:norm(a.tags||'').includes(w)?1:0),0);
 const matches=assets.filter(match);
 const results={assets:matches,sites:projectList.filter(match),pages:pages.filter(match),saved:matches.filter(a=>saved.has(a.id))};
 $('saved').innerHTML=heart+' Saved'+(saved.size?' '+saved.size:'');
 document.querySelectorAll('.bar [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 $('summary').textContent=`${assets.length.toLocaleString()} assets across ${new Set(assets.map(a=>a.collection)).size} collections. Explore ${projectList.length} projects and ${pages.length.toLocaleString()} pages.`;
 $('totals').innerHTML=query.length?['assets','sites','pages'].map((v,i)=>`<button class="${v===view?'active':''}" data-view="${v}">${results[v].length} ${['assets','projects','pages'][i]}</button>`).join(''):'';
 const list=view==='sites'||view==='pages';
 $('grid').className=list?'list':'';
 shown=results[view];
 let controls='',panel='',options;
 if(!list){
   const base=shown.filter(assetMatches);
   controls='<div class="tabs">'+Object.entries(kinds).map(([k,t])=>`<button data-kind="${k}" class="${filters.kind===k?'active':''}">${t}<small>${k==='all'?base.length:base.filter(a=>a.kind===k).length}</small></button>`).join('')+'</div>';
   panel=assetPanel();
   shown=base.filter(a=>filters.kind==='all'||filters.kind===a.kind);
   options=['Latest additions',...(report?['WebP savings']:[]),...alpha,'Most pages','Collection','Project','Sheet order','Largest','Smallest','File size ↑','File size ↓'];
 }else{
   controls=`<h2>${view==='sites'?'Project directory':'Page directory'}</h2>`;
   options=[...alpha,'Most assets',view==='sites'?'Most pages':'Project'];
   if(view==='pages'){
     panel=select('project','All projects',projectList.filter(s=>s.pages.length).sort(byName).map(s=>[s.key,s.title]))+
       select('coverage','All pages',['With artwork','Without artwork']);
     shown=shown.filter(p=>(!filters.project||p.project===filters.project)&&(!filters.coverage||Boolean(p.ids.length)===(filters.coverage==='With artwork')));
   }else{
     panel=select('topic','All topics',unique(projectList.flatMap(s=>s.topics)))+
       select('coverage','All projects',['With artwork','With indexed pages','With website','Source only']);
     shown=shown.filter(s=>(!filters.topic||s.topics.includes(filters.topic))&&(!filters.coverage||{
       'With artwork':s.assets.length,'With indexed pages':s.pages.length,'With website':s.site,'Source only':!s.site
     }[filters.coverage]));
   }
 }
 if(options.includes(filters.sort))shown.sort(sorts[filters.sort]);
 else if(query.length){
   const scores=new Map(shown.map(x=>[x,score(x)]));
   shown.sort((a,b)=>scores.get(b)-scores.get(a));
 }
 const active=fields.filter(k=>k!=='sort'&&filters[k]).length;
 controls+=`<button class="toggle" aria-controls="filters" aria-expanded="${panelOpen}" data-toggle>☷ &nbsp;Filters${active?' · '+active:''}</button>`+
 select('sort',query.length?'Relevance':list?'Recommended':'Featured',options)+`<div id="filters" ${panelOpen?'':'hidden'}>${panel}</div>`;
 $('toolbar').innerHTML=controls;
 const reset=query.length||Object.entries(filters).some(([k,v])=>v&&v!=='all');
 $('status').innerHTML=`${shown.length.toLocaleString()} ${view==='sites'?'projects':view==='pages'?'pages':view==='saved'?(shown.length===1?'saved asset':'saved assets'):(shown.length===1?'asset':'assets')} ${reset?'<button data-reset>Clear filters</button>':''}`;
 auditPanel();paint();
}

function saveButton(a){
 const on=saved.has(a.id);
 return `<button class="save ${on?'on':''}" data-save="${a.id}" aria-pressed="${on}" aria-label="Save ${esc(a.title)}">${heart}</button>`;
}
function card(a,i){
 if(view==='sites')return `<article class="listing"><h3><button data-site="${esc(a.key)}">${esc(a.title)}</button></h3><p>${esc(a.description)}</p><div class="sourceName">${a.assets.length} assets · ${a.pages.length} pages</div>${link(a.site||a.repo,a.site?'Visit site':'Source')} <button data-site="${esc(a.key)}">Explore →</button></article>`;
 if(view==='pages')return `<article class="listing"><button class="labels" data-site="${esc(a.project)}">${esc(sites[a.project].title)}</button><h3>${link(a.url,a.title)}</h3><small>${esc(new URL(a.url).pathname)}</small>${a.ids.length?`<p><button data-page="${esc(a.url)}">View artwork (${a.ids.length}) →</button></p>`:''}</article>`;
 return `<article class="card"><button class="open" data-id="${a.id}"><span class="visual ${a.kind} tone${i%5} ${a.id.startsWith('prototype.')?'prototype':''}"><img loading="${i<4?'eager':'lazy'}" fetchpriority="${i<4?'high':'auto'}" alt="" src="${a.preview}"></span><span class="caption"><span class="sourceName">${esc(a.collection)}</span><strong title="${esc(a.title)}">${esc(a.title)}</strong>${(filters.review||filters.sort===`WebP savings`)?reviews(a).map(r=>`<span class="trial">${reviewText(r)}</span>`).join(``):``}<span class="meta"><i class="${a.kind}"></i>${a.frame?'Frame':a.animated?'Animated '+label[a.kind].toLowerCase():label[a.kind]} · ${a.width} × ${a.height}<span>${a.cells?a.cells.length+' cells':a.pages.length?a.pages.length+' pg':''}</span></span></span></button>${saveButton(a)}</article>`;
}
function paint(){
 $('grid').innerHTML=shown.slice(0,limit).map(card).join('')||`<p>${view==='saved'&&!saved.size?'Use the heart on an asset to save it in this browser.':'No matches. Try fewer words or clear the filters.'}</p>`;
 $('more').hidden=shown.length<=limit;
}
function tiles(ids){
 return `<div class="tiles">${ids.map(id=>items.get(id)).map(a=>`<button data-id="${a.id}"><img src="${a.preview}" alt="" loading="lazy">${esc(a.title)}</button>`).join('')}</div>`;
}
function show(html){
 $('content').innerHTML=html;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;dialog.querySelector('button').focus({preventScroll:true});
}
function sheetMap(a){
 if(!a.cells)return '';
 return a.cells.map(id=>{
   const cell=items.get(id),[x,y,w,h]=cell.rect;
   return `<button class="region" data-cell="${id}" title="${esc(cell.title)}" aria-label="Open ${esc(cell.title)}" style="left:${100*x/a.width}%;top:${100*y/a.height}%;width:${100*w/a.width}%;height:${100*h/a.height}%"></button>`;
 }).join('');
}
function exportedUses(a){
 if(!a.cells)return '';
 const linked=new Map();
 for(const id of a.cells){
   const cell=items.get(id);
   for(const p of cell.pages){
     if(a.pages.some(s=>s.url===p.url))continue;
     if(!linked.has(p.url))linked.set(p.url,{title:p.title,names:[]});
     linked.get(p.url).names.push(cell.title);
   }
 }
 if(!linked.size)return '';
 return '<h3>Pages using individual exports</h3>'+[...linked].map(([url,p])=>`<div class="line">${link(url,p.title)}<small>${esc(p.names.join(' · '))}</small></div>`).join('');
}
function showAsset(id,push=true){
 const a=items.get(id);focusId=id;
 if(push)url({asset:id},true);
 const parent=items.get(a.sheet);
 const similar=assets.filter(b=>b.collection===a.collection&&b!==a&&b.kind===a.kind&&!parent).slice(0,6);
 const sprite=parent?`<h3>Sheet and location</h3><button class="labels" data-id="${parent.id}">${esc(parent.title)} →</button> · Cell ${a.cell} of ${parent.cells.length} · Origin ${a.rect[0]}, ${a.rect[1]} px · ${a.rect[2]} × ${a.rect[3]} px on sheet`:'';
 show(`<div class="labels">${esc(a.collection)} / ${label[a.kind]}</div><h2>${esc(a.title)}</h2>
 <div class="row"><div class="big ${a.kind}"><img src="${a.file}" alt="${esc(a.alt)}">${sheetMap(a)}</div><div>
 <code>${id}</code><p>${a.width} × ${a.height} px · ${a.format} · ${bytes(a.bytes)} ${a.animated?'· Animated':''} ${a.transparent?'· Transparent':''}</p>
 ${(flagged.get(id)||[]).map(r=>`<aside class="trial">${reviewText(r)}<br>${r.saving?'Estimated saving '+bytes(r.saving)+'. ':'No qualifying saving. '}${r.reason==='lossless'?'Pixel match verified.':r.reason==='webp'?'Inspect detail before re-encoding.':'Review manually.'}${r.reason==='lossless'&&r.webp&&r.webp<r.lossless?' Quality 85 trial '+bytes(r.webp)+' (lossy).':''}</aside>`).join('')}
 <div class="buttons"><a class="primary" href="${a.file}" download>Download</a><button data-copy="id">Copy ID</button><button data-copy="file">Copy URL</button><button data-copy="record">Copy record</button><button data-copy="link">Share link</button></div>
 <p>${esc(a.uses.join(' · '))}</p><p class="muted">${esc(a.style)}</p>${sprite}
 </div></div>
 ${a.cells?`<h3>Individual sprites · ${a.grid.join(' × ')}${a.fps?' · '+a.fps+' fps':''}</h3>${tiles(a.cells)}`:''}
 <h3>${a.cells?'Where the full sheet is used':'Where it appears'}</h3><button class="labels" data-site="${esc(a.project)}">Explore ${esc(sites[a.project].title)} →</button>
 ${a.pages.length?a.pages.map(p=>`<div class="line">${link(p.url,p.title)} <small>${esc(sites[p.project].title)} · ${esc(p.evidence)}</small></div>`).join(''):'<p class="muted">No public page use confirmed for this asset.</p>'}
 ${exportedUses(a)}
 ${a.screens?.length?`<details><summary>Original prototype screens</summary>${esc(a.screens.join(' · '))}</details>`:''}
 <h3>Reuse and credit</h3><p class="muted">${esc(a.credit)} Check the source terms before reuse.</p>
 <div class="buttons"><button data-copy="credit">Copy credit</button>${link(a.source,'Source file')}${link(a.evidence,'Context')}${link(a.licence,'Licence')}</div>
 ${a.prompt||a.redraw?`<details><summary>${a.prompt?'Source prompt':'Suggested redraw prompt'}</summary>${esc(a.prompt||a.redraw)}</details>`:''}
 <details><summary>File path and SHA-256</summary>${a.file}<br>${a.sha256}</details>
 ${parent?'<h3>On the same sheet</h3>'+tiles(parent.cells):similar.length?'<h3>In this collection</h3>'+tiles(similar.map(x=>x.id)):''}`);
}
function showSite(key,push=true){
 const s=sites[key];if(push)url({site:key},true);
 show(`<h2>${esc(s.title)}</h2><p>${esc(s.description)}</p><div class="buttons">${link(s.site,'Visit site')}${link(s.repo,'GitHub')}</div>
 ${s.assets.length?`<a href="?project=${encodeURIComponent(s.key)}">Browse and sort ${s.assets.length} assets →</a><details ${s.assets.length<25?'open':''}><summary>Library assets (${s.assets.length})</summary>${tiles(s.assets.map(x=>x.id))}</details>`:''}
 ${s.pages.length?'<h3>Pages</h3>'+`<a href="?view=pages&project=${encodeURIComponent(s.key)}">Search all ${s.pages.length} pages →</a>`+s.pages.slice(0,20).map(p=>`<div class="line">${link(p.url,p.title)} ${p.ids.length?`<button class="text" data-page="${esc(p.url)}">${p.ids.length} assets</button>`:''}</div>`).join(''):''}
 ${s.related.length?'<h3>Connected projects</h3><div class="buttons">'+s.related.map(k=>`<button data-site="${esc(k)}">${esc(sites[k].title)}</button>`).join('')+'</div>':''}`);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.view||d.reset!==undefined){panelOpen=false;view=d.view||view;filters={kind:'all'};if(!d.view)$('q').value='';render()}
 if(d.toggle!==undefined){
   panelOpen=!panelOpen;$('filters').hidden=!panelOpen;b.setAttribute('aria-expanded',String(panelOpen));
 }
 if(d.kind){filters.kind=d.kind;render()}
 if(d.id||d.cell)showAsset(d.id||d.cell);
 if(d.site)showSite(d.site);
 if(d.page){
   const p=pages.find(x=>x.url===d.page);
   show(`<h2>${esc(p.title)}</h2>${link(p.url,'Visit page')}<h3>Artwork on this page</h3>${tiles(p.ids)}`);
 }
 if(d.save){
   if(saved.has(d.save))saved.delete(d.save);else saved.add(d.save);
   try{localStorage.setItem('aura.library.saved',JSON.stringify([...saved]))}catch{}
   const old=limit;render();limit=old;paint();document.querySelector(`[data-save="${d.save}"]`)?.focus({preventScroll:true});
 }
 if(d.copy){
   const a=items.get(focusId),value={id:a.id,file:new URL(a.file,location.href).href,credit:a.credit,link:location.href,record:JSON.stringify(a,(key,value)=>key==='search'||key==='format'?undefined:value,2)}[d.copy];
   try{await navigator.clipboard.writeText(value);const t=b.textContent;b.textContent='Copied';setTimeout(()=>b.textContent=t,1300)}catch{prompt('Copy this value',value)}
 }
});
$('guide').onclick=()=>show(`<h2>Using the library</h2><p>Search a place, subject, page title, filename or asset ID. Choose Projects or Pages to move from a picture to the wider network. A heart saves an asset on this device. Use Filters for projects, collections, dimensions and page use. Latest additions puts the newest library batch first. Choose Latest batch in Filters to see only those additions. Choose Sheet order to keep cells in sequence. Page listings include published sitemap entries and public navigation links. Some titles come from their URL. Links can change after indexing.</p><h3>Sheets and sprites</h3><p>Open a sheet to see every named sprite in reading order. The sprite’s record gives its source sheet and pixel position. Download the individual file or copy the record for another project.</p><h3>Source and reuse</h3><p>Generated scenes are illustrations. Check the source licence and carry the credit with each file. A public link alone grants no extra rights. Prototype icons are reference cutouts.</p><p>Page uses come from live HTML comparisons, published source, exported icons or application scripts. The wider directory also includes public navigation links without mapped artwork.</p><div class="buttons"><a href="catalog.json">JSON catalogue</a>${link('https://github.com/auraofintelligence/sprite-and-image-library/blob/main/AGENTS.md','Agent protocol')}</div>`);
$('more').onclick=()=>{limit+=48;paint()};
$('q').oninput=()=>render();
$('toolbar').onchange=e=>{const key=e.target.dataset.filter;filters[key]=e.target.value;render();$('toolbar').querySelector(`[data-filter="${key}"]`)?.focus({preventScroll:true})};
dialog.onclose=()=>{if(!dialog.open)url()};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
window.onpopstate=restore;
document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==$('q')&&!dialog.open){e.preventDefault();$('q').focus()}});
async function data(f){
 const r=await fetch(f+'.json?v=4');
 if(!r.ok)throw Error(f);
 return r.json();
}
Promise.all([data('catalog'),data('network'),data('links'),data('storage').catch(()=>null)]).then(init).catch(e=>{$('status').textContent='Could not load the library. Reload the page or open the JSON catalogue below.';console.error(e)});
