// Tunjungan Plaza's real outline and towers (OpenStreetMap) -> src/mall.json, in the game's metres.
import fs from 'node:fs';
const d=JSON.parse(fs.readFileSync('mapdata/mall.json')),XZ=p=>[(p.lon-112.742)*110430,-(p.lat+7.2645)*110600];
const hyp=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),seg=(p,a,b)=>{const l=hyp(a,b)**2||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l));return hyp(p,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])};
function ring(g,tol){let p=g.map(XZ);if(hyp(p[0],p.at(-1))<.1)p.pop();for(let ch=1;ch&&p.length>4;){ch=0;for(let i=0;i<p.length&&p.length>4;i++)if(seg(p[i],p[(i-1+p.length)%p.length],p[(i+1)%p.length])<tol){p.splice(i--,1);ch=1}}
 if(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)<0)p.reverse();return p.flat().map(v=>Math.round(v*10)/10)}
const id=new Map(d.elements.map(e=>[e.id,e])),T=(i,h,style)=>({h,style,p:ring(id.get(i).geometry,.5)});
const rel=d.elements.find(e=>e.members);
const out={outer:ring(rel.members.find(m=>m.role==='outer').geometry,.35),towers:[T(880729301,201,'glass'),T(880729304,198.2,'glass'),T(880729303,171.7,'glass'),T(372332507,112.7,'flat'),T(385581200,92.5,'flat'),T(880729302,84.5,'glass'),T(385581198,64.4,'teal'),T(880729298,43.7,'ribs'),T(155884039,35,'hotel')]};
fs.writeFileSync('src/mall.json',JSON.stringify(out));console.log('outline',out.outer.length/2,'points,',out.towers.length,'towers');
// Plaza Surabaya and Grand City -> src/plazas.json
{const e=JSON.parse(fs.readFileSync('mapdata/malls2.json')).elements,g=i=>ring(e.find(x=>x.id===i).geometry,.6);fs.writeFileSync('src/plazas.json',JSON.stringify({surabaya:g(155883872),grand:g(35153660)}));}
