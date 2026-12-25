// Houses, side streets, river and parks along a northern drive from OpenStreetMap: node tools/build-drive.mjs tugu|kota
// (tugu first: kota leaves out whatever that one already has)
import fs from 'node:fs';import {makeTrack} from '../src/track.js';
const which=process.argv[2]||'tugu',C={tugu:{road:'north',deep:90,water:[474032038,470922669],park:[1577321890],own:{museum:35600960,park:35600961,siola:358689843,bg:155883810}},
 kota:{road:'kota',deep:62,water:[470922671,757044638,470922670],park:[721782371,688936408],own:{jayengrono:450713006,internatio:421834555,cerutu:450712969,singa:450712979,javasche:444115267,jmp:29100272,h1:421834537,h2:450713004,h3:450712998,h4:450714650,h5:450714712,h6:450713003,h7:450712960,h8:450712971,bappeda:155883814}}}[which];
const d=JSON.parse(fs.readFileSync(`mapdata/${which}.json`)),m=JSON.parse(fs.readFileSync('src/map.json')),t=makeTrack(m),r=t[C.road],X=p=>[(p.lon-112.742)*110430,-(p.lat+7.2645)*110600],r1=v=>Math.round(v*10)/10;
const dense=p=>{const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.5));for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])});return o};
const ways=d.elements.filter(e=>e.type==='way'&&e.geometry),line=e=>e.geometry.map(X),ring=id=>{const p=line(ways.find(e=>e.id===id)).slice(0,-1);let A=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1]});return A<0?p.reverse():p};
const inside=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const mid=p=>[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length];
// drawn by hand in src/tugu.js and src/kota.js
const own=Object.fromEntries(Object.entries(C.own).map(([k,id])=>[k,ring(id)])),big=Object.values(own),first=which==='kota'?JSON.parse(fs.readFileSync('src/tugu.json')):null;if(first)big.push(first.park,first.museum);
const loopPts=[];if(first)for(let u=600;u<1700;u+=2){const q=t.north.pose(t.north.s0+u);loopPts.push([q.x,q.z,t.north.hw])}else for(let s=5900;s<6980;s+=3){const q=t.pose(s);loopPts.push([q.x,q.z,t.hw(s)])}
const path=[];for(let u=0;u<=r.L;u+=2){const q=r.pose(r.s0+u);path.push([q.x,q.z])}
const far=(x,z)=>{let b=1e9;for(const q of path){const e=(q[0]-x)**2+(q[1]-z)**2;if(e<b)b=e}return Math.sqrt(b)};
const onRoad=(p,pad)=>dense(p).some(([x,z])=>far(x,z)<r.hw+pad)||path.some(q=>inside(...q,p)),mine=(p,c)=>big.some(q=>inside(...c,q)||dense(q).some(a=>inside(...a,p)));
const old=(first?first.bld:m.bld).map(f=>{const p=[];for(let i=1;i<f.length;i+=2)p.push([f[i]/10,f[i+1]/10]);return p}),oldMid=old.map(mid);
const drop=old.map((p,i)=>far(...oldMid[i])<260&&(onRoad(p,.6)||mine(p,oldMid[i]))?i:-1).filter(i=>i>=0);
// corners that reach into the road are moved back to its edge
const clear=p=>p.map(q=>{let o=q;for(const[a,pad]of[[path.map(v=>[...v,r.hw]),1.4],[loopPts,2.3]]){let b=1e9,k;for(const v of a){const e=Math.hypot(v[0]-o[0],v[1]-o[1])-v[2];if(e<b){b=e;k=v}}if(b<pad&&b>-3.5){const l=Math.hypot(o[0]-k[0],o[1]-k[1])||1,f=(k[2]+pad+.15)/l;o=[k[0]+(o[0]-k[0])*f,k[1]+(o[1]-k[1])*f]}}return o});
let seed=4243;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,bld=[],skipped=[];
for(const e of ways){if(!e.tags?.building||/roof/.test(e.tags.building))continue;let p=line(e).slice(0,-1);if(p.length<3)continue;const c=mid(p),near=far(...c);if(near>C.deep)continue;if(oldMid.some((o,i)=>Math.hypot(o[0]-c[0],o[1]-c[1])<4||inside(...c,old[i])))continue;
 let A=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1]});if(Math.abs(A)<50)continue;if(A<0)p.reverse();A=Math.abs(A)/2;if(mine(p,c))continue;p=clear(p);if(onRoad(p,1.2)||dense(p).some(([x,z])=>loopPts.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+2))){skipped.push([Math.round(c[0]),Math.round(c[1]),Math.round(A)]);continue}
 const h=Math.min(60,parseFloat(e.tags.height)||parseFloat(e.tags['building:levels'])*3.5||(A>700?10+rnd()*8:A>200?7.5+rnd()*6:5+rnd()*5));bld.push([Math.round(h*10),...p.flat().map(v=>Math.round(v*10))])}
// side streets; carriageways that run right beside the route are drawn a little narrower so the planted strip between them fits
const W={trunk:9,primary:8,secondary:8,tertiary:7,residential:5,living_street:4,trunk_link:6,primary_link:5,secondary_link:5},seen=new Set([...m.streets,...first?.streets||[]].map(s=>s.slice(1,5).join()));
const streets=ways.filter(e=>W[e.tags?.highway]).map(e=>({w:W[e.tags.highway],p:line(e)})).filter(g=>g.p.some(p=>far(...p)<(first?120:150))).map(g=>{ // leave out the route itself
 const keep=[];let run=[];for(const q of g.p.flatMap((a,i)=>{const b=g.p[i+1];if(!b)return[a];const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12));return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})){if(far(...q)<2.5){if(run.length)run.push(q),keep.push(run);run=[]}else run.push(q)}if(run.length>1)keep.push(run);
 return keep.map(p=>({w:g.w,p}))}).flat().map(({w,p})=>{const o=[p[0]];for(let i=1;i<p.length-1;i++){const a=o.at(-1),b=p[i],c=p[i+1],k=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(Math.hypot(c[0]-a[0],c[1]-a[1])||1);if(k>.25)o.push(b)}o.push(p.at(-1));return[w*10,...o.flat().map(v=>Math.round(v*10))]}).filter(s=>s.length>4&&!seen.has(s.slice(1,5).join()));
const water=C.water.map(ring),parks=[...C.park.map(ring),own.park||own.jayengrono],flat=p=>p.flat().map(v=>Math.round(v*10));
fs.writeFileSync(`src/${which}.json`,JSON.stringify({bld,streets,drop,water:water.map(flat),parks:parks.map(flat),...Object.fromEntries(Object.entries(own).map(([k,p])=>[k,p.map(q=>q.map(r1))]))}));
console.log('houses',bld.length,'dropped old',drop.length,'left out (on road)',skipped.length,'streets',streets.length,'KB',(fs.statSync(`src/${which}.json`).size/1024).toFixed(0));
console.log('left out:',skipped.sort((a,b)=>b[2]-a[2]).slice(0,14).join(' | '));
