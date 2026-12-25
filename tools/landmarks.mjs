import fs from 'node:fs';import {makeTrack} from '../src/track.js';
const m=JSON.parse(fs.readFileSync('src/map.json')),t=makeTrack(m);const X=(la,lo)=>[(lo-112.742)*110430,-(la+7.2645)*110600];
const L={'Hotel Majapahit':[-7.25987,112.74014],'Tunjungan Plaza':[-7.2624,112.7393],'Grahadi':[-7.26296,112.74337],'Balai Pemuda':[-7.26393,112.74529],'Monkasel':[-7.26548,112.75031],'Bambu Runcing':[-7.26774,112.74441]};
for(const k in L){const q=X(...L[k]);const c=[];for(let s=0;s<t.len;s+=3){const p=t.pose(s);const dx=q[0]-p.x,dz=q[1]-p.z;c.push([Math.hypot(dx,dz),s,-dx*p.fz+dz*p.fx])}c.sort((a,b)=>a[0]-b[0]);const u=[];for(const e of c){if(u.every(v=>Math.abs(v[1]-e[1])>150))u.push(e);if(u.length>2)break}
console.log(k,u.map(e=>`${e[0].toFixed(0)}m s=${e[1]} side=${e[2].toFixed(0)} ${t.street(e[1])} hw${t.hw(e[1]).toFixed(1)}`).join(' | '))}
