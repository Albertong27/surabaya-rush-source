// OpenStreetMap extracts -> src/map.json. All coordinates are metres: x = east, z = south.
const fs=require('fs');const roads=JSON.parse(fs.readFileSync('mapdata/osm.json')).elements;
const area=JSON.parse(fs.readFileSync('mapdata/bld.json')).elements;const loop=JSON.parse(fs.readFileSync('mapdata/loop.json'));
const O=[-7.2645,112.7420];const X=(la,lo)=>[(lo-O[1])*110430,-(la-O[0])*110600];
const hyp=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const STEP=3;
// 1. resample
const E=loop.edges,raw=E.map(e=>X(...e.p));let T=0;const cum=raw.map((p,i)=>{const v=T;T+=hyp(p,raw[(i+1)%raw.length]);return v});
let n=Math.round(T/STEP);const sample=(pts,cm,tot,cnt)=>{const o=[];let i=0;for(let k=0;k<cnt;k++){const c=tot*k/cnt;while(i<pts.length-1&&cm[i+1]<=c)i++;const a=pts[i],b=pts[(i+1)%pts.length],l=(i<pts.length-1?cm[i+1]:tot)-cm[i],t=(c-cm[i])/l;o.push({p:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],i})}return o};
let S=sample(raw,cum,T,n);
const LANES={'Jalan Panglima Besar Sudirman':4,'Jalan Jenderal Basuki Rachmat':5,'Jalan Tunjungan':4,'Jalan Gubeng Pojok':3,'Jalan Praban':3,'Jalan Blauran':3};
const NAME=x=>/^\(/.test(x)?null:x.replace('Jalan ','Jl. ').replace('Jenderal Basuki Rachmat','Basuki Rahmat').replace('Panglima Besar ','Panglima ').replace('Jenderal Urip','Urip');
let lanes=S.map(s=>{const e=E[s.i];let l=parseInt(e.l)||LANES[e.n]||4;if(l<3)l=e.n==='Jalan Blauran'?2:3;return Math.min(6,l)});
let names=S.map(s=>NAME(E[s.i].n));for(let k=0;k<2*n;k++){const i=k%n;if(!names[i])names[i]=names[(i-1+n)%n]}
// 2. smooth closed curve
const gauss=(a,sig)=>{const r=Math.ceil(sig*3),w=[];let t=0;for(let j=-r;j<=r;j++){const v=Math.exp(-j*j/2/sig/sig);w.push(v);t+=v}return a.map((_,i)=>{let v=0;for(let j=-r;j<=r;j++)v+=w[j+r]*a[(i+j+a.length*9)%a.length];return v/t})};
let xs=gauss(S.map(s=>s.p[0]),13/STEP),zs=gauss(S.map(s=>s.p[1]),13/STEP);
// resample evenly after smoothing
{const pts=xs.map((x,i)=>[x,zs[i]]);let t=0;const cm=pts.map((p,i)=>{const v=t;t+=hyp(p,pts[(i+1)%n]);return v});const m=Math.round(t/STEP);const R=sample(pts,cm,t,m);xs=R.map(r=>r.p[0]);zs=R.map(r=>r.p[1]);lanes=R.map(r=>lanes[r.i]);names=R.map(r=>names[r.i]);T=t;n=m}
// push close parallel carriageways apart so both keep their lanes
for(let it=0;it<25;it++){const mx=Array(n).fill(0),mz=Array(n).fill(0);for(let i=0;i<n;i++){let b=1e9,k=-1;for(let j=0;j<n;j++){if(Math.min(Math.abs(i-j),n-Math.abs(i-j))*T/n<110)continue;const d=Math.hypot(xs[i]-xs[j],zs[i]-zs[j]);if(d<b){b=d;k=j}}if(b<15.6){const f=(15.6-b)/2/b;mx[i]=(xs[i]-xs[k])*f;mz[i]=(zs[i]-zs[k])*f}}const a=gauss(mx,4),b=gauss(mz,4);xs=xs.map((v,i)=>v+a[i]);zs=zs.map((v,i)=>v+b[i])}
const at=(a,i)=>a[(i+n*4)%n];const ds=T/n;
const dir=xs.map((_,i)=>Math.atan2(at(zs,i+1)-at(zs,i-1),at(xs,i+1)-at(xs,i-1)));
let curv=dir.map((_,i)=>{let d=at(dir,i+1)-at(dir,i-1);d=Math.atan2(Math.sin(d),Math.cos(d));return d/2/ds});curv=gauss(curv,1.5);// + = right bend
// 3. widths; drop very short lane-count blips
for(let pass=0;pass<3;pass++){let i=0;while(i<n){let j=i;while(j<n&&lanes[j]===lanes[i])j++;if((j-i)*ds<60&&i>0)for(let k=i;k<j;k++)lanes[k]=lanes[i-1];i=j}}
let hw=gauss(lanes.map(l=>l*1.6+.5),8);
const P=xs.map((x,i)=>[x,zs[i]]);const N=dir.map(d=>[-Math.sin(d),Math.cos(d)]);
const gapL=Array(n).fill(99),gapR=Array(n).fill(99);
for(let i=0;i<n;i++)for(let j=0;j<n;j++){const g=Math.min(Math.abs(i-j),n-Math.abs(i-j))*ds;if(g<110)continue;const d=hyp(P[i],P[j]);if(d>45)continue;const side=(P[j][0]-P[i][0])*N[i][0]+(P[j][1]-P[i][1])*N[i][1];const G=side>0?gapR:gapL;if(d<G[i])G[i]=d}
console.log('min gap between carriageways',Math.min(...gapL,...gapR).toFixed(1));
hw=hw.map((h,i)=>{const R=1/Math.max(1e-4,Math.abs(curv[i]));return Math.min(h,R*.72,(Math.min(gapL[i],gapR[i])-1)/2)});
{const m=hw.map((_,i)=>{let v=99;for(let j=-4;j<=4;j++)v=Math.min(v,at(hw,i+j));return v});hw=gauss(m,3).map((v,i)=>Math.min(v,hw[i]))}
const sideW=(gap,i,s)=>{let w=3.4;w=Math.min(w,(gap-hw[i]*2)/2);const R=1/Math.max(1e-4,Math.abs(curv[i]));if(Math.sign(curv[i])===s)w=Math.min(w,R*.93-hw[i]);return Math.max(.25,w)};
let sl=hw.map((_,i)=>sideW(gapL[i],i,-1)),sr=hw.map((_,i)=>sideW(gapR[i],i,1));
console.log('len',T.toFixed(0),'samples',n,'min radius',(1/Math.max(...curv.map(Math.abs))).toFixed(1),'hw',Math.min(...hw).toFixed(1),Math.max(...hw).toFixed(1));
// spatial grid of loop samples
const G=new Map,C=30;P.forEach((p,i)=>{const k=Math.floor(p[0]/C)+','+Math.floor(p[1]/C);(G.get(k)||G.set(k,[]).get(k)).push(i)});
const nearLoop=(q,rad)=>{let b=1e9,bi=-1;const r=Math.ceil(rad/C),a=Math.floor(q[0]/C),c=Math.floor(q[1]/C);for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)for(const i of G.get((a+x)+','+(c+z))||[]){const d=hyp(P[i],q);if(d<b){b=d;bi=i}}return[b,bi]};
const clearOfRoad=(q,m)=>{let v=1e9;const a=Math.floor(q[0]/C),c=Math.floor(q[1]/C);for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)for(const i of G.get((a+x)+','+(c+z))||[])v=Math.min(v,hyp(P[i],q)-hw[i]);return v>m};
// 4. side streets
const usedEdge=new Set(E.map((e,i)=>e.p+'>'+E[(i+1)%E.length].p));const streets=[];const open=[Array(n).fill(0),Array(n).fill(0)];
for(const e of roads){const t=e.tags||{};if(!t.highway||!e.geometry)continue;const g=e.geometry.filter(Boolean);const res=/residential|unclassified/.test(t.highway);const w=res?5:Math.max(6,(parseInt(t.lanes)||2)*3.1);
 let run=[];const flush=()=>{if(run.length>1)streets.push({w:+w.toFixed(1),p:run});run=[]};
 for(let i=1;i<g.length;i++){const a=[g[i-1].lat,g[i-1].lon],b=[g[i].lat,g[i].lon];const A=X(...a),B=X(...b);const L=hyp(A,B),m=Math.max(1,Math.ceil(L/12));
  if(usedEdge.has(a+'>'+b)){flush();continue}
  for(let k=0;k<m;k++){const p=[A[0]+(B[0]-A[0])*k/m,A[1]+(B[1]-A[1])*k/m],q=[A[0]+(B[0]-A[0])*(k+1)/m,A[1]+(B[1]-A[1])*(k+1)/m];if(nearLoop(p,120)[0]<115||nearLoop(q,120)[0]<115){if(!run.length)run.push(p);run.push(q)}else flush()}}
 flush()}
