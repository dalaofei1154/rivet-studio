// Offline browser exercise. All serial responses are deterministic host substitutes.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'), path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-networking','--disable-extensions','--disable-sync','--disable-component-update']});
 try {
 const p=await b.newPage({offline:true,viewport:{width:1280,height:830}});
 p.setDefaultTimeout(8500);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))errors.push('remote')});
 await p.addInitScript(()=>{
   const rec=window.recTrial={hello:0,mode:'ok',closed:0,opened:0,log:[],requests:0,go:0,actions:[],cancel:true};
   const mock={requestPort:async()=>{
    rec.requests++;
    if(rec.cancel){rec.cancel=false;throw new DOMException('unselected','NotFoundError')}
    let ctrl,size=0,n=0,arr,frames;
    function emit(s){ctrl.enqueue(new TextEncoder().encode('RS2 '+s+'\n'))}
    return {
     open:async()=>{rec.opened++},close:async()=>{rec.closed++},
     readable:new ReadableStream({start(c){ctrl=c}}),
     writable:new WritableStream({write(d){
      if(size){
       arr.set(d,n);n+=d.length;
       if(n<size){emit('ACK '+n);return}
       const dv=new DataView(arr.buffer);
       frames=dv.getUint16(4,true);let a=8,k=0;
       for(let j=0;j<frames;j++){
        if(arr[a+3])k++;
        let runs=dv.getUint32(a+4,true);a+=8;
        for(let s=0;s<runs;s++)a+=6+2*dv.getUint16(a+4,true);
       }
       if(n!==size||crc32(arr)!==rec.crc)throw Error('bad upload');
       if(rec.mode.startsWith('d3')||rec.mode==='d4')emit('CHECK D3');
       if(rec.mode==='d4')emit('CHECK D4');rec.actions.push(k);size=0;emit('READY '+frames+' '+k);return
      }
      let cmd=new TextDecoder().decode(d).trim();rec.log.push(cmd.split(' ')[1]);
      if(cmd==='RS2 HELLO'){
       rec.hello++;
       if(rec.awaitIdle&&rec.mode==='timeout')return;
       if(rec.awaitIdle&&rec.mode==='busy'){emit('ERROR BUSY');return}
       if(rec.awaitIdle&&rec.mode==='late'){setTimeout(()=>{try{emit('K151 V1')}catch{}},900);return}
       rec.awaitIdle=false;emit('K151 V1')
      }else if(cmd==='RS2 STOP'&&rec.mode==='oldCustom'){
       emit('STOPPED 57 1 3')
      }else if(cmd.startsWith('RS2 LOAD')){
       n=0;size=+cmd.split(' ')[2];arr=new Uint8Array(size);rec.crc=parseInt(cmd.split(' ')[3],16);emit('ACK 0')
      }else if(cmd==='RS2 GO ACT 30 10 14'||cmd==='RS2 GO WIDE'||cmd==='RS2 GO HOME'){
       rec.go++;rec.profile=cmd;emit('CHECK HOME 412 430 '+(rec.mode==='d3miss'?'412 3':'428 1'));emit('CHECK START -2 0 0');emit('PLAYING');
       if(rec.mode==='d3miss'){emit('SKIP 6 AXIS_REST');emit('SKIP 2 LOWER_LIMIT');emit('DONE '+frames+' 0 0 2')}
       else{emit('STEP 5 428 450 1 32');emit('STEP 5 450 409 1 40');emit('STEP 5 409 409 3 135');emit('SKIP 2 LOWER_LIMIT');emit('DONE '+frames+' 1 1 1')}
      }else if(cmd==='RS2 GO'){
       rec.go++;
       if(rec.mode==='ok'){emit('PLAYING');emit('DONE '+frames+' 0 0')}
       else if(rec.mode==='startD2'){emit('CHECK START -25 0 -24');emit('PLAYING');emit('STEP 5 475 491 1 32');emit('STEP 5 491 460 1 40');emit('STEP 5 460 476 1 38');emit('SKIP 2 LOWER_LIMIT');emit('DONE '+frames+' 1 0 1')}
       else if(rec.mode==='shortShake'){emit('CHECK START -25 -1 -24');emit('PLAYING');emit('STEP 5 475 483 9 32');emit('STEP 5 483 467 9 40');emit('STEP 5 467 470 2 38');emit('SKIP 2 LOWER_LIMIT');emit('DONE '+frames+' 1 3 1')}
       else if(rec.mode==='mixed'){emit('PLAYING');emit('ERROR POSE 0 0 0')}
       else if(rec.mode==='nonzero'){emit('ERROR POSE 1 0 0')}
       else if(rec.mode==='power'){emit('ERROR POWER 0 0 0')}
       else {
        rec.awaitIdle=true;
        if(rec.mode.startsWith('CHECK '))emit(rec.mode);
        emit('ERROR POSE 0 0 0')
       }
      }
     }})
    }
   }};
   Object.defineProperty(navigator,'serial',{value:mock});
 });
 if(!process.argv[2]) throw Error('Supply the path to Studio.html');
 const url=pathToFileURL(path.resolve(process.argv[2])).href+'#scene=hair&voice=pip&lang=zh&face=mikan';
 await p.goto(url);await p.waitForSelector('body[data-ready=yes]');
 const click=id=>p.click('#'+id);
 const phase=k=>p.waitForFunction(v=>usbLink.phase===v,k);
 const state=()=>p.evaluate(()=>recTrial);
 const msg=()=>p.innerText('#connection');
 const go=async(mode,head)=>{
  await p.evaluate(m=>{recTrial.mode=m;recTrial.awaitIdle=false},mode);
  await p.setChecked('#motor',head);await click('preload');await phase('ready');await click('go')
 };
 const connect=async()=>{await p.evaluate(()=>{recTrial.awaitIdle=false});await click('connect');await phase('idle')};
 await click('device');await p.selectOption('#scope','all');
 await click('connect');await phase('off');assert.match(await msg(),/没有选中串口/);
 await connect();
 {
  for(let i=0;i<3;i++){
   await go('startD2',true);await phase('idle');
   assert((await msg()).startsWith('第 '+(i+1)+' 场已播完 · USB 仍连接'));
   assert.match(await msg(),/收到摇头的动作反馈。\n机头已到下限，跳过了 1 次低头。/);
   assert.equal(await p.innerText('#usb summary'),'最近三次开演记录');
   assert.match(await p.textContent('#usb details pre'),/X -25 \/ Y 0 \/ ref -24/);
   assert.equal((await state()).closed,0);
  }
  assert.equal(await p.locator('#usb details pre').evaluate(el=>el.textContent.split('\n').length),3)
  await go('shortShake',true);await phase('idle');
  assert.match(await msg(),/收到摇头的动作反馈。有 3 段动作没有走完。\n机头已到下限，跳过了 1 次低头。/);
  const latest=(await p.textContent('#usb details pre')).split('\n');
  assert.equal(latest.length,3);
  assert.match(latest[0],/^#4 .*部分行程 3 段.*475→483.*467→470/);
  assert.match(latest[2],/^#2 /);
 }
 await go('d3miss',true);await phase('idle');
 assert.equal((await state()).profile,'RS2 GO HOME');assert.match(await msg(),/动作未完成/);
 assert.match(await p.textContent('#poseSummary'),/412→412.*未到位/);
 await p.selectOption('#yawMode','WIDE');
 await go('d3',true);await phase('idle');assert.equal((await state()).profile,'RS2 GO WIDE');
 assert.match(await msg(),/动作未完成/);
 assert.match(await p.textContent('#usb details pre'),/409→409.*412→428/);
 await p.selectOption('#yawMode','ACT');
 await p.fill('#turnDeg','129');
 await click('preload');await phase('idle');assert.match(await msg(),/128/);
 await p.fill('#turnDeg','30');await p.fill('#shakeDeg','10');
 await go('d4',true);await phase('idle');
 assert.equal((await state()).profile,'RS2 GO ACT 30 10 14');
 assert.match(await msg(),/动作未完成/);
 const pre=await state();
 await p.evaluate(()=>recTrial.mode='oldCustom');
 await click('preload');await phase('idle');
 assert.match(await msg(),/已取消预装.*D4.1/);
 assert.deepEqual((await state()).log.slice(pre.log.length),['LOAD','STOP','HELLO']);
 assert.equal((await state()).closed,0);assert(await p.isDisabled('#go'));
 await p.selectOption('#yawMode','HOME');
 for(const head of [true,false]){
  const before=await state();
  await go('pose',head);await phase('idle');
  assert.match(await msg(),head?/USB 仍连接.*已取消头动/:/没有动作指令/);
  assert.equal(await p.isChecked('#motor'),false);assert(await p.isDisabled('#go'));assert(await p.isEnabled('#preload'));
  const r=await state();
  assert.deepEqual(r.log.slice(before.log.length),['LOAD','GO','HELLO']);
  assert.equal(r.closed,0);assert.equal(r.opened,1);assert.equal(r.actions.at(-1),head?2:0);
  assert.match(await p.innerText('#poseSummary'),/0 帧，发起 0 个动作/);
  await go('ok',false);await phase('idle');assert.match(await msg(),/场已播完/);
  assert.doesNotMatch(await msg(),/动作反馈|跳过/);
  assert.equal((await state()).opened,1);
 }
 for(const [mode,pattern] of [
   ['CHECK OFFSET 0 -3',/起始位置超出范围.*0 \/ -3/],
   ['CHECK CAL',/未读到有效的原厂校准/],
   ['CHECK ARM 2 2 0 0 56 0 0 0 51 21 0 0 9 0 56 0 50 0 51 21 0 0',/俯仰轴 静止检查未通过/],
   ['CHECK TOUCH_AFTER',/开场检测到触屏/],
   ['pose',/发起 0 个动作。$/]
 ]){
   await go(mode,true);await phase('idle');
   assert.match(await p.innerText('#poseSummary'),pattern);
   assert.equal((await state()).closed,0);
 }
 for(const mode of ['busy','power','nonzero','mixed','late','timeout']){
  if(mode!=='busy')await connect();
  const r=await state();
  await go(mode,true);
  if(mode==='late'){await phase('checking');await click('disconnect')}
  await phase('off');
  const after=await state();
  assert.equal(after.go,r.go+1);assert.equal(after.closed,r.closed+1);
  assert.equal(after.hello-r.hello,['busy','late','timeout'].includes(mode)?1:0);
  assert(await p.isDisabled('#go'));
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: cancellation, POSE with and without motion, same-port manual replays, no auto-GO, bad state, power, counts, mid-play, delayed response, timeout. No hardware.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
