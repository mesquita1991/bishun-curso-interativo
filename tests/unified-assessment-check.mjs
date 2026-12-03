import assert from 'node:assert/strict';
import {emptyAdaptive,sanitizeAdaptive,appendAdaptive,bkt,irt,informationGain,chooseItem} from '../unified/assessment-engine.mjs';
import {generatedItems} from '../unified/adaptive-items.mjs';
import {fresh,safeState,mergeLearnerState} from '../unified/model.mjs';
import {learnerModel} from '../unified/learner.mjs';
const B=[{c:'好',title:'Bom'},{c:'人',title:'Pessoa'},{c:'水',title:'Água'},{c:'木',title:'Madeira'},{c:'日',title:'Sol'},{c:'女',title:'Mulher'}];
const D={beginner:B,modules:[],dialogues:[{id:'01',dialogue:[['A','你好！','nǐ hǎo','Olá']]}]};
const G={nodes:B.map(b=>({id:'competency:reconhecimento_semantico:han:'+b.c,type:'competency',skill:'reconhecimento_semantico',label:b.title,target:'han:'+b.c})),edges:[['han:好','sentence:你好！','written_in','dialogue:source']],assessment:{},activities:{}};
const pool=generatedItems(D,G);assert(pool.length>6);assert(pool.some(q=>q.context==='context'));assert.equal(new Set(pool.map(q=>q.id)).size,pool.length);
for(const q of pool){assert.equal(q.options.length,4);assert.equal(q.options[q.correct],q.target);assert.equal(new Set(q.options).size,4);assert(G.nodes.some(n=>n.id===q.competency));if(q.context==='context'){assert(q.contextText.includes(q.target));assert(G.edges.some(e=>e[0]==='han:'+q.target&&e[1]==='sentence:'+q.contextText))}}
const state=fresh(),now=86400000*100;const first=chooseItem(pool,state,now);assert(first?.novel);assert(first.info>0);const prior=bkt([],first.item.competency).p;appendAdaptive(state,first.item,false,now);assert(bkt(state.adaptive.events,first.item.competency).p<prior);
appendAdaptive(state,first.item,true,now+86400000);assert(bkt(state.adaptive.events,first.item.competency).p>bkt(state.adaptive.events.slice(0,1),first.item.competency).p);
const p0=irt([],first.item.skill),p1=irt([{...state.adaptive.events[1],ok:true}],first.item.skill),p2=irt([{...state.adaptive.events[1],ok:false}],first.item.skill);assert(p1.mean>p0.mean);assert(p2.mean<p0.mean);assert(p0.ci90[0]<p0.ci90[1]);assert(informationGain(p0,0)>informationGain(p0,2.95));
state.adaptive.seen=pool.map(q=>q.id);assert.equal(chooseItem(pool,state,now),null);
assert.equal(sanitizeAdaptive({schema:1,events:[{item:'bad',competency:'foo',skill:'x',ok:true,b:0,at:now,context:'isolate'}]}).events.length,0);
const restored=safeState(state);assert.equal(restored.adaptive.events.length,2);assert.equal(restored.adaptive.seen.length,pool.length);const incoming=fresh();incoming.adaptive.events=[{...state.adaptive.events[0]}];mergeLearnerState(restored,incoming);assert.equal(restored.adaptive.events.length,2);
const learner=learnerModel(G,state,now+86400000);assert(learner[first.item.competency].distinctDays>=1);
console.log('ADAPTIVE ENGINE OK: BKT, IRT, interval, EIG, graph generation, context, persistence and FSRS gating.');
