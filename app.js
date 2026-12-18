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
let assets,sites,pages,items,projectList,shown,limit,view,filters,focusId;
const featured='straddie.beach-camp geode.crystal-workstation sandy.club-sessions sandworm.ferry-hall straddie.planet-telescope tourism.seaside-concert straddie.island-ferry hives.coastal-beekeeper learning.course-builder notice.radio-mast straddie.amethyst-key carnival.duck-pond geode.golden-orbits sandy.club-navigation straddie.sunset-guitar sandworm.terminal-cafe'.split(' ').map(x=>x+'@1');
function init([catalog,network,links]){
 sites=network.projects;
 assets=catalog.assets;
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
   a.search=norm([a.id,a.title,a.collection,a.tags,a.alt,a.uses,a.project,sites[a.project].title,a.file,a.source,a.transparent?'transparent':'',a.kind,label[a.kind],items.get(a.sheet)?.title,a.cells?.map(id=>items.get(id).title),a.screens,a.pages.map(p=>[p.title,p.url])].join(' '));
 }
 for(const [project,rows] of Object.entries(links))for(const [url,title] of Object.entries(rows))register(project,url,title);
 pages=[...index.values()];
 for(const p of pages)p.search=norm([p.title,p.url,p.project,sites[p.project].title,p.ids.map(id=>items.get(id).title)].join(' '));
 projectList=Object.entries(sites).map(([key,s])=>{
   s.key=key;s.pages=pages.filter(p=>p.project===key);s.assets=assets.filter(a=>a.project===key||a.pages.some(p=>p.project===key));
   s.search=norm([key,s.site,s.title,s.description,s.topics,s.pages.map(p=>p.title),s.assets.map(a=>a.title)].join(' '));return s;
 }).sort((a,b)=>b.assets.length-a.assets.length||b.pages.length-a.pages.length);
 const rank=a=>featured.includes(a.id)?featured.indexOf(a.id):a.id.startsWith('prototype.')?1000:50;
 assets.sort((a,b)=>rank(a)-rank(b));
 restore();
}
function restore(){
 const p=new URLSearchParams(location.search);
 view=['sites','pages','saved'].includes(p.get('view'))?p.get('view'):'assets';
 filters={kind:p.get('kind')||'all',collection:p.get('collection')||'',use:p.get('use')||'',sort:p.get('sort')||'',project:p.get('project')||''};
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
function select(name,placeholder,values){
 return `<select aria-label="${placeholder}" data-filter="${name}"><option value="">${placeholder}</option>${values.map(v=>`<option value="${esc(v)}" ${filters[name]===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
}
function render(update=true){
 if(update)url();limit=36;
 const query=norm($('q').value.trim()).split(/\s+/).filter(Boolean);
 const match=x=>query.every(w=>x.search.includes(w));
 const score=a=>query.reduce((n,w)=>n+(norm(a.title).includes(w)?3:norm(a.tags).includes(w)?1:0),0);
 const matches=assets.filter(match);
 if(query.length)matches.sort((a,b)=>score(b)-score(a));
 const results={assets:matches,sites:projectList.filter(match),pages:pages.filter(match),saved:assets.filter(a=>saved.has(a.id)&&match(a))};
 $('saved').innerHTML=heart+' Saved'+(saved.size?' '+saved.size:'');
 document.querySelectorAll('.bar [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 $('summary').textContent=`${assets.length} assets across ${new Set(assets.map(a=>a.collection)).size} collections. Explore ${projectList.length} projects and ${pages.length.toLocaleString()} pages.`;
 $('totals').innerHTML=query.length?['assets','sites','pages'].map((v,i)=>`<button class="${v===view?'active':''}" data-view="${v}">${results[v].length} ${['assets','projects','pages'][i]}</button>`).join(''):'';
 const list=view==='sites'||view==='pages';
 $('grid').className=list?'list':'';
 shown=results[view];
 let controls='';
 if(!list){
   const base=shown.filter(a=>(!filters.collection||a.collection===filters.collection)&&(!filters.use||a.uses.includes(filters.use)));
   controls='<div class="tabs">'+Object.entries(kinds).map(([k,t])=>`<button data-kind="${k}" class="${filters.kind===k?'active':''}">${t}<small>${k==='all'?base.length:base.filter(a=>a.kind===k).length}</small></button>`).join('')+'</div>';
   controls+=select('collection','All collections',[...new Set(assets.map(a=>a.collection))].sort())+select('use','All uses',[...new Set(assets.flatMap(a=>a.uses))].sort())+select('sort','Featured',['Name A–Z','Most pages','Largest']);
   shown=base.filter(a=>filters.kind==='all'||filters.kind===a.kind);
   if(filters.sort==='Name A–Z')shown.sort((a,b)=>a.title.localeCompare(b.title));
   if(filters.sort==='Most pages')shown.sort((a,b)=>b.pages.length-a.pages.length);
   if(filters.sort==='Largest')shown.sort((a,b)=>b.width*b.height-a.width*a.height);
 }else{
   controls=`<h2>${view==='sites'?'Project directory':'Page directory'}</h2>`;
   if(view==='pages'){
     controls+=select('project','All projects',projectList.filter(s=>s.pages.length).map(s=>s.title).sort())+select('sort','All pages',['With artwork']);
     shown=shown.filter(p=>(!filters.project||sites[p.project].title===filters.project)&&(!filters.sort||p.ids.length));
   }
 }
 $('toolbar').innerHTML=controls;
 const reset=query.length||Object.entries(filters).some(([k,v])=>v&&v!=='all');
 $('status').innerHTML=`${shown.length.toLocaleString()} ${view==='sites'?'projects':view==='pages'?'pages':view==='saved'?(shown.length===1?'saved asset':'saved assets'):(shown.length===1?'asset':'assets')} ${reset?'<button data-reset>Clear filters</button>':''}`;
 paint();
}
function saveButton(a){
 const on=saved.has(a.id);
 return `<button class="save ${on?'on':''}" data-save="${a.id}" aria-pressed="${on}" aria-label="Save ${esc(a.title)}">${heart}</button>`;
}
function card(a,i){
 if(view==='sites')return `<article class="listing"><h3><button data-site="${esc(a.key)}">${esc(a.title)}</button></h3><p>${esc(a.description)}</p>${link(a.site||a.repo,a.site?'Visit site':'Source')} <button data-site="${esc(a.key)}">Explore ${a.pages.length||''} ${a.pages.length?'pages':'project'} →</button></article>`;
 if(view==='pages')return `<article class="listing"><button class="labels" data-site="${esc(a.project)}">${esc(sites[a.project].title)}</button><h3>${link(a.url,a.title)}</h3><small>${esc(new URL(a.url).pathname)}</small>${a.ids.length?`<p><button data-page="${esc(a.url)}">View artwork (${a.ids.length}) →</button></p>`:''}</article>`;
 return `<article class="card"><button class="open" data-id="${a.id}"><span class="visual ${a.kind} tone${i%5} ${a.id.startsWith('prototype.')?'prototype':''}"><img loading="${i<4?'eager':'lazy'}" fetchpriority="${i<4?'high':'auto'}" alt="" src="${a.preview}"></span><span class="caption"><strong>${esc(a.title)}</strong><span class="meta"><i class="${a.kind}"></i>${label[a.kind]} · ${a.width} × ${a.height}<span>${a.cells?a.cells.length+' cells':a.pages.length?a.pages.length+' pg':''}</span></span></span></button>${saveButton(a)}</article>`;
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
 const sprite=parent?`<h3>Sheet and location</h3><button class="labels" data-id="${parent.id}">${esc(parent.title)} →</button> · Cell ${a.cell} of ${parent.cells.length} · Origin ${a.rect[0]}, ${a.rect[1]} px`:'';
 show(`<div class="labels">${esc(a.collection)} / ${label[a.kind]}</div><h2>${esc(a.title)}</h2>
 <div class="row"><div class="big ${a.kind}"><img src="${a.file}" alt="${esc(a.alt)}">${sheetMap(a)}</div><div>
 <code>${id}</code><p>${a.width} × ${a.height} px · ${a.file.split('.').pop().toUpperCase()} ${a.transparent?'· Transparent':''}</p>
 <div class="buttons"><a class="primary" href="${a.file}" download>Download</a><button data-copy="id">Copy ID</button><button data-copy="file">Copy URL</button><button data-copy="record">Copy record</button><button data-copy="link">Share link</button></div>
 <p>${esc(a.uses.join(' · '))}</p><p class="muted">${esc(a.style)}</p>${sprite}
 </div></div>
 ${a.cells?`<h3>Individual sprites · ${a.grid.join(' × ')}</h3>${tiles(a.cells)}`:''}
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
 ${s.assets.length?`<details ${s.assets.length<25?'open':''}><summary>Library assets (${s.assets.length})</summary>${tiles(s.assets.map(x=>x.id))}</details>`:''}
 ${s.pages.length?'<h3>Pages</h3>'+s.pages.map(p=>`<div class="line">${link(p.url,p.title)} ${p.ids.length?`<button class="text" data-page="${esc(p.url)}">${p.ids.length} assets</button>`:''}</div>`).join(''):''}
 ${s.related.length?'<h3>Connected projects</h3><div class="buttons">'+s.related.map(k=>`<button data-site="${esc(k)}">${esc(sites[k].title)}</button>`).join('')+'</div>':''}`);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.view||d.reset!==undefined){view=d.view||view;filters={kind:'all'};if(!d.view)$('q').value='';render()}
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
   const a=items.get(focusId),value={id:a.id,file:new URL(a.file,location.href).href,credit:a.credit,link:location.href,record:JSON.stringify(a,null,2)}[d.copy];
   try{await navigator.clipboard.writeText(value);const t=b.textContent;b.textContent='Copied';setTimeout(()=>b.textContent=t,1300)}catch{prompt('Copy this value',value)}
 }
});
$('guide').onclick=()=>show(`<h2>Using the library</h2><p>Search a place, subject, page title, filename or asset ID. Choose Projects or Pages to move from a picture to the wider network. A heart saves an asset on this device.</p><h3>Sheets and sprites</h3><p>Open a sheet to see every named sprite in reading order. The sprite’s record gives its source sheet and pixel position. Download the individual file or copy the record for another project.</p><h3>Source and reuse</h3><p>Generated scenes are illustrations. Check the source licence and carry the credit with each file. A public link alone grants no extra rights. Prototype icons are reference cutouts.</p><p>Page uses come from live HTML comparisons, published source, exported icons or application scripts. The wider directory also includes public navigation links without mapped artwork.</p><div class="buttons"><a href="catalog.json">JSON catalogue</a>${link('https://github.com/auraofintelligence/sprite-and-image-library/blob/main/AGENTS.md','Agent protocol')}</div>`);
$('more').onclick=()=>{limit+=48;paint()};
$('q').oninput=()=>render();
$('toolbar').onchange=e=>{filters[e.target.dataset.filter]=e.target.value;render()};
dialog.onclose=()=>{if(!dialog.open)url()};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
window.onpopstate=restore;
document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==$('q')&&!dialog.open){e.preventDefault();$('q').focus()}});
Promise.all(['catalog','network','links'].map(async f=>{const r=await fetch(f+'.json');if(!r.ok)throw Error(f);return r.json()})).then(init).catch(e=>{$('status').textContent='Could not load the library. Reload the page or open the JSON catalogue below.';console.error(e)});
