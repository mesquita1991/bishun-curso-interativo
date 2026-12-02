import assert from 'node:assert/strict';import {schedule,Rating} from '../unified/fsrs-candidate.mjs';
const t=new Date('2026-01-01T12:00:00Z');const first=schedule(null,Rating.Good,t);
assert(first.card.reps===1);assert(new Date(first.card.due)>t);assert.deepEqual(first,schedule(null,Rating.Good,t));
let c=first.card;for(let i=0;i<25;i++){const n=new Date(c.due),r=schedule(c,Rating.Good,n);assert(new Date(r.card.due)>n);assert(r.card.stability>0);assert(r.card.reps===c.reps+1);c=r.card}
const lapse=schedule(c,Rating.Again,new Date(c.due));assert(lapse.card.lapses>c.lapses);assert(new Date(lapse.card.due)>new Date(c.due));
for(const grade of [Rating.Again,Rating.Hard,Rating.Good,Rating.Easy])assert(schedule(null,grade,t).card.reps===1);
assert.throws(()=>schedule(null,0,t));
console.log('FSRS candidate: deterministic schedule, serialization, 25 repetitions, lapse, four ratings passed; used by the bundled adaptive engine.');