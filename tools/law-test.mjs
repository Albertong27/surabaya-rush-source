// A careful law-abiding driver should keep the licence; one who ignores the rules should lose it.
import fs from 'node:fs';import {makeTrack} from '../src/track.js';import {Sim} from '../src/sim.js';
const t=makeTrack(JSON.parse(fs.readFileSync('src/map.json')));const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};
// one vehicle: node tools/law-test.mjs bus
for(const k of process.argv[2]?[process.argv[2]]:['bicycle','motorbike','car','bus'])for(const good of[true,false]){const F={},G={};let time=0,lic=0,dist=0,R=8,over=0;for(let r=0;r<R;r++){const g=new Sim(t,k,mul(r+3),2050,{mode:'law',rng2:mul(r+60)});let ln=1;while(g.time<240&&!g.over){const p=g.p;let gas,brake=false,steer=0;
 if(good){let vt=Math.min(g.limit,g.limitAt(p.s+40))/3.6-.5;const n=g.nextLight(p.s+p.l/2);if(n.d<60&&g.lightState(n.i)[0]!=='green'&&(n.d>p.v*p.v/14||p.v<2))vt=Math.min(vt,Math.max(0,n.d-3)*.45);
  for(const o of[...g.cars,...g.hazards.filter(o=>!o.hit&&(o.type==='wrong'||o.type==='cart'))]){const d=o.s-p.s-(o.l+p.l)/2;if(d>-1&&d<40&&Math.abs(o.x-p.x)<(o.w+p.w)/2+.35)vt=Math.min(vt,Math.max(0,o.v+(d-4)*.5))}
  for(const o of g.hazards)if(o.type==='ped'&&!o.done&&!o.hit){const d=o.s-p.s-p.l/2;if(d>0&&d<38)vt=Math.min(vt,Math.max(0,d-4)*.4)}
  gas=p.v<vt;brake=p.v>vt+.6;if(t.lanes(p.s)!==ln)ln=t.lanes(p.s);const tx=t.laneX(p.s,g.lane),dx=tx-p.x;steer=Math.abs(dx)<.15?0:Math.sign(dx)}
 else{gas=true;const L=t.lanes(p.s),dx=t.laneX(p.s,Math.floor(g.time/3)%L)-p.x;steer=Math.abs(dx)<.2?0:Math.sign(dx)}
 g.step(1/60,{steer,brake,gas});for(const e of g.events.splice(0)){if(e.type==='fine')F[e.text]=(F[e.text]||0)+1;if(e.type==='good')G[e.text]=(G[e.text]||0)+1}}time+=g.time;lic+=g.licence;dist+=g.dist;over+=g.over}
 console.log(good?'lawful  ':'reckless',k.padEnd(9),'avg',(time/R).toFixed(0)+'s',(dist/R).toFixed(0)+'m','licence left',(lic/R).toFixed(0),'revoked',over+'/'+R,JSON.stringify(F),JSON.stringify(G))}
