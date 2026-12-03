import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {build as bundle} from 'esbuild';
import {buildGraph} from '../unified/graph.mjs';
const root=process.cwd(),out=path.join(root,'dist','unified');
await fs.mkdir(out,{recursive:true});
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const [a,m,w,meta]=await Promise.all([read('dist/atlas/data.json'),read('curso101/conteudo/modulos-001-101.json'),read('programa-12-semanas.json'),read('data/meta.json')]);
const stages=await Promise.all(Array.from({length:9},(_,i)=>read('data/stage-'+(i+1)+'.json')));
const chars=new Map(a.records.map(r=>[r.c,{...r,pt:[],sources:['Make Me a Hanzi']}]));
const words=[],grammar=[],sentences=[],syllables=[],units=[];
for(const s of stages){
 for(const c of s.characters){let r=chars.get(c.char)||{c:c.char,p:[],d:'',ids:'',r:'',e:null,h:'',f:null,pt:[],sources:[]};r.pt.push({meaning:c.meaning,pinyin:c.pinyin,traditional:c.traditional,officialLevel:c.officialLevel,stage:c.stage,id:c.id});r.sources=[...new Set([...r.sources,'GF0025-2021 / inventário Bishun'])];chars.set(c.char,r)}
 words.push(...s.vocabulary);grammar.push(...s.grammar);sentences.push(...s.sentences);syllables.push(...s.syllables);units.push(...s.units);
}
for(const r of a.radicals){if(!chars.has(r.c))chars.set(r.c,{c:r.c,p:[r.p],pt:[],sources:['Atlas GF 0011-2009']});chars.get(r.c).radicalId=r.id;}
const radicals=a.radicals.map(r=>({...r,charId:'han:'+r.c.codePointAt(0).toString(16).toUpperCase()}));
const modules=m.modules.map(x=>({...x,key:'module:'+x.id,radicalIds:x.radicals.map(r=>r.id)}));
const beginner=a.beginner.map((b,i)=>({key:'intro:'+b[0],id:i+1,c:b[0],p:b[1],title:b[2],variants:b[3],mnemonic:b[4],examples:b[5].split('|').map(z=>{const [c,pt]=z.split(':');return {c,pt:pt?.trim()||''}}),note:b[6]}));
const historical=await read('unified/oracle-glyphs.json');
for(const [c,items] of Object.entries(historical.glyphs)){a.history[c]??=[];for(const g of items){const {svg,...meta}=g;a.history[c].push({...meta,img:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')})}}
a.coverage.jgwRadicals=historical.radicals;a.coverage.jgwImages=historical.images;a.coverage.historyRadicals=a.radicals.filter(r=>a.history[r.c]?.some(x=>x.img)).length;
const dialogues=await read('unified/dialogues.json'), competencies=await read('unified/competencies.json');
const core={schema:1,dialogues,competencies,historicalSource:historical.attribution,radicals,beginner,chars:[...chars.values()],modules,weeks:w.weeks,closing:w.closing,strokes:a.strokes,history:a.history,coverage:a.coverage,meta,sourceLinks:a.sources};
const lex={words,grammar,sentences,syllables,units};
const graph=buildGraph(core,lex);
const audit={graph:graph.audit,radicals:radicals.length,characters:chars.size,sourceAtlasCharacters:a.records.length,jgwRadicals:historical.radicals,jgwImages:historical.images,modules:modules.length,intro:beginner.length,dialogues:dialogues.length,weeks:w.weeks.length,words:words.length,grammar:grammar.length,sentences:sentences.length,syllables:syllables.length,units:units.length,strokeRadicals:a.coverage.strokeRadicals,historyRadicals:a.coverage.historyRadicals,historyReferenceRadicals:a.coverage.historyReferenceRadicals,sourceCounts:stages.map(s=>({stage:s.stage,characters:s.characters.length,words:s.vocabulary.length,grammar:s.grammar.length})),licensing:'Original sources and notices remain in dist/atlas/licenses.txt and source repository'};
if(dialogues.length!==6||radicals.length!==201||modules.length!==101||beginner.length!==9||w.weeks.length!==12||a.records.length<9000)throw Error('Inventory gate failed');
const byId=new Map(radicals.map(r=>[r.id,r.c]));for(const m of modules)for(const r of m.radicals)if(byId.get(r.id)!==r.hanzi)throw Error('Radical mismatch '+m.id+'/'+r.id);
for(const [name,obj] of [['core.json',core],['lex.json',lex],['audit.json',audit],['graph.json',graph]])await fs.writeFile(path.join(out,name),JSON.stringify(obj));
for(const f of ['index.html','app.mjs','model.mjs','adaptive.mjs','learner.mjs','assessment-engine.mjs','adaptive-items.mjs','adaptive-ui.mjs','theme.css','sw.js','manifest.webmanifest'])await fs.copyFile('unified/'+f,path.join(out,f));
await bundle({entryPoints:['unified/fsrs-browser-entry.mjs'],outfile:path.join(out,'fsrs-engine.mjs'),bundle:true,platform:'browser',format:'esm',target:'es2022',minify:true,legalComments:'eof'});
const rev=crypto.createHash('sha256').update(await fs.readFile(path.join(out,'core.json'))).update(await fs.readFile(path.join(out,'app.mjs'))).update(await fs.readFile(path.join(out,'model.mjs'))).update(await fs.readFile(path.join(out,'theme.css'))).update(await fs.readFile(path.join(out,'index.html'))).update(await fs.readFile(path.join(out,'lex.json'))).update(await fs.readFile(path.join(out,'graph.json'))).update(await fs.readFile(path.join(out,'adaptive.mjs'))).update(await fs.readFile(path.join(out,'learner.mjs'))).update(await fs.readFile(path.join(out,'assessment-engine.mjs'))).update(await fs.readFile(path.join(out,'adaptive-items.mjs'))).update(await fs.readFile(path.join(out,'adaptive-ui.mjs'))).update(await fs.readFile(path.join(out,'fsrs-engine.mjs'))).digest('hex').slice(0,16);
await fs.writeFile(path.join(out,'sw.js'),(await fs.readFile(path.join(out,'sw.js'),'utf8')).replace('__REVISION__',rev));
console.log('UNIFIED AUDIT',JSON.stringify(audit));