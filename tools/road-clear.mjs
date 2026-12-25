// node tools/road-clear.mjs url [port]  -> lists every place where a fixed wall stands on a road (1.5 m above it, at least 0.4 m inside the kerb)
// left out: the player's own vehicle, and the last 20 m of a side road, which lie on the loop and are checked there
import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const [,,url,port='9381']=process.argv,exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const p=spawn(exe,['--headless=new','--no-first-run','--mute-audio','--remote-debugging-port='+port,'--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'sby-clear-')),'about:blank'],{stdio:'ignore'});
let t;for(let i=0;i<40&&!t;i++){await sleep(250);t=await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json()).then(a=>a.find(x=>x.type==='page')).catch(()=>0)}
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const w={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(w[d.id]){w[d.id](d);delete w[d.id]}};const cmd=(method,params={})=>new Promise(r=>{w[++id]=r;ws.send(JSON.stringify({id,method,params}))});
await cmd('Page.navigate',{url});for(let i=0;i<60;i++){await sleep(300);if((await cmd('Runtime.evaluate',{expression:"typeof game"})).result.result.value==='object')break}
const e=`(async()=>{const G=game,T=G.track,C=6,levels=new Map();let samples=0;if(window.realReady)await realReady;G.start();G.jump(0,{traffic:'none'});for(let k=0;k<3;k++)G.draw(.1);G.sim.cars=[];G.draw(.1);
 const put=(q,hw,road,s)=>{samples++;const L=Math.round((q.y||0)*2)/2,g=levels.get(L)||levels.set(L,new Map()).get(L),k=Math.floor(q.x/C)+','+Math.floor(q.z/C);(g.get(k)||g.set(k,[]).get(k)).push([q,hw,road,s])};
 for(let s=0;s<T.len;s+=1)put(T.pose(s,0),T.hw(s),0,s);for(const [k,R] of Object.entries(T.roads))for(let u=0;u<R.L-20;u+=1)put(T.on(+k,R.s0+u,0),R.hw||3.5,+k,u);
 G.scene.updateMatrixWorld(true);const hits=new Map();let tris=0,meshes=0;
 const me=T.pose(G.sim.p.s,G.sim.p.x),player=new Set();G.scene.children.forEach(o=>{let geo=0;o.traverse(m=>{if(m.isInstancedMesh)geo=1});if(geo)player.add(o)});
 G.scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSprite)return;for(let a=o;a;a=a.parent)if(player.has(a))return;const P=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:P.count;if(n<3)return;o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius>300)return;meshes++;
  const M=o.matrixWorld.elements,W=new Float64Array(P.count*3);for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);for(let k=0;k<3;k++)W[i*3+k]=M[k]*x+M[4+k]*y+M[8+k]*z+M[12+k]}
  for(let i=0;i<n;i+=3){tris++;const v=[0,1,2].map(k=>(I?I.getX(i+k):i+k)*3),lo=Math.min(W[v[0]+1],W[v[1]+1],W[v[2]+1]),hi=Math.max(W[v[0]+1],W[v[1]+1],W[v[2]+1]);
   for(const [L,g] of levels){const h=L+1.5;if(lo>=h||hi<=h)continue;const c=[];for(let k=0;k<3;k++){const a=v[k],b=v[(k+1)%3],ya=W[a+1],yb=W[b+1];if((ya>h)!==(yb>h)){const f=(h-ya)/(yb-ya);c.push([W[a]+(W[b]-W[a])*f,W[a+2]+(W[b+2]-W[a+2])*f])}}if(c.length<2)continue;
    const l=Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1]),m=Math.max(1,Math.ceil(l));for(let j=0;j<=m;j++){const x=c[0][0]+(c[1][0]-c[0][0])*j/m,z=c[0][1]+(c[1][1]-c[0][1])*j/m,a=Math.floor(x/C),b=Math.floor(z/C);
     for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++)for(const [p,hw,road,s] of g.get((a+q)+','+(b+r))||[]){const dx=x-p.x,dz=z-p.z,al=dx*p.fx+dz*p.fz;if(Math.abs(al)>.6)continue;const ac=dz*p.fx-dx*p.fz,inn=hw-Math.abs(ac);if(inn<.4||Math.hypot(x-me.x,z-me.z)<4)continue;const k=road+':'+Math.floor(s/10),H=hits.get(k);if(!H||H.inn<inn)hits.set(k,{road,s:Math.round(s),x:+ac.toFixed(1),inn:+inn.toFixed(1),y:L,h:+hi.toFixed(1)})}}}}});
 return JSON.stringify({samples,meshes,tris,hits:[...hits.values()].sort((a,b)=>a.road-b.road||a.s-b.s)})})()`;
const r=(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result;let bad=1;
if(!r.result?.value)console.log(JSON.stringify(r).slice(0,900));else{const d=JSON.parse(r.result.value);bad=d.hits.length;console.log(`${d.samples} m of road, ${d.meshes} meshes, ${d.tris} triangles: ${bad?bad+' blocked places':'no wall on any road'}`);for(const h of d.hits)console.log(`  road ${h.road} at ${h.s} m: ${h.inn} m inside the kerb, x ${h.x}, road height ${h.y}, top ${h.h}`)}
cmd('Browser.close');await sleep(600);process.exit(bad?1:0);
