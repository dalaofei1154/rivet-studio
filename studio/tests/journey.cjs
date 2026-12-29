const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async({p,out,mode,click,ready,select,settled,shot,dialogs,url})=>{
 const scenes=[['hair','mikan','pip',2,1.60],['access','pulse','relay',1,1.35],['crown','ink','pepper',1,1.70],['portrait','sora','salt',2,1.25],['night','moon','luna',1,2.05]];
 const profile=()=>p.evaluate(()=>[P.show.scene,P.actor,P.show.voice,P.show.lang]);
 const files=path.resolve(__dirname,'../media');
 const results=[];
 const save=async name=>{
  const wait=p.waitForEvent('download');await click('save');const disk=path.join(out,name+'.rivet.json');
  await (await wait).saveAs(disk);return disk;
 };
 const reload=async()=>{assert.deepEqual(await p.evaluate(()=>attempts),[]);await p.reload();await ready()};
 const viewport=async(width,height)=>{
  await p.setViewportSize({width,height});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Check viewport '+width);
 };
 for(const [w,h] of [[1280,720],[390,844],[1440,900]]){
  await viewport(w,h);await shot('home-'+w);
 }
 // Cast from the home screen, then keep the same actor for a second script.
 const picker=p.waitForEvent('filechooser');
 await click('useImage');
 await (await picker).setFiles(path.join(files,'faces/sprout.webp'));
 await p.waitForFunction(()=>!front()&&$('photo').open);
 await p.fill('#name','My Sprout');await click('commitPhoto');
 await p.waitForFunction(()=>trialOn);await click('audition');
 const actor=await p.evaluate(()=>P.actor);
 assert.match(actor,/^user[0-9]+$/);
 assert.deepEqual(await profile(),['hair',actor,'pip','en']);
 await save('debut');
 await select('scene','crown');
 assert.deepEqual(await profile(),['crown',actor,'pip','en']);
 assert(await p.evaluate(()=>actorName()==='My Sprout'&&P.lines.every(l=>!!rec(l))));
 const second=await save('second');
 await reload();await click('enterEditor');await p.locator('#project').setInputFiles(second);
 await p.waitForFunction(()=>actorName()==='My Sprout');
 assert.deepEqual(await profile(),['crown',actor,'pip','en']);
 await reload();
 console.log('Home image import, recast, save and reopen passed.');
 for(const lang of ['en','zh','ja']){
  await p.click('[data-ui="'+lang+'"]');await settled();
  assert.equal(await p.evaluate(()=>document.documentElement.lang),lang);
  await shot(lang);
  for(const [scene,face,voice,after,gap] of scenes){
   await p.click('[data-scene="'+scene+'"]');await settled();
   assert.deepEqual(await profile(),[scene,face,voice,lang]);
   await p.waitForFunction(()=>playing&&src&&audioCtx?.state==='running'&&pos>.06);
   const stats=await p.evaluate(async()=>{
    const q=P.lines,stop=dailySpec(P.show).after;
    const v=await encodeMovie(q,true);
    return {id:dailyId(P.show),actor:P.actor,bytes:v.bytes.length,frames:v.count,after:stop,
     gap:q[stop-1].tail+q[stop].lead,
     voiced:q.every(l=>rec(l)?.pcm.some(x=>Math.abs(x)>.015)&&l.key.startsWith('data:audio/flac;base64,'))};
   });
   assert(stats.voiced);assert.equal(stats.after,after);assert.equal(stats.gap,gap);
   results.push(stats);
   if(scene==='access'||mode==='play'){
    await p.waitForFunction(()=>playing&&!$('cue').hidden);
    if(scene==='access')await shot(lang+'-cue');
    await p.waitForFunction(()=>!playing&&index===P.lines.length-1);
    await click('again');await p.waitForFunction(()=>playing&&index===0&&!!src);
   }
   await click('homeStop');
  }
  await click('enterEditor');await shot(lang+'-editor');
  assert(await p.evaluate(()=>!front()&&P.actor==='moon'&&P.lines.length===2));
  if(lang==='en'){
   assert(!/[\u4e00-\u9fff]/.test((await p.locator('main').innerText()).replaceAll('日本語','')));
   for(const [w,h] of [[1280,800],[1024,820],[390,844],[1440,900]]){
    await viewport(w,h);await shot('editor-'+w);
   }
  }
  await click('homeButton');
 }
 fs.writeFileSync(path.join(out,'cards.json'),JSON.stringify(results,null,2));
 await p.click('[data-ui="en"]');await settled();
 await click('enterEditor');
 await click('browseFaces');assert.equal(await p.locator('#faceGrid button').count(),10);
 await shot('library');await p.click('[data-face="pulse"]');
 await select('scene','access');await click('recommend');await settled();await select('lang','ja');
 assert.deepEqual(await profile(),['access','pulse','relay','ja']);
 await click('film');await p.waitForFunction(()=>document.fullscreenElement===$('stage'));
 await p.keyboard.press('Space');await p.waitForFunction(()=>playing&&duration()-pos<1.05);
 assert(await p.evaluate(()=>['caption','cue','notice'].every(id=>!$(id).getClientRects().length)));
 await shot('full');await click('stage');await p.waitForFunction(()=>playing&&pos<.5);
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.fullscreenElement&&!playing);
 await save('cast');
 await click('homeButton');await p.click('[data-ui="zh"]');await settled();
 assert.deepEqual(await profile(),['access','pulse','relay','zh']);
 await p.click('[data-ui="en"]');await settled();await click('enterEditor');
 await click('browseFaces');await p.click('[data-face="ink"]');await save('recast');
 await click('homeButton');await p.click('[data-ui="ja"]');await settled();
 assert.deepEqual(await profile(),['access','ink','relay','en']);
 await p.click('[data-ui="en"]');await settled();await click('enterEditor');
 await p.locator('#pic').setInputFiles(path.join(files,'faces/sprout.webp'));
 await p.waitForFunction(()=>$('photo').open);await shot('import');
 await p.fill('#name','My Actor');await click('commitPhoto');await p.waitForFunction(()=>trialOn);
 await click('audition');
 assert.equal(await p.evaluate(()=>actorName()),'My Actor');
 await p.fill('#words','A different line.');
 assert(await p.evaluate(()=>stale(current())&&!rec(current())));
 await select('voice','pip');assert.equal(dialogs.length,1);dialogs.pop();
 assert(await p.evaluate(()=>current().text==='A different line.'&&P.show.voice==='relay'));
 const file=path.join(files,'audio/salt/hair/en/01.flac');
 await p.locator('#audio').setInputFiles({name:'test.flac',mimeType:'audio/flac',buffer:fs.readFileSync(file)});
 await p.waitForFunction(()=>!!rec(current())&&current().spoken===undefined);
 await click('undo');assert(await p.evaluate(()=>stale(current())));await click('redo');
 const saved=await save('project');
 await reload();await click('enterEditor');await p.locator('#project').setInputFiles(saved);
 await p.waitForFunction(()=>actorName()==='My Actor');
 assert(await p.evaluate(()=>!!rec(current())&&current().text==='A different line.'));
 await click('device');await select('scope','all');await p.check('#motor');
 await click('preflight');await p.waitForFunction(()=>$('connection').textContent.includes('Preflight OK'));
 await shot('preflight');await p.keyboard.press('Escape');
 assert.deepEqual(await p.evaluate(()=>attempts),[]);
 await p.goto('about:blank');await p.goto(url+'#scene=access&voice=relay&lang=ja&face=pulse');await ready();
 assert.deepEqual(await profile(),['access','pulse','relay','ja']);
 assert(await p.evaluate(()=>!front()&&!playing&&!audioCtx));
 console.log('15 cards, localized playback, retake, full screen, editing, media, save, reopen, preflight and deep link passed.');
};