const segD=(q,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;let t=((q[0]-a[0])*dx+(q[1]-a[1])*dz)/l;t=Math.max(0,Math.min(1,t));return Math.hypot(a[0]+dx*t-q[0],a[1]+dz*t-q[1])};
for(let i=0;i<n;i++)for(const s of[0,1]){const o=(hw[i]+1.5)*(s?1:-1),q=[P[i][0]+N[i][0]*o,P[i][1]+N[i][1]*o];for(const r of streets){let d=1e9;for(let k=1;k<r.p.length;k++)d=Math.min(d,segD(q,r.p[k-1],r.p[k]));if(d<r.w/2){open[s][i]=1;break}}}
// 5. polygons
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(4242);
const simp=(g,tol)=>{let p=g.map(v=>X(v.lat,v.lon));if(hyp(p[0],p.at(-1))<.1)p.pop();let ch=1;while(ch&&p.length>4){ch=0;for(let i=0;i<p.length&&p.length>4;i++){const a=p[(i-1+p.length)%p.length],b=p[(i+1)%p.length];if(segD(p[i],a,b)<tol){p.splice(i,1);ch=1;i--}}}return p};
const ar=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2;
const flat=p=>p.flatMap(v=>[Math.round(v[0]*10),Math.round(v[1]*10)]);
const B=[],parks=[],water=[];let cut=0;
for(const e of area){const t=e.tags||{};const rings=e.type==='relation'?(e.members||[]).filter(m=>m.role==='outer'&&m.geometry).map(m=>m.geometry):e.geometry?[e.geometry.filter(Boolean)]:[];
 for(const g of rings){if(g.length<3)continue;
 if(t.waterway==='river')continue;
 if(!t.building){const p=simp(g,1);if(p.some(q=>nearLoop(q,120)[0]<115))(t.natural==='water'||t.waterway?water:parks).push(flat(p));continue}
 let p=simp(g,.6);if(p.length<3)continue;let A=ar(p);if(Math.abs(A)<14)continue;if(A<0)p.reverse();A=Math.abs(A);
 let md=1e9;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],m=Math.max(1,Math.ceil(hyp(a,b)/8));for(let k=0;k<m;k++)md=Math.min(md,nearLoop([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m],240)[0])}
 const lim=A>900?230:A>250?150:85;if(md>lim)continue;
 let bad=false;for(let i=0;i<p.length&&!bad;i++){const a=p[i],b=p[(i+1)%p.length],m=Math.max(1,Math.ceil(hyp(a,b)/2));for(let k=0;k<m;k++)if(!clearOfRoad([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m],.8)){bad=true;break}}
 if(bad){cut++;continue}
 let h=parseFloat(t.height)||parseFloat(t['building:levels'])*3.5||(A>2500?16+rnd()*16:A>700?10+rnd()*12:A>200?6.5+rnd()*7:4+rnd()*4.5);h=Math.min(120,h);
 B.push([Math.round(h*10),...flat(p)])}}
