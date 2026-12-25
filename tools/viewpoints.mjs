import fs from 'node:fs';import {makeTrack} from '../src/track.js';const t=makeTrack(JSON.parse(fs.readFileSync('src/map.json')));
const real={'Hotel Majapahit':[-7.25987,112.74014,110],Grahadi:[-7.26296,112.74337,693],'Balai Pemuda':[-7.26393,112.74529,905],Monkasel:[-7.26548,112.75031,2343],'Bambu Runcing':[-7.26774,112.74441,3205],'Tunjungan Plaza':[-7.2624,112.7393,5130]};
const f=(la,lo,h)=>`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la.toFixed(6)},${lo.toFixed(6)}&heading=${Math.round((h+360)%360)}&pitch=8&fov=90`;
for(const k in real){const[la,lo,s]=real[k],q=t.pose(s),A=-7.2645-q.z/110600,B=112.742+q.x/110430;console.log(k,f(A,B,Math.atan2((lo-B)*.992,la-A)*180/Math.PI))}
for(const[k,s]of[['Tunjungan shops',6850],['Junction Pemuda',2820],['Embong Malang',5700]]){const q=t.pose(s);console.log(k,f(-7.2645-q.z/110600,112.742+q.x/110430,Math.atan2(q.fx,-q.fz)*180/Math.PI+(s===6850?-25:0)))}
