import assert from 'node:assert/strict';
import {schedule,Rating} from '../dist/unified/fsrs-engine.mjs';
import {schedule as source,Rating as Canonical} from '../unified/fsrs-candidate.mjs';
const now=new Date('2026-05-05T12:00:00.000Z');assert.equal(Rating.Good,Canonical.Good);
const a=schedule(null,Rating.Good,now),b=source(null,Rating.Good,now);assert.deepEqual(a,b,'Bundle and pinned ts-fsrs candidate must match.');
let matured=a.card;for(let i=0;i<25;i++)matured=schedule(matured,Rating.Good,new Date(matured.due)).card;const fail=schedule(matured,Rating.Again,new Date(matured.due));assert(fail.card.lapses>matured.lapses);assert(new Date(fail.card.due)>new Date(matured.due));for(const rating of [Rating.Again,Rating.Hard,Rating.Good,Rating.Easy])assert(schedule(null,rating,now).card.reps===1);
console.log('FSRS BROWSER OK: bundle matches pinned ts-fsrs 5.4.1.');
