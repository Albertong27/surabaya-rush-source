const fs=require('fs');const d=JSON.parse(fs.readFileSync('mapdata/osm.json'));
const K=Math.cos(7.265*Math.PI/180),R=111320;const dist=(a,b)=>Math.hypot((a[0]-b[0])*110600,(a[1]-b[1])*R*K);
const N={},P={},names={};const id=p=>p.lat+','+p.lon;
for(const e of d.elements){const t=e.tags||{};if(!t.highway||!e.geometry||/residential|unclassified/.test(t.highway))continue;
 const g=e.geometry.filter(Boolean);for(let i=0;i<g.length;i++){const a=id(g[i]);P[a]=[g[i].lat,g[i].lon];(names[t.name]??=new Set).add(a);
 if(i){const b=id(g[i-1]);const w=dist(P[a],P[b]);const E={n:t.name||'('+t.highway+')',w,l:t.lanes,br:t.bridge};
 if(t.oneway!=='-1')(N[b]??=[]).push({to:a,...E});if(t.oneway==='-1'||!(t.oneway==='yes'||t.junction==='roundabout'))(N[a]??=[]).push({to:b,...E});}}}
function near(name,lat,lon){let b,m=1e9;for(const k of names['Jalan '+name]){const x=dist(P[k],[lat,lon]);if(x<m){m=x;b=k}}return b}
function path(s,t){const D={[s]:0},pr={},Q=new Set([s]);while(Q.size){let u,m=1e9;for(const q of Q)if(D[q]<m){m=D[q];u=q}Q.delete(u);if(u===t)break;for(const e of N[u]||[]){const x=m+e.w;if(x<(D[e.to]??1e9)){D[e.to]=x;pr[e.to]=[u,e];Q.add(e.to)}}}
 if(D[t]==null)return null;const r=[];let c=t;while(c!==s){r.unshift({from:pr[c][0],...pr[c][1]});c=pr[c][0]}return r}
function loop(w){const k=w.map(x=>near(...x));let r=[];for(let i=0;i<k.length;i++){const p=path(k[i],k[(i+1)%k.length]);if(!p){console.log('NO PATH',w[i],w[(i+1)%k.length]);return}r=r.concat(p)}return r}
function show(r){let o=[],tot=0;for(const e of r){tot+=e.w;const l=o.at(-1);if(l&&l.n===e.n)l.w+=e.w;else o.push({n:e.n,w:e.w,at:P[e.from]})}
 const seen={};let rep=0;for(const e of r){if(seen[e.from])rep++;seen[e.from]=1}
 console.log('TOTAL',Math.round(tot),'repeated nodes',rep);for(const x of o)console.log('  ',x.n,Math.round(x.w),x.at.map(v=>v.toFixed(5)).join(','))}
module.exports={d,P,N,near,path,loop,show,dist,names};
if(require.main===module){
for(const n of ['Tunjungan','Jenderal Basuki Rachmat','Panglima Besar Sudirman','Pemuda','Gubernur Suryo','Embong Malang','Praban','Genteng Kali','Genteng Besar','Walikota Mustajab','Yos Sudarso','Gubeng Pojok','Kusuma Bangsa','Kayoon','Ngemplak','Blauran','Anggrek','Stasiun Gubeng','Raya Gubeng','Sumatera','Jenderal Urip Sumoharjo','Profesor Doktor Moestopo','Pasar Keputran','Keputran','Raya Sulawesi','Biliton'])for(const e of d.elements)if(e.tags?.name==='Jalan '+n&&e.tags.highway&&e.geometry.length>1){const g=e.geometry,a=g[0],b=g.at(-1);if(dist([a.lat,a.lon],[b.lat,b.lon])>90)console.log(n,e.tags.oneway,[a.lat,a.lon,'->',b.lat,b.lon].map(x=>x.toFixed?.(4)??x).join(' '))}
const A=[['Tunjungan',-7.2595,112.7388],['Genteng Kali',-7.2575,112.7400],['Walikota Mustajab',-7.2600,112.7480],['Gubeng Pojok',-7.2640,112.7500],['Pemuda',-7.2655,112.7480],['Jenderal Basuki Rachmat',-7.2670,112.7413]];
console.log('A');let r=loop(A);r&&show(r)}
