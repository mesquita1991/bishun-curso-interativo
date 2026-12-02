import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd(), dest=path.join(root,'dist','atlas');
await fs.mkdir(dest,{recursive:true});
const radicals=JSON.parse(await fs.readFile('atlas/radicais.json','utf8'));
const beginner=JSON.parse(await fs.readFile('atlas/iniciantes.json','utf8'));
const sources={mmh:'https://raw.githubusercontent.com/skishore/makemeahanzi/bddc96d41bef78427ed0e034e9f7e31d71fd1b92/',hsk:'https://raw.githubusercontent.com/ivankra/hsk30/4ff9e3915ce87baaecd7ebe263085573a4ea3192/hsk30-chars.csv',frequency:'https://raw.githubusercontent.com/thyrlian/namedict/master/data/Modern%20Chinese%20Character%20Frequency%20List'};
const hashes={};
async function read(url,required=true){for(let i=0;i<3;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(45000),headers:{'User-Agent':'BishunAtlas/2.0 (github.com/mesquita1991/bishun-curso-interativo)'}});if(!r.ok)throw Error(r.status);const t=await r.text();hashes[url]=crypto.createHash('sha256').update(t).digest('hex');return t;}catch(e){if(i===2){if(required)throw e;console.warn(url,String(e));return '';}}}}
const [dictionary,graphics,hsk,frequency,copying,lgpl,arphic]=await Promise.all([read(sources.mmh+'dictionary.txt'),read(sources.mmh+'graphics.txt'),read(sources.hsk,false),read(sources.frequency,false),read(sources.mmh+'COPYING'),read(sources.mmh+'LGPL'),read(sources.mmh+'APL/english/ARPHICPL.TXT')]);
const parse=t=>t.trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
const levels={};for(const line of hsk.split(/\r?\n/).slice(1)){const [c,l]=line.split(',');if(c&&l)levels[c]=l;}
const freq={};let corpus=0;for(const l of frequency.split(/\r?\n/)){const a=l.trim().split(/\s+/);if(/^\d+$/.test(a[0])&&a[1]&&/^\d+$/.test(a[2])){freq[a[1]]=[+a[0],+a[2]];corpus+=+a[2];}}
const records=parse(dictionary).map(d=>({c:d.character,p:d.pinyin||[],d:d.definition||'',ids:d.decomposition||'',r:d.radical||'',e:d.etymology||null,h:levels[d.character]||'',f:freq[d.character]||null}));
const wanted=new Set([...radicals.flatMap(r=>[r.c,r.t,...r.v]),...beginner.flatMap(b=>[b[0],...b[3].replaceAll('+',''),...b[5].split('|').map(x=>x.split(':')[0]).join('')])]);
const strokes={};for(const d of parse(graphics)){if(wanted.has(d.character)&&d.strokes?.length===d.medians?.length)strokes[d.character]={s:d.strokes,m:d.medians};}
if(radicals.length!==201||records.length<8000||beginner.some(b=>!strokes[b[0]]))throw Error('Atlas: falha nos critérios mínimos de integridade');
const history={};const jobs=[];for(const r of [...beginner.map(b=>({c:b[0],t:b[0]})),...radicals.filter(r=>!beginner.some(b=>b[0]===r.c))])for(const stage of ['oracle','bronze','seal'])jobs.push({c:r.c,t:r.t,stage,title:'File:'+r.t+'-'+stage+'.svg'});
const missing=[];
for(let i=0;i<jobs.length;i+=40){const batch=jobs.slice(i,i+40);const q=new URLSearchParams({action:'query',format:'json',formatversion:'2',prop:'imageinfo',iiprop:'url|extmetadata',redirects:'1',titles:[...new Set(batch.map(b=>b.title))].join('|')});try{
const raw=await read('https://commons.wikimedia.org/w/api.php?'+q,false);if(!raw)throw Error('Wikimedia indisponível');const obj=JSON.parse(raw).query;const redirects=Object.fromEntries((obj.redirects||[]).map(x=>[x.from,x.to]));const pages=Object.fromEntries((obj.pages||[]).map(x=>[x.title,x]));
for(const b of batch){const page=pages[redirects[b.title]||b.title], info=page?.imageinfo?.[0], license=info?.extmetadata?.LicenseShortName?.value||'';if(!info?.url||!(/^(CC0|Public domain|PDM)/i.test(license))){missing.push(b);continue;} (history[b.c]??=[]).push({stage:b.stage,form:b.t,source:info.descriptionurl,license,url:info.url.split('?')[0]});}
}catch(e){missing.push(...batch);console.warn('Histórico',String(e));}}
const assets=Object.values(history).flat();let throttled=0;
for(const a of assets){if(throttled>=3)break;try{
const res=await fetch(a.url,{headers:{'User-Agent':'BishunAtlas/2.0 (https://github.com/mesquita1991/bishun-curso-interativo; educational project)'},signal:AbortSignal.timeout(10000)});
if(res.status===429){throttled++;console.warn('Wikimedia HTTP 429: preserved metadata; online reference',a.source);await new Promise(r=>setTimeout(r,1000));continue;}
if(!res.ok)continue;const svg=await res.text();
if(!/<svg[\s>]/i.test(svg)||svg.length>400000)continue;
a.img='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');hashes[a.url]=crypto.createHash('sha256').update(svg).digest('hex');
await new Promise(r=>setTimeout(r,200));
}catch(e){console.warn('Imagem remota preservada',a.source,String(e));}}

const coverage={radicals:radicals.length,characters:records.length,strokeRadicals:radicals.filter(r=>strokes[r.c]).length,strokeForms:Object.keys(strokes).length,historyRadicals:radicals.filter(r=>history[r.c]?.some(a=>a.img)).length,historyImages:assets.filter(a=>a.img).length,historyReferenceRadicals:radicals.filter(r=>history[r.c]?.length).length,historyReferences:assets.length,hsk:records.filter(r=>r.h).length,corpus};
const data={radicals,beginner,records,strokes,history,coverage,sources,hashes,license:copying+'\n'+lgpl+'\n'+arphic};
const template=await fs.readFile('atlas/index.html','utf8');const json=JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
await fs.writeFile(path.join(dest,'index.html'),template.replace('/*ATLAS_DATA*/null',()=>json));
await fs.writeFile(path.join(dest,'manifest.json'),JSON.stringify({coverage,sources,hashes,missingHistorical:radicals.filter(r=>!history[r.c]?.length).map(r=>r.c),missingOfflineHistorical:radicals.filter(r=>!history[r.c]?.some(a=>a.img)).map(r=>r.c)},null,2));
await fs.writeFile(path.join(dest,'licenses.txt'),copying+'\n'+lgpl+'\n'+arphic+'\nhttps://github.com/skishore/makemeahanzi\n');
console.log('ATLAS AUDIT',JSON.stringify(coverage));
await fs.writeFile(path.join(dest,'data.json'),JSON.stringify(data));
