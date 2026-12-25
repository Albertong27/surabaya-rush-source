// After a hit the camera must settle: node tools/shake-test.mjs <url> <port>
import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),[url,port]=process.argv.slice(2),exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const ch=spawn(exe,['--headless=new','--no-first-run','--window-size=420,800','--remote-debugging-port='+port,'--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'sby-k-')),'about:blank'],{stdio:'ignore'});
let t;for(let i=0;i<40&&!t;i++){await sleep(250);t=await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json()).then(a=>a.find(x=>x.type==='page')).catch(()=>0)}
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const w={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.method==='Runtime.exceptionThrown')console.log('PAGE ERROR',d.params.exceptionDetails.exception?.description?.slice(0,300));w[d.id]?.(d)};
const cmd=(method,params={})=>new Promise(r=>{const i=++id;w[i]=r;ws.send(JSON.stringify({id:i,method,params}))}),js=async e=>{const r=(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result;if(r.exceptionDetails)console.log('ERR',r.exceptionDetails.exception?.description);return r.result?.value};
await cmd('Runtime.enable');await cmd('Page.navigate',{url});for(let i=0;i<60;i++){await sleep(300);if(await js("typeof game")==='object')break}
console.log(await js(`(()=>{const G=game,R=G.renderer,rr=R.render.bind(R);let y=0;R.render=(s,c)=>{if(c.isPerspectiveCamera)y=c.position.y};window.requestAnimationFrame=()=>0;const out=[];
for(const mode of ['rush','law','invincible'])for(const key of ['motorbike','car','bus','bicycle']){G.setKey(key,mode);G.start();G.jump(400,{clock:.1});let hit=0,Y=[];const h=G.sim.hurt.bind(G.sim);G.sim.hurt=(d,x,q,i,k='crash')=>{if(k==='crash')hit=1;h(d,x,q,i,k)};
 for(let f=0;f<60*90&&!hit;f++){G.sim.cars.forEach(c=>{if(f>120&&!c.hit&&c.road===G.sim.p.road&&G.sim.ds(c,G.sim.p)>0&&G.sim.ds(c,G.sim.p)<25)G.sim.p.x+=Math.sign(c.x-G.sim.p.x)*.03});G.tick(1/60);if(!hit)G.draw(1/60)}
 // stand still after the hit, so all remaining movement is shake
 for(let f=0;f<150;f++){G.draw(1/60);Y.push(y)}const span=a=>+(Math.max(...a)-Math.min(...a)).toFixed(4);out.push(mode+' '+key+(hit?' real hit':' NO HIT')+': first 0.25 s '+span(Y.slice(0,15))+' m, after 1 s '+span(Y.slice(60))+' m')}return out.join('\\n')})()`));
cmd('Browser.close');await sleep(300);process.exit(0)
