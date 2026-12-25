import http from 'http';import fs from 'fs';import path from 'path';import {spawn,execFileSync} from 'child_process';import {chromium} from 'playwright-core';
const A=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
const root=import.meta.dirname,mime={'.html':'text/html','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.ttf':'font/ttf'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');
await new Promise(r=>srv.once('listening',r));const url=`http://127.0.0.1:${srv.address().port}/index.html`;
const pw=path.join(process.env.HOME,'Library/Caches/ms-playwright'),exe=fs.readdirSync(pw).filter(d=>/^chromium-\d+$/.test(d)).sort().reverse().map(d=>path.join(pw,d,'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')).find(f=>fs.existsSync(f));
const b=await chromium.launch({executablePath:process.env.CHROME||exe,headless:true,args:['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--force-color-profile=srgb','--hide-scrollbars']});
const W=+(A.workers||1),fps=+(A.fps||60),smp=+(A.samples||8),scale=+(A.scale||1);
async function open(){const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:scale});p.on('console',m=>console.log('[page]',m.text()));p.on('pageerror',e=>console.log('[error]',e.message));await p.goto(url+`?s=${smp}&fps=${fps}`);await p.waitForFunction('window.ready===true',null,{timeout:120000});return p}
const t0=Date.now();
if(A.at){const p=await open(),dir=A.dir||'out/stills';fs.mkdirSync(dir,{recursive:true});for(const t of A.at.split(',')){await p.evaluate(t=>window.seek(t),+t);await p.screenshot({path:`${dir}/${(+t).toFixed(2).padStart(5,'0')}.jpg`,type:'jpeg',quality:92})}console.log('stills',(Date.now()-t0)/1000)}
else{const from=+(A.from||0),to=+(A.to||54.4),N=Math.round((to-from)*fps),dir=A.dir||'out/frames';fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});let n=0,done=0;
  await Promise.all([...Array(W)].map(async()=>{const p=await open();while(n<N){const i=n++;await p.evaluate(t=>window.seek(t),from+i/fps);await p.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:96});if(++done%240===0)console.log(done,'/',N,((Date.now()-t0)/1000).toFixed(0)+'s')}}));
  console.log('frames',N,(Date.now()-t0)/1000)}
await b.close();srv.close();
