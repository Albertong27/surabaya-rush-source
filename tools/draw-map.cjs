const fs=require('fs');const {d}=require('./route.cjs');const L=JSON.parse(fs.readFileSync('mapdata/loop.json'));
const S=[-7.2756,112.7313],W=1000,H=960,sc=1000/(0.0232*110430);// px per m
const X=(la,lo)=>[(lo-S[1])*110430*sc,H-(la-S[0])*110600*sc];const f=p=>p.map(v=>v.toFixed(1)).join(' ');
let minor='',major='';
for(const e of d.elements){const t=e.tags||{};if(!t.highway||!e.geometry)continue;const p=e.geometry.filter(Boolean).map(g=>X(g.lat,g.lon));if(!p.some(q=>q[0]>-50&&q[0]<W+50&&q[1]>-50&&q[1]<H+50))continue;const s='M'+p.map(f).join('L');if(/residential|unclassified/.test(t.highway))minor+=s;else major+=s}
const E=L.edges,rp=E.map(e=>X(...e.p));const route='M'+rp.map(f).join('L')+'Z';
let c=0;const cum=E.map(e=>{const v=c;c+=e.w;return v});
function at(m){m=(m+c)%c;let i=cum.findIndex(v=>v>m);i=(i<0?E.length:i)-1;const a=rp[i],b=rp[(i+1)%rp.length],k=(m-cum[i])/E[i].w;return{p:[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],r:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI}}
let arrows='';for(let m=90;m<c;m+=210){const q=at(m);arrows+=`<path d="M-5 -5L4 0L-5 5" transform="translate(${f(q.p)}) rotate(${q.r.toFixed(0)})"/>`}
// [label, start search name, occurrence, dx, dy, anchor]
const ST=[['Tunjungan',-7.2585,112.7384,14,-8,'start'],['Gubernur Suryo',-7.2634,112.7430,-6,44,'middle'],['Yos Sudarso',-7.2624,112.7462,16,14,'start'],['Walikota Mustajab',-7.2610,112.7478,0,-16,'middle'],['Gubeng Pojok',-7.2638,112.7506,18,0,'start'],['Pemuda',-7.2652,112.7478,10,28,'middle'],['Panglima Sudirman',-7.2695,112.7436,18,6,'start'],['Basuki Rahmat',-7.2690,112.7414,-16,4,'end'],['Embong Malang',-7.2598,112.7364,-14,24,'end'],['Blauran',-7.2572,112.7337,-14,0,'end'],['Praban',-7.2558,112.7355,0,-16,'middle']];
const snap=(la,lo)=>{let b,m=1e9;const q=X(la,lo);for(let s=0;s<c;s+=5){const p=at(s).p,z=Math.hypot(p[0]-q[0],p[1]-q[1]);if(z<m){m=z;b=p}}return b};
const streets=ST.map(([n,la,lo,dx,dy,a])=>{const p=snap(la,lo);return`<text x="${p[0]+dx}" y="${p[1]+dy}" text-anchor="${a}" class="st">Jl. ${n}</text>`}).join('');
const LM=[['Hotel Majapahit',10,4,'start'],['Tunjungan Plaza',-10,4,'end'],['Grahadi',0,-11,'middle'],['Balai Pemuda',-10,1,'end'],['Balai Kota',0,-11,'middle'],['Monkasel',-10,-2,'end'],['Stasiun Gubeng',12,22,'middle'],['Bambu Runcing',10,-6,'start']];
const lms=LM.map(([n,dx,dy,a])=>{const p=X(...L.lm[n]);return`<rect x="${p[0]-5}" y="${p[1]-5}" width="10" height="10" transform="rotate(45 ${f(p)})" class="lm"/><text x="${p[0]+dx}" y="${p[1]+dy}" text-anchor="${a}" class="lt">${n}</text>`}).join('');
const st=X(...E[0].p),bar=500*sc;
fs.writeFileSync('route-map.html',`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Surabaya route proposal</title><style>
body{margin:0;background:#f3f1ea;color:#23302f;font:16px/1.5 system-ui,sans-serif}main{max-width:900px;margin:auto;padding:20px 16px}h1{font-size:22px;margin:0}p{margin:4px 0 14px}
svg{width:100%;height:auto;display:block;background:#e9e6dc}.a{fill:none;stroke-linecap:round;stroke-linejoin:round}text{paint-order:stroke;stroke:#e9e6dc;stroke-width:5px;stroke-linejoin:round;fill:#23302f}.st{font-size:17px;font-weight:650;fill:#a3341a}.lt{font-size:15px;fill:#17525c}.lm{fill:#17697a;stroke:#fff;stroke-width:1.5}small{color:#56605e}</style></head><body><main>
<h1>City centre loop, ${(c/1000).toFixed(1)} km</h1><p>Clockwise overall, following the arrows. Diamonds are landmarks beside the road.</p>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the proposed driving loop in central Surabaya"><path class="a" d="${minor}" stroke="#fff" stroke-width="2"/><path class="a" d="${major}" stroke="#c9c4b4" stroke-width="5"/>
<path class="a" d="${route}" stroke="#fff" stroke-width="14"/><path class="a" d="${route}" stroke="#d9482b" stroke-width="9"/><g class="a" stroke="#fff" stroke-width="2.2">${arrows}</g>
${lms}${streets}<circle cx="${st[0]}" cy="${st[1]}" r="10" fill="#23302f" stroke="#fff" stroke-width="3"/><text x="${st[0]-16}" y="${st[1]+6}" text-anchor="end" class="st" style="fill:#23302f">Start</text>
<path d="M30 ${H-30}h${bar}" stroke="#23302f" stroke-width="3"/><text x="30" y="${H-40}" class="lt">500 m</text></svg><small>Map data © OpenStreetMap contributors</small></main></body></html>`)
