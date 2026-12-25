// Drives every choice (straight on or right at both junction passes, left or right road at Bambu Runcing) and checks
// that nothing jumps, overlaps, leaves the road or gets stuck. usage: node tools/route-test.mjs vehicle [mode] [0|1 = one half]
// Split over vehicles and modes it takes about a minute.
import fs from 'node:fs';import {makeTrack} from '../src/track.js';import {Sim} from '../src/sim.js';
const t=makeTrack(JSON.parse(fs.readFileSync(new URL('../src/map.json',import.meta.url))));const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};
const k=process.argv[2]||'car',modes=process.argv[3]?[process.argv[3]]:['rush','law','invincible'];
const P=[['suryo',943,2],['pemuda',2838,3],['bambu',3012,1],['gubeng',1880,4],['station',2207,5],['tugu',6331,6]];
// ONLY=tugu drives just the way to Tugu Pahlawan (or past it) and back to the loop
// ONLY=kota starts on that road and drives to Kota Lama (or past it) and back
const TUGU=process.env.ONLY==='tugu',KOTA=process.env.ONLY==='kota',K=t.kota,N=t.north;
for(const mode of modes){const S={steps:0,jump:0,worst:0,overlap:0,off:0,nan:0,took:{},missed:0,stuck:0,fines:{},ends:0,slowest:9,carsOther:0,maxCars:0,lone:0};
 for(const[start,want,G,ST,TG,KT]of KOTA?[[N.s0+860,'L L','x','R','R','L'],[N.s0+700,'L L','x','R','R','R'],[7088+N.s0+800,'L L','x','R','R','L']]:TUGU?[[6060,'L L','x','R','L'],[6060,'L L','x','R','R'],[7088+6120,'L L','x','R','L']]:[[760,'R L'],[760,'R R'],[760,'L L'],[2640,'R L'],[2640,'L L'],[2640,'L R'],[7088+760,'R R'],[7088+2640,'L R'],[1690,'L L','L'],[1690,'L L','R'],[7088+1690,'L L','L'],[2050,'L L','R','L'],[7088+1690,'L L','L','L'],[2050,'L L','R','R']])for(let r=0;r<2;r++){if(process.argv[4]&&r!=process.argv[4])continue;
  const[c1,c2]=want.split(' '),g=new Sim(t,k,mul(r+start),start,{mode,traffic:process.env.TRAFFIC,road:KT?6:0,rng2:mul(r*7+start+1),clock:.4});let q0=null,road=0,sig=0,still=0;const goal={suryo:start%7088<1000?c1:'L',pemuda:start%7088>1000?c1:'L',bambu:c2,gubeng:G||(r?'L':'R'),station:ST||'R',tugu:TG||'R'},seen={};
  const dir=x=>Math.abs(x)<.12?0:Math.sign(x);let end=g.spec.vmax>20?75:mode==='law'?130:100;if(G)end=mode==='law'?80:g.spec.vmax>20?45:65;if(ST==='L')end=mode==='law'?170:g.spec.vmax>20?85:125;if(TG)end=TG==='R'?60:mode==='law'?330:g.spec.vmax>20?165:300;if(KT)end=KT==='R'?60:mode==='law'?680:g.spec.vmax>20?420:800;let lastRoad=KT?6:0,back=0;
  while(g.time<end&&!g.over){const p=g.p,u=t.wrap(p.s),L=g.lanes(p);let lane=g.lane=mode==='law'?g.lane:Math.max(0,Math.min(L-1,Math.floor((p.x/g.hw(p)+1)/2*L))),aim=lane;
   if(!p.road)for(const[n,a,id]of P){const d=a-u;if(d>0&&d<190){aim=(n==='gubeng'||n==='station'||n==='tugu')&&goal[n]==='L'?0:goal[n]==='R'?L-1:n==='bambu'?0:n==='gubeng'||n==='station'||n==='tugu'?Math.max(1,lane):Math.min(lane,1);break}}
   if(KT&&p.road===6){const d=t.wrap(K.a-p.s);if(d<190)aim=KT==='L'?0:Math.max(1,lane)}
   if(p.road===4&&u>2076&&u<2207)aim=goal.station==='L'?0:L-1;
   if(aim===lane&&lane===0&&g.hazards.some(o=>o.type==='cart'&&!o.hit&&o.road===p.road&&o.s-p.s>0&&o.s-p.s<45))aim=1;
   if(!p.road&&u>2956&&u<3030&&goal.bambu==='R')aim=9;if(!p.road&&u>1838&&u<1905&&goal.gubeng==='L')aim=8;
   let tx=aim===9?t.fork.c(p.s):aim===8?t.upper.c(p.s):g.laneX(p,lane);if(aim<8&&aim!==lane){const d=Math.sign(aim-lane);if(mode==='law'){if(g.signal!==d)g.setSignal(d);if(g.signalT>.6)tx=g.laneX(p,lane+d)}else tx=g.laneX(p,lane+d)}
   let vt=mode==='law'?Math.min(g.limit,g.limitAt(p.s+40))/3.6-.5:99;if(mode==='law'){const n=g.nextLight(p.s+p.l/2,p.road);if(n.d<60&&g.lightState(n.i)[0]!=='green'&&(n.d>p.v*p.v/14||p.v<2))vt=Math.min(vt,Math.max(0,n.d-3)*.45)}
   for(const o of[...g.cars,...g.hazards.filter(o=>!o.hit&&o.type!=='puddle'&&o.type!=='pothole')]){const d=g.ds(o,p)-(o.l+p.l)/2;if(d>-1&&d<45&&Math.abs(g.dx(o,p))<(o.w+p.w)/2+.35)vt=Math.min(vt,Math.max(0,o.v+(d-3)*.6))}
   for(const o of g.hazards)if(o.type==='ped'&&!o.done&&!o.hit&&o.road===p.road){const d=o.s-p.s-p.l/2;if(d>0&&d<38)vt=Math.min(vt,Math.max(0,d-4)*.4)}
   let steer=dir(tx-p.x);const side=g.cars.some(o=>Math.abs(g.ds(o,p))<(o.l+p.l)/2+1.5&&Math.sign(g.dx(o,p))===steer&&Math.abs(g.dx(o,p))<(o.w+p.w)/2+1.1);if(side)steer=0;
   if(mode==='rush')p.hp=g.spec.hp;g.step(1/60,{steer,brake:p.v>vt+.6,gas:p.v<vt});S.steps++;if(p.road>5&&!g.cars.some(c=>c.road===p.road))S.empty=(S.empty||0)+1;if(p.road===7){S.on7=(S.on7||0)+1;S.cars7=(S.cars7||0)+g.cars.filter(c=>c.road===7).length}if(p.road===6){S.on6=(S.on6||0)+1;S.cars6=(S.cars6||0)+g.cars.filter(c=>c.road===6).length}
   for(const e of g.events.splice(0))if(e.type==='fine'){const w=e.text.split(' ')[0]+' '+g.p.road+'@'+Math.round(t.wrap(g.p.s)/20)*20;S.fines[w]=(S.fines[w]||0)+1;if(w[0]==='C'){const o=[...g.cars,...g.hazards].filter(o=>o.hit).sort((a,b)=>Math.abs(g.ds(a,p))-Math.abs(g.ds(b,p)))[0];(S.crash??=[]).push([o?.type,o?.road,p.road,Math.round(t.wrap(p.s)),o&&+g.ds(o,p).toFixed(1),o&&+g.dx(o,p).toFixed(1),+p.vx.toFixed(1)].join())}}
   const q=t.on(p.road,p.s,p.x);if(!Number.isFinite(q.x+q.z+p.v))S.nan++;if(q0){const m=Math.hypot(q.x-q0.x,q.z-q0.z);S.worst=Math.max(S.worst,m);if(m>p.v/60*1.7+.25)S.jump++}q0=q;
   if(Math.abs(p.x)>g.edge(p))S.off++;if(TG&&(KT?seen[7]&&p.road===6:seen[6]&&!p.road)&&(back+=p.v/60)>160)break;if(p.road!==lastRoad){if(p.road)seen[p.road]=1;lastRoad=p.road}
   if(p.v<.3)still++;else still=0;if(still>60*22)S.stuck++,still=0;
   S.maxCars=Math.max(S.maxCars,g.cars.length);
   if(S.steps%6===0){const c=g.cars.map(o=>[o,t.on(o.road,o.s,o.x)]);for(let i=0;i<c.length;i++){if(!Number.isFinite(c[i][1].x))S.nan++;for(let j=i+1;j<c.length;j++){const d=Math.hypot(c[i][1].x-c[j][1].x,c[i][1].z-c[j][1].z);if(d<(c[i][0].w+c[j][0].w)/2*.7){S.overlap++;S.where??={};const w=c[i][0].road+'/'+c[j][0].road+'@'+Math.round(t.wrap(c[i][0].s)/20)*20;S.where[w]=(S.where[w]||0)+1}}}}
  }S.ends+=g.over;const u=t.wrap(g.p.s);
  for(const[n,,id]of P){const passed=n==='tugu'?TG&&!KT&&(seen[6]||u>6400):TG?false:n==='station'?(seen[5]||(G&&u>2240&&u<2700)):n==='gubeng'?start%7088<1800&&(seen[4]||(G&&u>1950&&u<2600)):G?false:n==='bambu'?(seen[1]||(u>3100&&u<4600)):n==='suryo'?start%7088<1000:start%7088>1000;if(!passed)continue;const did=n==='gubeng'||n==='station'||n==='tugu'?(seen[id]?'L':'R'):seen[id]?'R':'L',w=goal[n];if(did===w)S.took[n+w]=(S.took[n+w]||0)+1;else{S.missed++;S.miss??=[];S.miss.push(n+w+'@'+(u|0))}}
  if(KT){const w=seen[7]?'L':'R';if(w===KT&&(KT==='R'||g.p.road===6||g.over))S.took['kota'+w]=(S.took['kota'+w]||0)+1;else{S.missed++;(S.miss??=[]).push('kota'+KT+' '+g.p.road+'@'+(u|0)+' t'+g.time.toFixed(0))}}
 }
 console.log(k.padEnd(9),mode.padEnd(10),JSON.stringify(S))}
