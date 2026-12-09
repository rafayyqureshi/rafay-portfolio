const $=id=>document.getElementById(id);
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function link(text,url){const a=node('a',text);a.href=url;return a;}
const tokens=s=>s.toLowerCase().match(/[a-z0-9]+/g)||[];
function retrieve(rows,model,query){
 const counts=new Map();
 for(const t of tokens(query))if(Object.hasOwn(model.vocab,t))counts.set(t,(counts.get(t)||0)+1);
 if(!counts.size)return [];
 const queryVector=Array(model.docs[0].length).fill(0);
 for(const [t,n] of counts){
   const i=model.vocab[t],weight=(1+Math.log(n))*model.idf[i];
   model.projection[i].forEach((v,j)=>queryVector[j]+=weight*v);
 }
 const norm=Math.hypot(...queryVector)||1;
 return rows.map(r=>{
   const similarity=model.docs[r.index].reduce((s,v,j)=>s+v*queryVector[j],0)/norm;
   const exact=r.symbol.toLowerCase().includes(query.trim().toLowerCase());
   return {r,score:similarity+Number(exact)};
 }).filter(hit=>hit.score>=.23).sort((a,b)=>b.score-a.score).map(hit=>hit.r);
}
function drawReport(r){
 const panel=$('report');panel.replaceChildren();
 if(!r){panel.append(node('h2','No matching evidence'),node('p','Try a symbol or parameter in this release pair, or clear your search to browse the tracked callers.'));return;}
 const label=node('p',r.flag?'Compatibility warning':r.behavior?'Behavior change · manual review':'Call shape supported');label.className='eyebrow';
 panel.append(label,node('h2',r.symbol),node('p',r.reason||'The target release accepts the tracked call shape.'));
 const diff=node('div','');diff.className='diff';
 for(const [title,value] of [['Tracked caller',r.caller],[r.old,r.before.signature],[r.new,r.after?.signature||'Definition absent from the tracked source path']])diff.append(node('small',title),node('pre',value));
 panel.append(diff);
 if(r.behavior)panel.append(node('h3','What the signature check missed'),node('p',r.behavior));
 if(r.guidance){panel.append(node('h3','Migration note'),node('p',r.guidance));const code=node('pre',r.replacement);code.className='migration';panel.append(code);}
 else if(r.flag)panel.append(node('p','Review callers of this API. A replacement has not been verified for this case.'));
 const refs=node('div','');refs.className='refs';refs.append(link('Original definition',r.before.url));
 if(r.after)refs.append(link('Target definition',r.after.url));
 refs.append(link('Full release diff','https://github.com/pallets/'+r.pkg+'/compare/'+r.old+'...'+r.new));
 if(r.note)refs.append(link('Release-note mention',r.note));
 if(r.test)refs.append(link('Upstream test',r.test));panel.append(refs);
}
async function start(){
 const response=await fetch('review.json');if(!response.ok)throw Error('Missing index');
 const {records,model}=await response.json();records.forEach((r,i)=>r.index=i);
 function render(pick){
   const group=records.filter(r=>r.pkg===$('package').value),query=$('q').value.trim();
   const matches=query?retrieve(group,model,query):group,selected=matches.includes(pick)?pick:matches[0];
   $('count').textContent=matches.length+' of '+group.length+' callers';$('cases').replaceChildren();
   for(const r of matches){const b=node('button',r.symbol);b.setAttribute('aria-pressed',r===selected);b.onclick=()=>render(r);$('cases').append(b);}drawReport(selected);
 }
 function benchmark(){
   const group=records.filter(r=>$('split').value==='all'||($('split').value==='dev'?r.pkg!=='werkzeug':r.pkg==='werkzeug'));
   const table=node('table',''),header=table.createTHead().insertRow();
   for(const h of ['Detector','Breaks caught','False alerts','Missed'])header.append(node('th',h));
   const body=table.createTBody(),positives=group.filter(r=>r.expected).length;
   for(const [key,name] of [['flag','Source signatures'],['baseline','Release-note keywords']]){
     const tp=group.filter(r=>r.expected&&r[key]).length,fp=group.filter(r=>!r.expected&&r[key]).length,row=body.insertRow();
     for(const v of [name,tp+' / '+positives,fp,positives-tp])row.insertCell().textContent=v;
   }
   $('scores').replaceChildren(table);$('misses').replaceChildren(node('strong','Inspect a missed caller '));
   for(const r of group.filter(r=>r.expected&&!r.flag)){const btn=node('button',r.symbol);btn.onclick=()=>{$('package').value=r.pkg;$('q').value='';render(r);$('review').scrollIntoView();};$('misses').append(btn);}
 }
 $('search').onsubmit=e=>{e.preventDefault();render();};$('q').oninput=()=>{if(!$('q').value)render();};
 $('package').onchange=()=>{$('q').value='';render();};$('split').onchange=benchmark;
 render();benchmark();
}
start().catch(()=>{$('count').textContent='Release evidence could not load. Refresh to retry.';});
