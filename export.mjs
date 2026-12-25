// node export.mjs [--fps=30] [--at=1,2]   writes out/x/ for blender_render.py
import http from 'http';import fs from 'fs';import path from 'path';import {chromium} from 'playwright-core';
const A=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('='))),root=import.meta.dirname,out=path.join(root,'out/x'),fps=+(A.fps||30),mime={'.html':'text/html','.js':'text/javascript','.svg':'image/svg+xml','.ttf':'font/ttf'};
fs.rmSync(path.join(out,'fx'),{recursive:true,force:true});fs.rmSync(path.join(out,'black.jpg'),{force:true});
for(const d of['f','bg','draw','text','fx'])fs.mkdirSync(path.join(out,d),{recursive:true});
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(q.method==='POST'&&/^\/save\/[\w./]+$/.test(u)&&!u.includes('..')){const c=[];q.on('data',b=>c.push(b)).on('end',()=>{fs.writeFileSync(path.join(out,u.slice(6)),Buffer.concat(c));r.end('ok')});return}const f=path.join(root,u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));
const pw=path.join(process.env.HOME,'Library/Caches/ms-playwright'),exe=fs.readdirSync(pw).filter(d=>/^chromium-\d+$/.test(d)).sort().reverse().map(d=>path.join(pw,d,'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')).find(f=>fs.existsSync(f));
const b=await chromium.launch({executablePath:exe,headless:true,args:['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--force-color-profile=srgb','--hide-scrollbars']}),p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('[error]',e.message));p.on('console',m=>console.log('[page]',m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s=1&x=1`);await p.waitForFunction('window.ready===true',null,{timeout:120000});console.log('objects',await p.evaluate(()=>window.xstatic()));
const N=Math.round(54.4*fps),L=A.at?[...new Set(A.at.split(',').flatMap(t=>{const f=Math.round(t*fps);return[f-1,f,f+1]}))].filter(f=>f>=0):[...Array(N+1).keys()],t0=Date.now();
await p.addStyleTag({content:'html,body{background:transparent!important}'});
for(const f of L){await p.evaluate(([f,t])=>window.xframe(f,t),[f,f/fps]);
  await p.evaluate(()=>{document.getElementById('gl').style.display='none'});await p.screenshot({path:`${out}/text/${f}.png`,omitBackground:true});
  if(await p.evaluate(t=>window.xfx(t),f/fps)){await p.evaluate(()=>{document.getElementById('gl').style.display='block';document.getElementById('texts').style.display='none'});await p.screenshot({path:`${out}/fx/${f}.jpg`,type:'jpeg',quality:92});await p.evaluate(()=>{document.getElementById('texts').style.display='block'})}
  if(f%200===0)console.log(f,((Date.now()-t0)/1000).toFixed(0)+'s')}
console.log('done',(Date.now()-t0)/1000);await b.close();srv.close();
