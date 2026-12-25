// Starts everywhere on the map, at every traffic level: node tools/start-test.mjs vehicle mode
import fs from 'node:fs';import {makeTrack} from '../src/track.js';import {Sim} from '../src/sim.js';
const t=makeTrack(JSON.parse(fs.readFileSync(new URL('../src/map.json',import.meta.url))));const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};
const [k,mode]=process.argv.slice(2),A=[];for(let s=0;s<t.len;s+=71)A.push([0,s]);for(const f of[t.fork,t.upper])for(let s=f.s0+f.in+6;s<f.s1-f.out-20;s+=45)A.push([f.id,s]);for(const r of t.drives)for(let u=14;u<r.L-70;u+=r.id===5?45:61)A.push([r.id,r.s0+u]);
for(const traffic of['none','light','normal','crowded']){const S={starts:0,badStart:0,jump:0,off:0,nan:0,noMove:0,early:0,overlap:0,cars:0,n:0,max:0,wrong:0,where:[]};
 for(const[road,s]of A){const g=new Sim(t,k,mul(s|0),s,{mode,traffic,road,rng2:mul((s|0)+road+5),clock:.4});S.starts++;const p=g.p;if(p.road!==road||g.dist!==0)S.badStart++;
  for(const c of g.cars)if(g.overlapsAny(c.s,c.x,c.w,c.l,0,0,c,c.road))S.badStart++;
  let q0=null,hit=0,go=0;const h=g.hurt.bind(g);g.hurt=(d,x,q,i,kk='crash')=>{if(kk==='crash'&&g.time<4)hit=1;h(d,x,q,i,kk)};
  while(g.time<(mode==='law'?26:14)&&!g.over){let vt=mode==='law'?Math.min(g.limit,g.limitAt(p.s+40))/3.6-.5:99;if(mode==='law'){const n=g.nextLight(p.s+p.l/2,p.road);if(n.d<60&&g.lightState(n.i)[0]!=='green'&&(n.d>p.v*p.v/14||p.v<2))vt=Math.min(vt,Math.max(0,n.d-3)*.45)}
   for(const o of[...g.cars,...g.hazards.filter(o=>!o.hit&&o.type!=='puddle'&&o.type!=='pothole')]){const d=g.ds(o,p)-(o.l+p.l)/2;if(d>-1&&d<45&&Math.abs(g.dx(o,p))<(o.w+p.w)/2+.35)vt=Math.min(vt,Math.max(0,o.v+(d-3)*.6))}
   const L=g.lanes(p),lane=Math.max(0,Math.min(L-1,Math.floor((p.x/g.hw(p)+1)/2*L))),e=g.laneX(p,lane)-p.x;if(mode==='rush')p.hp=g.spec.hp;g.step(1/60,{steer:Math.abs(e)<.12?0:Math.sign(e),brake:p.v>vt+.6,gas:p.v<vt});g.events.length=0;
   const q=t.on(p.road,p.s,p.x);if(!Number.isFinite(q.x+q.z+p.v))S.nan++;if(q0&&Math.hypot(q.x-q0.x,q.z-q0.z)>p.v/60*1.7+.25)S.jump++;q0=q;if(Math.abs(p.x)>g.edge(p))S.off++;if(g.hazards.some(o=>o.type==='wrong'))S.wrong++;
   S.n++;S.cars+=g.cars.length;S.max=Math.max(S.max,g.cars.length)}
  if(g.dist<20){S.noMove++;S.where.push('still '+road+'@'+Math.round(s))}if(hit){S.early++;S.where.push('hit '+road+'@'+Math.round(s))}}
 console.log(k.padEnd(9),mode.padEnd(5),traffic.padEnd(8),'starts',S.starts,'bad start',S.badStart,'off',S.off,'nan',S.nan,'jump',S.jump,'did not move',S.noMove,'hit in first 4 s',S.early,'| cars avg',(S.cars/S.n).toFixed(1),'max',S.max,'wrong-way',S.wrong,S.where.slice(0,8).join(' '))}
