const {d,P,loop,show,dist}=require('./route.cjs');const fs=require('fs');
const B=[['Tunjungan',-7.2595,112.7388],['Gubernur Suryo',-7.2637,112.7435],['Yos Sudarso',-7.2627,112.7461],['Walikota Mustajab',-7.2611,112.7480],['Gubeng Pojok',-7.2640,112.7508],['Pemuda',-7.2655,112.7480],['Panglima Besar Sudirman',-7.2703,112.7434],['Jenderal Basuki Rachmat',-7.2690,112.7415],['Embong Malang',-7.2597,112.7362],['Blauran',-7.2570,112.7338]];
const r=loop(B);if(!r)process.exit(1);show(r);
const pts=r.map(e=>P[e.from]);
// spacing between distant parts of loop
let cum=[0];r.forEach((e,i)=>cum.push(cum[i]+e.w));const T=cum.at(-1);
const s=[];r.forEach((e,i)=>{const a=P[e.from],b=P[e.to],n=Math.max(1,Math.ceil(e.w/5));for(let j=0;j<n;j++)s.push({p:[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],c:cum[i]+e.w*j/n,n:e.n})});
let last=-99;for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++){const g=Math.min(s[j].c-s[i].c,T-s[j].c+s[i].c);if(g>150&&dist(s[i].p,s[j].p)<18&&s[i].c-last>30){last=s[i].c;console.log('CLOSE',s[i].n,'/',s[j].n,Math.round(dist(s[i].p,s[j].p))+'m',s[i].p.map(x=>x.toFixed(5)).join())}}
// turns over 30 m window
const at=c=>{c=(c+T)%T;let i=s.findIndex(x=>x.c>c);return s[(i<0?s.length:i)-1].p};const br=(a,b)=>Math.atan2((b[1]-a[1])*.992,b[0]-a[0])*180/Math.PI;
let lt=-99;for(let c=0;c<T;c+=5){let a=br(at(c+15),at(c+45))-br(at(c-45),at(c-15));a=((a+540)%360)-180;if(Math.abs(a)>55&&c-lt>60){lt=c;console.log('TURN',Math.round(c),a>0?'right':'left',Math.round(a),at(c).map(x=>x.toFixed(5)).join())}}
// restrictions
const R=JSON.parse(fs.readFileSync('mapdata/restr.json')).elements;console.log('restrictions',R.length);
const key=g=>g.lat+','+g.lon,on=new Map;r.forEach((e,i)=>on.set(e.from,i));
let via=0;process.on('exit',()=>console.log('restrictions at loop nodes',via));
for(const x of R){const v=x.members.find(m=>m.role==='via'&&m.type==='node');if(!v||!on.has(key(v)))continue;via++;const i=on.get(key(v)),pv=r[(i-1+r.length)%r.length].from,nx=r[i].to;const has=(role,k)=>x.members.some(m=>m.role===role&&m.geometry?.some(g=>g&&key(g)===k));const f=has('from',pv),t=has('to',nx);const no=/^no_/.test(x.tags.restriction||'');if(f||process.env.V)console.log(f?'FROM-LOOP':'other',x.tags.restriction,x.id,(no?t:!t)?'VIOLATED':'ok')}
const lm={'Hotel Majapahit':[-7.25987,112.74014],'Tunjungan Plaza':[-7.2624,112.7393],'Grahadi':[-7.26296,112.74337],'Balai Pemuda':[-7.26393,112.74529],'Balai Kota':[-7.25931,112.74709],'Monkasel':[-7.26548,112.75031],'Stasiun Gubeng':[-7.26545,112.75199],'Bambu Runcing':[-7.26774,112.74441],'Tugu Pahlawan':[-7.24586,112.73782]};
for(const k in lm){let m=s.map(x=>[dist(x.p,lm[k]),x.n]).sort((a,b)=>a[0]-b[0])[0];console.log(k,Math.round(m[0])+'m from',m[1])}
fs.writeFileSync('mapdata/loop.json',JSON.stringify({total:T,lm,edges:r.map(e=>({n:e.n,l:e.l,w:e.w,p:P[e.from]}))}));
const c={};r.forEach(e=>c[e.from]=(c[e.from]||0)+1);for(const k in c)if(c[k]>1)console.log('REPEAT',k,r.filter(e=>e.from===k).map(e=>e.n));
const lan={};r.forEach(e=>{(lan[e.n]??={})[e.l||'untagged']=Math.round((lan[e.n]?.[e.l||'untagged']||0)+e.w)});console.log(lan);
