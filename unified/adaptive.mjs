// Evidence is not propagated across semantic, phonetic, or structural edges.
export function evidence(graph,state,now=Date.now()){
 const result={};for(const [id,meta] of Object.entries(graph.assessment)){const c=state.cards[id];if(!c||!c.tries)continue;for(const k of meta.competencies){const r=result[k]??(result[k]={days:{},legacy:0,attempted:0,due:false,provisional:false});r.attempted++;r.due||=c.due<=now;if(meta.strength!=='direct'){r.provisional=true;continue}if(!c.history?.length){r.legacy++;continue}for(const e of c.history){if(!Number.isFinite(e.at)||e.at>now)continue;const day=Math.floor(e.at/86400000),old=r.days[day];if(!old||e.at>=old.at)r.days[day]={at:e.at,ok:!!e.ok}}}}
 for(const r of Object.values(result)){const days=Object.values(r.days).sort((a,b)=>a.at-b.at);const last=days.at(-1);let streak=0;for(let i=days.length-1;i>=0&&days[i].ok;i--)streak++;r.status=last&&!last.ok?'lacuna':r.due?'revisar':streak>=2?'consolidando':streak===1?'em_aprendizagem':'evidencia_limitada';r.distinctDays=days.length;delete r.days}return result;
}
export function rankActivities(graph,state,order,now=Date.now()){
 const e=evidence(graph,state,now);const scored=[];for(let i=0;i<order.length;i++){const id=order[i],a=graph.activities[id];if(!a||state.completed[id]||a.prerequisites.some(p=>!state.completed[p]))continue;let counts={lacuna:0,revisar:0,novo:0,em_aprendizagem:0,consolidando:0,evidencia_limitada:0};for(const k of a.skills){const status=e[k]?.status||'novo';counts[status]=(counts[status]||0)+1}const total=Math.max(1,a.skills.length),priority=(3*counts.lacuna+2*counts.revisar+counts.novo+.5*counts.em_aprendizagem+.75*counts.evidencia_limitada)/total;scored.push({id,priority,counts,total:a.skills.length,order:i})}
 return scored.sort((a,b)=>b.priority-a.priority||a.order-b.order);
}
export function overlap(graph,id,e){const a=graph.activities[id];if(!a)return [];return a.skills.filter(k=>e[k]?.status==='consolidando');}
