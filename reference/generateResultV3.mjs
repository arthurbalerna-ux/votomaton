// Votomaton V3 - calcul du résultat à partir des RÉPONSES (jamais du visage).
// Réponses: tableau de 10 entrées: {o: 0..3} | null (passée); priorities: tableau de 10 booléens (x2).
// matrix: data/quiz-matrix.json ; calib: data/calibration.json (offsets d'équité, calculés par simulate-balance-v3.mjs)
export const BETA = 12;        // contraste du softmax
export const SHRINK_K = 1.5;  // lissage vers 0,5 si peu de questions communes (règle Présid: seulement les thèmes en commun)
export const FUN_TOUCH = 0.015; // amplitude max du "petit côté fun" venant du hash de la photo (bruit pur, pas le visage)

export function fnv1a(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h>>>0;}
export function sfc32(a,b,c,d){return function(){a>>>=0;b>>>=0;c>>>=0;d>>>=0;let t=(a+b)|0;a=b^(b>>>9);b=(c+(c<<3))|0;c=(c<<21)|(c>>>11);d=(d+1)|0;t=(t+d)|0;c=(c+t)|0;return (t>>>0)/4294967296;};}
export function rngFrom(seedStr){const s=fnv1a(seedStr);return sfc32(s,fnv1a(seedStr+"b"),fnv1a(seedStr+"c"),fnv1a(seedStr+"d"));}

export function affinities(matrix, answers, priorities, calib){
  const out=[];
  for(const [id,cand] of Object.entries(matrix.candidates)){
    if(cand.tier!=="classified") continue;
    let num=0, den=0, common=0; const details=[];
    cand.cells.forEach((cell,i)=>{
      const a=answers[i]; if(!a||!cell.documented) return;
      const w=priorities&&priorities[i]?2:1; const s=cell.scores[a.o]/3;
      num+=w*s; den+=w; common++; details.push({q:i+1,option:a.o,score:s,weight:w,cell});
    });
    const aff=(num+SHRINK_K*0.5)/(den+SHRINK_K);
    out.push({id,affinity:aff+((calib&&calib.offsets&&calib.offsets[id])||0),raw:aff,common,details});
  }
  return out;
}

export function percentages(list, rng, funTouch){
  // petit côté fun: bruit +/-FUN_TOUCH sur 2 candidats tirés par le hash (jamais lié au visage)
  const L=list.map(x=>({...x}));
  if(funTouch){for(let k=0;k<2;k++){const j=Math.floor(rng()*L.length);L[j].affinity+=(rng()*2-1)*FUN_TOUCH;}}
  L.forEach(x=>{x.affinity+=(rng()-0.5)*1e-6;}); // départage des égalités
  const m=Math.max(...L.map(x=>x.affinity));
  const e=L.map(x=>Math.exp(BETA*(x.affinity-m)));const S=e.reduce((a,b)=>a+b,0);
  L.forEach((x,i)=>x.share=e[i]/S);
  return L.sort((a,b)=>b.share-a.share);
}

export function generateResultV3({matrix,calib,answers,priorities,photoHashHex,reroll=0,jokerShare=[0.02,0.06]}){
  const answered=answers.filter(Boolean).length;
  if(answered<5) return {error:"MIN_5_REPONSES",message:"Réponds à au moins 5 questions pour avoir un résultat (règle Présid)."};
  const rng=rngFrom((photoHashHex||"nophoto")+"|"+JSON.stringify(answers)+"|"+reroll);
  const ranked=percentages(affinities(matrix,answers,priorities,calib),rng,!!photoHashHex);
  // candidat surprise (non classé): tiré parmi les jokers, 2 à 6 %
  const jokers=Object.entries(matrix.candidates).filter(([,c])=>c.tier==="joker").map(([id])=>id);
  const joker=jokers[Math.floor(rng()*jokers.length)];
  const J=jokerShare[0]+rng()*(jokerShare[1]-jokerShare[0]);
  const lines=ranked.map(x=>({id:x.id,percent:x.share*(1-J)*100,common:x.common,details:x.details}));
  lines.push({id:joker,percent:J*100,common:0,details:[],unranked:true});
  lines.sort((a,b)=>b.percent-a.percent);
  const top=lines.find(l=>!l.unranked);
  const matches=[...top.details].sort((a,b)=>b.score*b.weight-a.score*a.weight);
  const why={
    winner:top.id,
    best_matches:matches.slice(0,3).map(d=>({q:d.q,option:d.option,candidate_measures:d.cell.measures,source_url:d.cell.source_url,confidence:d.cell.confidence})),
    biggest_gap:matches.length?(([d])=>({q:d.q,option:d.option,candidate_measures:d.cell.measures,source_url:d.cell.source_url}))(matches.slice(-1)):null,
    questions_in_common:top.common,
    disclaimer:"Parodie. Ce score n'est pas un sondage ni une consigne de vote. Positions résumées depuis des programmes publics, à vérifier à la source."
  };
  return {lines:lines.map(l=>({id:l.id,percent:Math.round(l.percent*10)/10,unranked:!!l.unranked,questions_in_common:l.common})),winner:top.id,why};
}
