// Houses, side streets, tracks and platforms around Stasiun Gubeng from OpenStreetMap: node tools/build-station.mjs
import fs from 'node:fs';import {makeTrack} from '../src/track.js';
const d=JSON.parse(fs.readFileSync('mapdata/station.json')),m=JSON.parse(fs.readFileSync('src/map.json')),t=makeTrack(m),r=t.station,X=p=>[(p.lon-112.742)*110430,-(p.lat+7.2645)*110600],r1=v=>Math.round(v*10)/10;
const seg=(x,z,a,b,c,e)=>{const l=(c-a)**2+(e-b)**2||1,k=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(e-b))/l));return Math.hypot(x-a-(c-a)*k,z-b-(e-b)*k)};
const dense=p=>{const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.5));for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])});return o};
const ways=d.elements.filter(e=>e.type==='way'&&e.geometry),line=e=>e.geometry.map(X);
const inBox=p=>p[0]>1060&&p[0]<1240&&p[1]>-330&&p[1]<360;
const rails=ways.filter(e=>e.tags?.railway==='rail').map(line).filter(g=>g.some(inBox)).map(g=>g.filter((p,i)=>inBox(p)||inBox(g[i-1]||p)||inBox(g[i+1]||p)));
const platforms=ways.filter(e=>e.tags?.railway==='platform').map(line).filter(g=>g.some(inBox)).map(g=>g.slice(0,4));
const station=[466287742,314689113].map(id=>line(ways.find(e=>e.id===id)).slice(0,-1));
const loopPts=[];for(let s=1700;s<2420;s+=3){const q=t.pose(s);loopPts.push([q.x,q.z,t.hw(s)])}for(let s=1840;s<2205;s+=3){const q=t.upper.pose(s);loopPts.push([q.x,q.z,6.5])}
const inside=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const blocked=(p,pad)=>dense(p).some(([x,z])=>r.far(x,z)<r.hw+pad||rails.some(g=>g.some((a,i)=>i&&seg(x,z,...g[i-1],...a)<2.6))||platforms.some(q=>inside(x,z,q))||station.some(q=>inside(x,z,q)))||r.pts.some(q=>inside(...q,p))||station.some(q=>dense(q).some(a=>inside(...a,p)));
const mid=p=>[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length];
const old=m.bld.map(f=>{const p=[];for(let i=1;i<f.length;i+=2)p.push([f[i]/10,f[i+1]/10]);return p}),oldMid=old.map(mid);
const drop=old.map((p,i)=>{const c=oldMid[i];return c[0]>1000&&c[0]<1230&&c[1]>-260&&c[1]<260&&blocked(p,.9)?i:-1}).filter(i=>i>=0);
let seed=4242;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,bld=[];
for(const e of ways){if(!e.tags?.building||/roof|train_station/.test(e.tags.building))continue;let p=line(e).slice(0,-1);if(p.length<3)continue;const c=mid(p),near=r.far(...c);if(near>95||c[0]>1240)continue;if(oldMid.some((o,i)=>Math.hypot(o[0]-c[0],o[1]-c[1])<4||inside(...c,old[i])))continue;
 let A=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1]});if(Math.abs(A)<44)continue;if(A<0)p.reverse();A=Math.abs(A)/2;if(blocked(p,2.9)||dense(p).some(([x,z])=>loopPts.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+3)))continue;
 const h=Math.min(60,parseFloat(e.tags.height)||parseFloat(e.tags['building:levels'])*3.5||(A>700?9+rnd()*8:A>200?6.5+rnd()*6:4+rnd()*4));bld.push([Math.round(h*10),...p.flat().map(v=>Math.round(v*10))])}
const W={trunk:9,primary:9,secondary:9,tertiary:7,residential:5,living_street:4,trunk_link:6},streets=ways.filter(e=>W[e.tags?.highway]&&!e.tags.bridge).map(e=>[W[e.tags.highway]*10,...line(e)]).filter(g=>g.slice(1).some(p=>r.far(...p)<130)).map(g=>[g[0],...g.slice(1).flat().map(v=>Math.round(v*10))]);
fs.writeFileSync('src/gubeng.json',JSON.stringify({bld,streets,drop,rails:rails.map(g=>g.map(p=>p.map(r1))),platforms:platforms.map(g=>g.map(p=>p.map(r1))),hall:station[1].map(p=>p.map(r1))}));
console.log('houses added',bld.length,'replaced',drop.length,'of',m.bld.length,'streets',streets.length,'tracks',rails.length,'platforms',platforms.length,'KB',(fs.statSync('src/gubeng.json').size/1024).toFixed(0));
