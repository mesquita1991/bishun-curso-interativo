// Pinned official FSRS-6 engine, bundled for browser; kept as an independent testable adapter.
import {fsrs,createEmptyCard,Rating,generatorParameters} from 'ts-fsrs';
const engine=fsrs(generatorParameters({request_retention:.9,enable_fuzz:false}));
export function schedule(previous,rating,now=new Date()){
 if(![Rating.Again,Rating.Hard,Rating.Good,Rating.Easy].includes(rating))throw Error('Invalid rating');
 const card=previous?{...previous,due:new Date(previous.due),last_review:previous.last_review?new Date(previous.last_review):undefined}:createEmptyCard(now);
 const result=engine.next(card,now,rating);
 if(!Number.isFinite(result.card.due.getTime())||result.card.due<now||!Number.isFinite(result.card.stability)||!Number.isFinite(result.card.difficulty))throw Error('Invalid scheduler output');
 return {card:JSON.parse(JSON.stringify(result.card)),log:JSON.parse(JSON.stringify(result.log))};
}
export {Rating};
