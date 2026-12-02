import assert from 'node:assert/strict';
import {schedule,Rating} from '../dist/unified/fsrs-engine.mjs';
import {schedule as source,Rating as Canonical} from '../unified/fsrs-candidate.mjs';
const now=new Date('2026-05-05T12:00:00.000Z');assert.equal(Rating.Good,Canonical.Good);
const a=schedule(null,Rating.Good,now),b=source(null,Rating.Good,now);assert.deepEqual(a,b,'Bundle and pinned ts-fsrs candidate must match.');
const fail=schedule(a.card,Rating.Again,new Date(a.card.due));assert(fail.card.lapses>a.card.lapses);assert(new Date(fail.card.due)>new Date(a.card.due));for(const rating of [Rating.Again,Rating.Hard,Rating.Good,Rating.Easy])assert(schedule(null,rating,now).card.reps===1);
console.log('FSRS BROWSER OK: bundle matches pinned ts-fsrs 5.4.1.');
