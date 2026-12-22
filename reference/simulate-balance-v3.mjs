// Simulation d'équité: réponses aléatoires uniformes -> fréquence de la 1re place par candidat classé.
// Usage: node reference/simulate-balance-v3.mjs [--calibrate]
import fs from "node:fs";
import {affinities,percentages,rngFrom,generateResultV3} from "./generateResultV3.mjs";
const matrix=JSON.parse(fs.readFileSync(new URL("../data/quiz-matrix.json",import.meta.url)));
const calibPath=new URL("../data/calibration.json",import.meta.url);
let calib=fs.existsSync(calibPath)?JSON.parse(fs.readFileSync(calibPath)):{offsets:{}};
const ids=Object.entries(matrix.candidates).filter(([,c])=>c.tier==="classified").map(([id])=>id);
function rnd(seed){let s=seed>>>0;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function run(N,seed,skipP){const r=rnd(seed);const f=Object.fromEntries(ids.map(i=>[i,0]));
  for(let n=0;n<N;n++){const ans=Array.from({length:10},()=>r()<skipP?null:{o:Math.floor(r()*4)});if(ans.filter(Boolean).length<5)continue;
    const L=affinities(matrix,ans,null,calib);let b=L[0];for(const x of L)if(x.affinity>b.affinity)b=x;f[b.id]++;}
  const tot=Object.values(f).reduce((a,b)=>a+b,0);return Object.fromEntries(ids.map(i=>[i,f[i]/tot]));}
if(process.argv.includes("--calibrate")){
  const target=1/ids.length;calib={offsets:Object.fromEntries(ids.map(i=>[i,0])),cap:0.12,iterations:60,note:"offsets d'équité (≤ ±0.12 sur une échelle d'affinité 0-1), calculés sur réponses aléatoires uniformes"};
  for(let it=0;it<60;it++){const f=run(15000,1000+it,0);for(const i of ids){calib.offsets[i]+=0.35*(target-f[i]);calib.offsets[i]=Math.max(-0.12,Math.min(0.12,calib.offsets[i]));}}
  for(const i of ids)calib.offsets[i]=Math.round(calib.offsets[i]*10000)/10000;
  fs.writeFileSync(calibPath,JSON.stringify(calib,null,1));
}
const rep={};for(const [name,skip] of [["sans_skip",0],["30pct_skip",0.3]]){const f=run(200000,424242,skip);const v=Object.values(f);rep[name]={min:Math.min(...v),max:Math.max(...v),par_candidat:Object.fromEntries(Object.entries(f).map(([k,x])=>[k,Math.round(x*10000)/100]))};}
// profils cohérents (sanity): tout 0, tout 1, tout 2, tout 3
const prof={};for(const o of [0,1,2,3]){const ans=Array.from({length:10},()=>({o}));const L=affinities(matrix,ans,null,calib).sort((a,b)=>b.affinity-a.affinity);prof["tout_"+o]=L.slice(0,3).map(x=>x.id+" "+x.affinity.toFixed(2));}
console.log(JSON.stringify({offsets:calib.offsets,equite:rep,profils:prof,cible_pct:Math.round(10000/ids.length)/100},null,1));
// distribution des pourcentages affichés
const r2=rnd(7);const tops=[];for(let n=0;n<5000;n++){const ans=Array.from({length:10},()=>({o:Math.floor(r2()*4)}));const res=generateResultV3({matrix,calib,answers:ans,photoHashHex:"ab"+n,reroll:0});tops.push(res.lines[0].percent);}tops.sort((a,b)=>a-b);
console.log("pourcentage du n°1 (réponses aléatoires): p10="+tops[500]+" médiane="+tops[2500]+" p90="+tops[4500]);
