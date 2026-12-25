import fs from 'node:fs';import {makeTrack} from '../src/track.js';import {Sim,VEHICLES} from '../src/sim.js';
const track=makeTrack(JSON.parse(fs.readFileSync(new URL('../src/map.json',import.meta.url))));
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// driver: every `react` seconds pick the clearest lateral position
export function bot(g,look){const p=g.p,h=track.hw(p.s+8)-p.w/2-.2;let best=-1e9,bx=0,bt=9;for(let x=-h;x<=h;x+=.4){const tt=Math.abs(x-p.x)/g.spec.steer;let free=look;let pen=0;for(const c of[...g.cars,...g.hazards.filter(o=>!o.hit&&o.type!=='puddle')]){const d=c.s-p.s;if(d<-(c.l+p.l)/2-1||d>look+20)continue;const lo=Math.min(x,p.x)-(p.w+c.w)/2-.12,hi=Math.max(x,p.x)+(p.w+c.w)/2+.12;const gap=d-(c.l+p.l)/2;const cx=c.x+c.vx*.5;
 if(Math.abs(cx-x)<(p.w+c.w)/2+.12)free=Math.min(free,Math.max(0,gap)+c.v*1.2);if(gap<tt*(p.v-c.v)+1&&cx>lo&&cx<hi&&Math.abs(cx-p.x)>(p.w+c.w)/2)pen=60}
 const sc=free-pen-Math.abs(x-p.x)*1.2;if(sc>best){best=sc;bx=x}}
 let ttc=9;for(const c of[...g.cars,...g.hazards.filter(o=>!o.hit&&(o.type==='cart'||o.type==='ped'||o.type==='wrong'))]){const gap=c.s-p.s-(c.l+p.l)/2;if(gap>-1&&Math.abs(c.x-p.x)<(p.w+c.w)/2+.1&&p.v>c.v)ttc=Math.min(ttc,Math.max(0,gap)/(p.v-c.v))}
 return{bx,brake:ttc<.9}}
const CAP=+process.argv[3]||400,RUNS=+process.argv[4]||14,only=process.argv[2];
const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
for(const [nm,react,look]of[['careful',.12,60],['casual',.38,38],['asleep',99,0]]){for(const k in VEHICLES){if(only&&only!==k)continue;const T=[],D=[],S=[],N=[],V=[];let stuck=0,bad=0;for(let i=0;i<RUNS;i++){const g=new Sim(track,k,mul(i*77+5),12,{rng2:mul(i*31+9),mode:process.env.MODE||'rush'});let next=0,c={bx:g.p.x,brake:false},st=0;while(!g.over&&g.time<CAP){if(g.time>=next){next=g.time+react;if(look)c=bot(g,look)}const dx=c.bx-g.p.x;g.step(1/60,{steer:Math.abs(dx)<.15?0:Math.sign(dx),brake:c.brake});if(g.p.v<.5&&g.time>4)st+=1/60;if(!Number.isFinite(g.p.s+g.p.x+g.p.v))bad++}T.push(g.time);D.push(g.dist);S.push(g.score);N.push(g.near);V.push(g.dist/g.time*3.6);stuck+=st/g.time}
 console.log(nm.padEnd(8),k.padEnd(10),'time',med(T).toFixed(0)+'s','max',Math.max(...T).toFixed(0)+'s','dist',med(D).toFixed(0),'score',med(S),'near',med(N),'avg',med(V).toFixed(0)+'km/h','stopped',(stuck/RUNS*100).toFixed(1)+'%',bad?'NaN!':'')}}
