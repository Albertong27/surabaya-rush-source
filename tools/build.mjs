import {build} from 'esbuild';import fs from 'node:fs';import {createHash} from 'node:crypto';
await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2020',outfile:'game/app.js',legalComments:'eof'});
for(const f of['index.html','manifest.webmanifest'])fs.copyFileSync('src/'+f,'game/'+f);
const h=createHash('sha1');for(const f of['app.js','index.html','manifest.webmanifest','icon-512.png'])h.update(fs.readFileSync('game/'+f));
fs.writeFileSync('game/sw.js',fs.readFileSync('src/sw.js','utf8').replace('__VERSION__',h.digest('hex').slice(0,10)));
console.log('app.js',(fs.statSync('game/app.js').size/1024).toFixed(0)+' KB');