const r1=a=>a.map(v=>Math.round(v*100)/100);
const sec=[];names.forEach((x,i)=>{if(!sec.length||sec.at(-1)[1]!==x)sec.push([i,x])});
for(let i=1;i<sec.length;)if(((sec[i+1]?.[0]??n)-sec[i][0])*ds<110&&i<sec.length-1)sec.splice(i,1);else if(sec[i][1]===sec[i-1][1])sec.splice(i,1);else i++;
const out={len:+T.toFixed(3),n,x:r1(xs),z:r1(zs),hw:r1(hw),sl:r1(sl),sr:r1(sr),curv:curv.map(v=>Math.round(v*1e5)/1e5),lanes,open:open.map(a=>a.join('')),sec,streets:streets.map(s=>[Math.round(s.w*10),...flat(s.p)]),bld:B,parks,water};
fs.writeFileSync('src/map.json',JSON.stringify(out));
console.log('buildings',B.length,'dropped on road',cut,'streets',streets.length,'parks',parks.length,'water',water.length,'KB',(fs.statSync('src/map.json').size/1024).toFixed(0));console.log(sec.map(s=>Math.round(s[0]*ds)+' '+s[1]).join(' | '));
let run=[];lanes.forEach((l,i)=>{if(!i||l!==lanes[i-1])run.push(Math.round(i*ds)+':'+l)});console.log('lanes',run.join(' '));
let nr=[];hw.forEach((h,i)=>{if(h<lanes[i]*1.6-.6&&(!nr.length||i-nr.at(-1)[1]>5))nr.push([i,i,h]);else if(h<lanes[i]*1.6-.6){nr.at(-1)[1]=i;nr.at(-1)[2]=Math.min(h,nr.at(-1)[2])}});console.log('pinches',nr.map(a=>`${Math.round(a[0]*ds)}-${Math.round(a[1]*ds)}m hw${a[2].toFixed(1)}`).join(', '));
// traffic lights and zebra crossings that lie on the loop's own road
{const on=new Set(E.map(e=>e.p.join()));const L=[],Z=[];
for(const q of JSON.parse(fs.readFileSync('mapdata/signals.json')).elements){const own=on.has(q.lat+','+q.lon);const[b,i]=nearLoop(X(q.lat,q.lon),60);if(!own||i<0||b>12)continue;const k=q.tags.highway==='traffic_signals'||q.tags.crossing==='traffic_signals'?L:Z;k.push(Math.round(i*ds))}
const thin=(a,g)=>{a.sort((x,y)=>x-y);const o=[];for(const s of a)if(!o.length||s-o.at(-1)>g)o.push(s);return o};
out.lights=thin(L,110);out.zebra=thin(Z,60);fs.writeFileSync('src/map.json',JSON.stringify(out));console.log('lights',out.lights.join(' '),'| zebra',out.zebra.join(' '))}
