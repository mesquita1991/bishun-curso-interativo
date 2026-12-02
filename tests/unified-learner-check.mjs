import assert from 'node:assert/strict';
import {learnerModel,learnerSummary,learnerItinerary,observeExposure} from '../unified/learner.mjs';
import {reviewQueue,markGroupReview} from '../unified/adaptive.mjs';
import {fresh,record,safeState,mergeLearnerState} from '../unified/model.mjs';
const TDAY=86400000,now=100*TDAY,k='competency:identificar_radical:radical:077',w='competency:escrita_geometrica:han:水',g='competency:compreensao_estimulo:sentence:水';
const a='question:001:a',b='question:002:b',c='han:水:writing',d='question:001:d';
const graph={nodes:[{id:k,type:'competency',skill:'identificar_radical',label:'Água'},{id:w,type:'competency',skill:'escrita_geometrica',label:'Escrever'},{id:g,type:'competency',skill:'compreensao_estimulo',label:'Escuta'}],assessment:{[a]:{competencies:[k],strength:'direct'},[b]:{competencies:[k],strength:'direct'},[c]:{competencies:[w],strength:'direct'},[d]:{competencies:[g],strength:'audio_unverified'}},activities:{one:{skills:[k],prerequisites:[]},two:{skills:[w],prerequisites:[]},three:{skills:[g],prerequisites:['one']}}};
const s=fresh();observeExposure(s,'han:水',now);observeExposure(s,'han:水',now+5);assert.equal(s.exposure['han:水'].days,1);assert.equal(Object.keys(learnerModel(graph,s,now)).length,0);
record(s,a,true,now,'practice');assert.equal(learnerModel(graph,s,now)[k].distinctDays,0);
record(s,a,false,now+TDAY,'retrieval');record(s,a,true,now+TDAY+500,'retrieval');let r=learnerModel(graph,s,now+TDAY+1000)[k];assert.equal(r.distinctDays,1);assert.equal(r.successDays,0);assert.equal(r.level,'lacuna');assert.equal(r.difficulty,2/3);
record(s,a,true,now+2*TDAY,'retrieval');record(s,b,true,now+10*TDAY,'retrieval');r=learnerModel(graph,s,now+10*TDAY)[k];assert.equal(r.retention.buckets.d7.ok,1);assert.equal(r.transfer.ok,1);assert.equal(r.successDays,2);assert.equal(r.distinctDays,3);
record(s,c,true,now+10*TDAY,'guided_writing');record(s,d,true,now+10*TDAY,'retrieval');let M=learnerModel(graph,s,now+10*TDAY);assert.equal(M[w].distinctDays,0);assert.equal(M[g].distinctDays,0);assert.equal(M[g].provisional,1);assert.equal(learnerSummary(graph,s,M).observed,1);
record(s,c,true,now+11*TDAY,'unguided_geometry');assert.equal(learnerModel(graph,s,now+11*TDAY)[w].distinctDays,1);
const old=fresh();old.cards[a]={tries:99,correct:99,due:now+TDAY,history:[{at:now,ok:true}]};assert.equal(learnerModel(graph,old,now)[k].distinctDays,0);
const restored=safeState(s);assert.equal(restored.cards[a].observations.length,3);assert.equal(restored.exposure['han:水'].days,1);mergeLearnerState(restored,old);assert.equal(restored.cards[a].observations.length,3);
assert(!learnerItinerary(graph,s,['one','two','three'],now+11*TDAY).some(x=>x.id==='three'));s.completed.one={at:now};assert(learnerItinerary(graph,s,['one','two','three'],now+11*TDAY).some(x=>x.id==='three'));const pre=fresh();record(pre,a,true,now,'retrieval');record(pre,b,true,now+TDAY,'practice');record(pre,b,true,now+2*TDAY,'retrieval');assert.equal(learnerModel(graph,pre,now+2*TDAY)[k].transfer.n,0);console.log('LEARNER MODEL OK');

 // Regression: one radical review covers equivalent sibling questions until expiry.
 const grouped=fresh(),first=now+20*TDAY,third=first+4*TDAY;
 record(grouped,a,true,first,'retrieval');
 record(grouped,b,true,first+TDAY,'retrieval');
 assert.equal(learnerModel(graph,grouped,third)[k].overdue,true);
 record(grouped,a,true,third,'retrieval');
 markGroupReview(graph,grouped,a,third);
 const siblingDue=grouped.cards[b].due,until=grouped.cards[a].groupUntil;
 assert(siblingDue<=third);
 assert.equal(reviewQueue(graph,grouped,third).length,0);
 const consolidated=learnerModel(graph,grouped,third)[k];
 assert.equal(consolidated.distinctDays,3);
 assert.equal(consolidated.overdue,false);
 assert.equal(consolidated.level,'consolidacao');
 assert.equal(learnerItinerary(graph,grouped,['one'],third)[0].counts.consolidated,1);
 assert.equal(grouped.cards[b].due,siblingDue);
 assert.equal(grouped.cards[b].tries,1);
 assert.equal(learnerModel(graph,safeState(grouped),third)[k].level,'consolidacao');
 assert.equal(reviewQueue(graph,grouped,until-1).length,0);
 assert.equal(learnerModel(graph,grouped,until-1)[k].overdue,false);
 assert.equal(reviewQueue(graph,grouped,until).length,1);
 assert.equal(learnerModel(graph,grouped,until)[k].level,'revisao');
 // A new error after the grouped review must not be hidden by the old cooldown.
 const failed=safeState(grouped);record(failed,b,false,third+1000,'retrieval');
 assert(reviewQueue(graph,failed,third+601000).some(([id])=>id===b));
 assert.equal(learnerModel(graph,failed,third+601000)[k].overdue,true);
 // Non-grouped writing and generated diagnostic schedules remain independent.
 const separate=safeState(grouped);record(separate,c,true,first,'unguided_geometry');
 assert.equal(learnerModel(graph,separate,third)[w].overdue,true);
 const ai='ad:v1:group-regression';
 separate.adaptive.events.push({item:ai,competency:k,skill:'identificar_radical',ok:true,at:third,b:0,context:'isolate'});
 separate.adaptive.srs[ai]={due:third,card:{due:new Date(third).toISOString(),stability:1,difficulty:5},at:third};
 assert.equal(learnerModel(graph,separate,third)[k].overdue,true);
 // An unattempted equivalent representative still contributes a pending group review.
 const pending=safeState(grouped);delete pending.cards[a].groupUntil;delete pending.cards[a].groupReviewedAt;
 pending.cards[b]={due:third-1,tries:0,correct:0,box:0};
 assert.equal(learnerModel(graph,pending,third)[k].overdue,true);
 console.log('GROUPED REVIEW LEARNER REGRESSION OK');
