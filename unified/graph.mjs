// Canonical graph; source-level claims are not transitive proof of mastery.
export const hanId=c=>'han:'+c, radicalId=i=>'radical:'+String(i).padStart(3,'0');
const hanOnly=s=>[...String(s??'')].filter(c=>/\p{Script=Han}/u.test(c));
const textKey=s=>String(s??'').normalize('NFC').trim().replace(/\s+/g,' ');
const py=s=>textKey(s).toLowerCase();
const sid=s=>'syllable:'+py(s);
const wid=s=>'word:'+textKey(s);
const fid=s=>'sentence:'+textKey(s);
export function buildGraph(D,L){
 const nodes=new Map(),edges=new Map(),assessment={},activities={},reviewMap={};
 const node=(id,type,label,extra={})=>{if(!id||!label)return null;if(!nodes.has(id))nodes.set(id,{id,type,label,...extra});return id};
 const edge=(a,b,rel,source)=>{if(!nodes.has(a)||!nodes.has(b))return;const key=JSON.stringify([a,b,rel,source]);edges.set(key,[a,b,rel,source])};
 const han=c=>node(hanId(c),'character',c),component=c=>node('component:'+c,'component',c);
 const word=w=>node(wid(w),'word',w),sentence=s=>node(fid(s),'sentence',s);
 const syllable=p=>node(sid(p),'syllable',py(p));
 const byChar=new Map(D.chars.map(r=>[r.c,r])),byRad=new Map(D.radicals.map(r=>[r.c,r])),forms=new Map();
 for(const r of D.radicals){const id=node(radicalId(r.id),'radical',r.c,{pt:r.m,pinyin:r.p});for(const f of new Set([r.c,r.t,...r.v].filter(Boolean))){if(!forms.has(f))forms.set(f,[]);forms.get(f).push(id);edge(id,component(f),f===r.c?'principal_form':'related_form','atlas:variant-not-normatively-audited');edge(component(f),han(f),'graphic_identity','unicode:exact')}}
 for(const r of D.chars){const id=han(r.c);for(const f of new Set([...hanOnly(r.ids)].filter(c=>c!==r.c))){edge(component(f),id,'ids_component','mmh:IDS-flat');edge(component(f),han(f),'graphic_identity','unicode:exact')}
 for(const key of ['semantic','phonetic']){const f=r.e?.[key];if(f&&[...f].length===1&&/\p{Script=Han}/u.test(f)){edge(component(f),id,key+'_component','mmh:etymology');edge(component(f),han(f),'graphic_identity','unicode:exact')}}
 if(r.r){const candidates=forms.get(r.r)||[];for(const x of candidates)edge(x,id,candidates.length===1?'source_index':'ambiguous_source_index','mmh:radical')}
 for(const p of new Set([...(r.p||[]),...(r.pt||[]).map(x=>x.pinyin)].filter(x=>x&&/^[\p{Script=Latin}\p{M}ü]+$/u.test(x))))edge(id,syllable(p),'reading','dictionary:recorded-reading')}
 for(const s of L.syllables){const id=syllable(s.pinyin);if(id&&s.representative)edge(han(s.representative),id,'representative_reading','GF0025:syllables')}
 for(const w of L.words){const id=word(w.hanzi);for(const c of new Set(hanOnly(w.hanzi)))edge(han(c),id,'written_in','GF0025:vocabulary');const parts=py(w.pinyin).split(/[\s’']+/).filter(Boolean);for(const p of parts)if(nodes.has(sid(p)))edge(sid(p),id,'explicit_pinyin_token','GF0025:vocabulary')}
 const gram=new Map();for(const g of L.grammar){const id=node('grammar:'+g.stage+':'+g.no,'grammar',g.title||String(g.no),{stage:g.stage,number:g.no});if(!id)continue;const n=String(g.officialNo??g.no);if(!gram.has(n))gram.set(n,[]);gram.get(n).push(id);for(const e of g.examples||[])if(e.zh)edge(id,sentence(e.zh),'illustrated_by','GF0025:grammar-example')}
 for(const s of L.sentences){if(!s.zh)continue;const ids=gram.get(String(s.grammarNo))||[];if(ids.length===1)edge(ids[0],sentence(s.zh),'illustrated_by','GF0025:unique-grammar-number');else sentence(s.zh)}
 // Source-linked phrases plus literal word matches, not automatic tokenization.
 const lexWords=new Set([...nodes.values()].filter(n=>n.type==='word').map(n=>n.label));
 const lengths=[...new Set([...lexWords].map(w=>[...w].length))].sort((a,b)=>a-b);
 function phrase(s,source){const id=sentence(s);if(!id)return null;const a=[...s];for(let i=0;i<a.length;i++)for(const l of lengths){if(i+l>a.length)break;const x=a.slice(i,i+l).join('');if(lexWords.has(x))edge(wid(x),id,'literal_word_match',source)}for(const c of new Set(hanOnly(s)))edge(han(c),id,'written_in',source);return id}
 for(const n of [...nodes.values()])if(n.type==='sentence')phrase(n.label,'sentence:literal');
 const activity=(id,type,label)=>{node(id,type,label);activities[id]??={skills:[],assessments:[],prerequisites:[]};return id};
 const comp=(target,skill,label)=>{const id='competency:'+skill+':'+target;node(id,'competency',label,{skill,target});edge(target,id,'learning_object','pedagogical:scope');return id};
 function attach(a,k){if(!activities[a].skills.includes(k))activities[a].skills.push(k);edge(k,a,'practised_in','pedagogical:scope')}
 function test(a,q,card,targets,skill,strength){const id=node('assessment:'+card,'assessment',q.prompt,{area:q.area,card,strength});edge(a,id,'contains_assessment','curriculum:question');activities[a].assessments.push(id);assessment[card]={id,activity:a,competencies:[],strength};for(const t of targets){const k=comp(t,skill,skill+' · '+nodes.get(t).label);attach(a,k);edge(k,id,'assessed_by','pedagogical:'+strength);assessment[card].competencies.push(k)}const rev=node('revision:'+card,'revision','Revisar · '+q.prompt);edge(id,rev,'scheduled_as','runtime:card-id');reviewMap[card]=rev;}
 for(const b of D.beginner){const a=activity(b.key,'activity',b.title);const t=han(b.c);edge(t,a,'studied_in','intro');for(const x of b.examples||[]){const k=word(x.c);lexWords.add(x.c);edge(k,a,'example_in','intro');for(const c of hanOnly(x.c))edge(han(c),k,'written_in','intro')}
 test(a,{prompt:'Reconhecer significado de '+b.c,area:'semântica'},'han:'+b.c+':meaning',[t],'reconhecimento_semantico','direct');}
 // Meaning and writing have independent competencies; legacy aggregate cards are never treated as dated history.
 for(const c of D.chars){const t=han(c.c);const k=comp(t,'reconhecimento_semantico','Reconhecer · '+c.c);const card='han:'+c.c+':meaning';if(!assessment[card]){assessment[card]={id:null,activity:null,competencies:[k],strength:'direct'};}}
 for(const c of Object.keys(D.strokes)){const t=han(c),k=comp(t,'escrita_geometrica','Escrever · '+c);assessment['han:'+c+':writing']={id:null,activity:null,competencies:[k],strength:'direct'};}
 for(const m of D.modules){const a=activity(m.key,'activity',m.unit);for(const r of m.radicals)edge(radicalId(r.id),a,'studied_in','module:radicals');for(const c of m.characters)edge(han(c.hanzi),a,'studied_in','module:characters');for(const w of m.vocabPreview||[]){const id=word(w[0]);lexWords.add(w[0]);edge(id,a,'studied_in','module:vocab');for(const c of hanOnly(w[0]))edge(han(c),id,'written_in','module:vocab')}
 for(let i=0;i<m.grammar.length;i++){const g=m.grammar[i],id=node('grammar:module:'+m.id+':'+i,'grammar',g[0]);edge(id,a,'studied_in','module:grammar')}
 const dia=node('dialogue:module:'+m.id,'dialogue',m.unit);edge(dia,a,'studied_in','module:dialogue');for(const d of m.dialogue)edge(phrase(d[1],'module:dialogue'),dia,'part_of','module:dialogue');
 for(const q of m.quizzes){let target=null,skill=q.area,strength='item_only';const correct=q.options?.[q.correct],chs=hanOnly(q.prompt);if(q.area==='radical'&&q.type==='mc'&&[...String(correct)].length===1&&byRad.has(correct)&&/radical.*(?:nº|principal)/i.test(q.prompt)){target=radicalId(byRad.get(correct).id);skill='identificar_radical';strength='direct'}else if(q.area==='caractere'&&q.type==='mc'&&typeof correct==='string'&&[...correct].length===1&&byChar.has(correct)&&/(que|qual) caractere (representa|significa|corresponde)/i.test(q.prompt)){target=han(correct);skill='reconhecimento_semantico';strength='direct'}else if(q.area==='pinyin'&&q.type==='input'&&chs.length===1&&byChar.has(chs[0])&&/pinyin/i.test(q.prompt)&&typeof q.accepted?.[0]==='string'&&/^[\p{Script=Latin}\p{M}ü]+$/u.test(q.accepted[0])){target=node('reading:'+chs[0]+':'+py(q.accepted?.[0]),'reading',chs[0]+' · '+q.accepted?.[0]);edge(han(chs[0]),target,'tested_reading','module:question');skill='pinyin_tonal';strength='direct'}else if(q.area==='escuta'&&q.audio){target=phrase(q.audio,'module:audio');skill='compreensao_estimulo';strength='audio_unverified'}else{target=node('item:module:'+m.id+':'+q.id,'learning_item',q.prompt);}
 test(a,q,'question:'+m.id+':'+q.id,[target],skill,strength)}
 if(m.id!=='001'){const pre='module:'+String(+m.id-1).padStart(3,'0');activities[a].prerequisites.push(pre)}}
 for(const d of D.dialogues){const a=activity(d.key,'dialogue',d.title);for(const row of d.dialogue)edge(phrase(row[1],'dialogue:source'),a,'part_of','dialogue:source');for(const q of d.quizzes){const t=node('item:dialogue:'+d.id+':'+q.id,'learning_item',q.prompt);test(a,q,'dialogueq:'+d.id+':'+q.id,[t],q.area,'item_only')}const k=comp(a,'fala_autoavaliada','Fala · '+d.title);attach(a,k)}
 for(const w of D.weeks){const a=activity('week:'+w.week,'activity',w.title);for(const c of w.characters)edge(han(c),a,'studied_in','week:character');for(const x of w.words)edge(word(x),a,'studied_in','week:word');for(const s of w.models)edge(phrase(s,'week:model'),a,'studied_in','week:model');for(const g of w.grammar||[]){const ids=gram.get(String(g))||[];if(ids.length===1)edge(ids[0],a,'studied_in','week:unique-grammar-number')}attach(a,comp(a,'pratica_comunicativa','Missão · '+w.title))}
 for(const [a,x] of Object.entries(activities))for(const p of x.prerequisites)edge(p,a,'recommended_before','curriculum:sequence');
 // Every existing memory-card template has an explicit assessment and revision node.
 for(const [card,x] of Object.entries(assessment)){if(x.id)continue;const k=x.competencies[0];const id=node('assessment:'+card,'assessment',nodes.get(k).label,{card,strength:x.strength});x.id=id;edge(k,id,'assessed_by','pedagogical:direct');const r=node('revision:'+card,'revision','Revisar · '+nodes.get(k).label);edge(id,r,'scheduled_as','runtime:card-id');reviewMap[card]=r}
 const types={},relations={};for(const n of nodes.values())types[n.type]=(types[n.type]||0)+1;for(const e of edges.values())relations[e[2]]=(relations[e[2]]||0)+1;
 return {schema:1,nodes:[...nodes.values()],edges:[...edges.values()],assessment,activities,reviewMap,audit:{nodes:nodes.size,edges:edges.size,types,relations,assessments:Object.keys(assessment).length,activities:Object.keys(activities).length,policy:'Exact identities; related forms not normatively audited; literal matches not tokenization; no transitive mastery.'}};
}
