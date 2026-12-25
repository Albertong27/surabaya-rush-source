// Nothing solid may stand on the road: measures every landmark box and the mall outline against the road edge.
import fs from 'node:fs';import {build} from 'esbuild';import {makeTrack} from '../src/track.js';
await build({stdin:{contents:"export * from './src/landmarks.js';export {mallRings} from './src/mall.js';export {buildPlazas} from './src/plazas.js';export {Builder} from './src/models.js'",resolveDir:'.'},bundle:true,format:'esm',platform:'node',outfile:'tools/.lm.mjs',logLevel:'error'});
const {LANDMARKS,landmarkPose,landmarkGeometry,mallRings,buildPlazas,Builder}=await import('./.lm.mjs'),m=JSON.parse(fs.readFileSync('src/map.json')),t=makeTrack(m);
const clear=(x,z)=>{let c=1e9;for(let i=0;i<m.n;i++)c=Math.min(c,Math.hypot(m.x[i]-x,m.z[i]-z)-m.hw[i]);for(let s=1838;s<2205;s+=2){const q=t.upper.pose(s);c=Math.min(c,Math.hypot(q.x-x,q.z-z)-6)}return c};
for(const l of LANDMARKS){const q=landmarkPose(t,l),p=landmarkGeometry(l).attributes.position;let c=1e9;for(let i=0;i<p.count;i++)if(p.getY(i)<5)c=Math.min(c,clear(...q.at(p.getX(i),p.getZ(i))));console.log(l.name,'clearance',c.toFixed(1),'m,',p.count/3,'triangles')}
let c=1e9;for(const r of mallRings)for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length;for(let k=0;k<10;k++)c=Math.min(c,clear(r[i]+(r[j]-r[i])*k/10,r[i+1]+(r[j+1]-r[i+1])*k/10))}console.log('Mall clearance',c.toFixed(1),'m');

// everything the two plazas put near the ground, canopies and fences included, against the loop and both other kinds of road
for(const f of buildPlazas(t)){const w=new Builder(),g=new Builder(),{b,centre}=f({wall:w,glass:g,sign:()=>({})});let c=1e9,n=0;for(const B of[b,w,g]){const p=B.geometry(B!==b).attributes.position;n+=p.count/3;for(let i=0;i<p.count;i++)if(p.getY(i)<5&&p.getY(i)>-.1)c=Math.min(c,clear(p.getX(i),p.getZ(i)))}console.log('Plaza at',centre.join(),'clearance',c.toFixed(1),'m,',n,'triangles')}
