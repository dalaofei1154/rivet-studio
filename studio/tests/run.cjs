// Offline UI tests. Supply an HTML file and a disposable directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const input=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const mode=process.argv[4]||'all';
fs.mkdirSync(out,{recursive:true});
const pagePath=path.join(out,'detached.html');
fs.copyFileSync(input,pagePath);
const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(pagePath)).digest('hex');
console.log(mode,hash);
const url=pathToFileURL(pagePath).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-networking','--disable-extensions','--disable-sync','--disable-component-update']});
 try{
 const p=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1440,height:900}});
 p.setDefaultTimeout(14000);
 const errors=[],dialogs=[],requests=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))});
 p.on('dialog',d=>{if(d.type()==='beforeunload')return d.accept();dialogs.push(d.message());return d.dismiss()});
 p.on('request',r=>{if(r.url().split('#')[0]!==url&&!/^(data|blob):/.test(r.url()))requests.push(r.url().slice(0,70))});
 await p.addInitScript(()=>{
  window.attempts=[];
  for(const [obj,k] of [[navigator.mediaDevices,'getUserMedia'],[navigator.serial,'requestPort'],[navigator.serial,'getPorts']]){
   if(obj)Object.defineProperty(obj,k,{value(){attempts.push(k);throw Error('Hardware disabled for tests')}});
  }
 });
 const ready=()=>p.waitForSelector('body[data-ready=yes]'),click=id=>p.click('#'+id);
 const settled=()=>p.waitForFunction(()=>!dailyPending);
 const select=async(id,v)=>{await p.selectOption('#'+id,v);await settled()};
 const shot=name=>p.screenshot({path:path.join(out,name+'.png')});
 await p.goto(url);await ready();await shot('start');
 assert(await p.evaluate(()=>front()&&P.actor==='mikan'&&!playing&&!audioCtx));
 if(mode==='all'||mode==='cast'){
  const roles=await require('./cast.cjs')({p,click});
  fs.writeFileSync(path.join(out,'cast.json'),JSON.stringify(roles,null,2));
  assert.deepEqual(await p.evaluate(()=>attempts),[]);
  await p.reload();await ready();
 }
 if(mode==='all'||mode==='matrix'){
  await click('enterEditor');await click('browseFaces');await p.click('[data-face=pilot]');
  const matrix=await require('./matrix.cjs')(p,select,click,settled);
  assert.equal(matrix.length,240);
  assert.deepEqual(await p.evaluate(()=>attempts),[]);
  fs.writeFileSync(path.join(out,'matrix.json'),JSON.stringify(matrix,null,2));
  await p.reload();await ready();
 }
 if(mode==='all'||mode==='serial'){
  await require('./serial.cjs')({p,click,settled});
  assert.deepEqual(await p.evaluate(()=>attempts),[]);
  await p.reload();await ready();
 }
 if(!['matrix','serial','cast'].includes(mode)){
  await require('./journey.cjs')({p,out,mode,click,ready,select,settled,shot,dialogs,url});
 }
 assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);assert.deepEqual(dialogs,[]);
 assert.deepEqual(await p.evaluate(()=>attempts),[]);
 console.log('Passed. No external requests or hardware.');
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.message).slice(0,550),String(e.stack).split('\n').slice(-4));process.exitCode=1});
