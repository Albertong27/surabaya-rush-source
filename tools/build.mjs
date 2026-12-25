import {build} from 'esbuild';import fs from 'node:fs';import {createHash} from 'node:crypto';
// node tools/build.mjs         -> game/: the published game, with the realistic look (pictures come from sample/art)
// node tools/build.mjs sample  -> sample/: the same look as a separate page, with its own scores and no offline play
// node tools/build.mjs drawn   -> game/: the older drawn look, without pictures
const SAMPLE=process.argv[2]==='sample',REAL=process.argv[2]!=='drawn',G=SAMPLE?'sample/':'game/';
await build({define:{__REAL__:String(REAL),__SAMPLE__:String(SAMPLE)},plugins:REAL?[]:[{name:'no-sample',setup(b){b.onLoad({filter:/[\\/]src[\\/]real(-marks)?\.js$/},()=>({contents:'export const picCerutu=0,picSinga=0,picJavasche=0,picJmp=0,picOffice=0,picSiola=0,picBg=0,picGate=0,picTunjunganPlaza=0,picPlazaSurabaya=0,picGrandCity=0,picGubeng=0,picMark=0,surfaces=0,groundLook=0,inStreet=0,kerbSpot=0,cleared=0,buildReal=0,makeReal=0,dressReal=0,face=0,ready=0,rowWalls=0,addRows=0,picInternatio=0,picTugu=0;'}))}}],entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2020',outfile:G+'app.js',legalComments:'eof'});
for(const f of['index.html','manifest.webmanifest'])fs.copyFileSync('src/'+f,G+f);
if(SAMPLE)for(const n of[180,192,512])fs.copyFileSync(`game/icon-${n}.png`,`sample/icon-${n}.png`);
if(SAMPLE){const e=(f,g)=>fs.writeFileSync(G+f,g(fs.readFileSync(G+f,'utf8')));e('index.html',t=>t.replace(/<title>[^<]*<\/title>/,'<title>Surabaya Rush sample</title><meta name="robots" content="noindex">'));e('manifest.webmanifest',t=>t.replaceAll('"Surabaya Rush"','"Surabaya Rush sample"'))}
const h=createHash('sha1');for(const f of['app.js','index.html','manifest.webmanifest','icon-512.png'])h.update(fs.readFileSync(G+f));
if(!SAMPLE){fs.rmSync('game/art',{recursive:true,force:true});const art=REAL?fs.readdirSync('sample/art').filter(f=>f.endsWith('.webp')).sort():[];if(REAL)fs.mkdirSync('game/art');
 for(const f of art){fs.copyFileSync('sample/art/'+f,'game/art/'+f);h.update(f).update(fs.readFileSync('sample/art/'+f))}
 const sw=fs.readFileSync('src/sw.js','utf8').replace("'__VERSION__'",`'${h.digest('hex').slice(0,10)}'`).replace("'__ART__'",`'${art.map(f=>'art/'+f).join(' ')}'`);fs.writeFileSync('game/sw.js',sw)}
console.log('app.js',(fs.statSync(G+'app.js').size/1024).toFixed(0)+' KB');
