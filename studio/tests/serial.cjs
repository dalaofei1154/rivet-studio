// Software loopback. Replace the entire serial interface before using Connect.
const assert=require('node:assert/strict');
module.exports=async({p,click,settled})=>{
 await p.click('[data-scene="crown"]');await settled();await click('enterEditor');
 await p.evaluate(()=>{
  let sink,total=0,n=0,bytes;
  const wire=window.testWire={go:0,handshakes:0,closes:0};
  const emit=s=>sink.enqueue(new TextEncoder().encode('RS2 '+s+'\n'));
  const mock={requestPort:async()=>({
   open:async o=>{if(o.baudRate!==115200)throw Error('baud')},close:async()=>{wire.closes++},
   readable:new ReadableStream({start(c){sink=c}}),
   writable:new WritableStream({write(d){
    if(total){
     if(d.length!==Math.min(2048,total-n))throw Error('block size');
     bytes.set(d,n);n+=d.length;
     if(n===total){
      if(crc32(bytes)!==wire.crc)throw Error('CRC');
      total=0;const dv=new DataView(bytes.buffer);
      wire.frames=dv.getUint16(4,true);
      const ops=[];let at=8;
      for(let i=0;i<wire.frames;i++){
       if(bytes[at+3])ops.push(bytes[at+3]);
       const spans=dv.getUint32(at+4,true);at+=8;
       for(let s=0;s<spans;s++)at+=6+2*dv.getUint16(at+4,true);
      }
      wire.ops=ops;emit('READY '+wire.frames+' '+ops.length);
     }else emit('ACK '+n);
     return;
    }
    const s=new TextDecoder().decode(d).trim();
    if(s==='RS2 HELLO'){wire.handshakes++;emit('K151 V1')}
    if(s.startsWith('RS2 LOAD')){
     total=+s.split(' ')[2];n=0;wire.crc=parseInt(s.split(' ')[3],16);bytes=new Uint8Array(total);emit('ACK 0')
    }
    if(s==='RS2 GO'){
     wire.go++;
     // Coalesce the first response with PLAYING. Split the final response.
     const text=['PLAYING',...wire.lines].map(row=>'RS2 '+row.replace('{n}',wire.frames)+'\r\n').join('');
     const data=new TextEncoder().encode(text);
     sink.enqueue(data.slice(0,-4));sink.enqueue(data.slice(-4));
    }
   }})
  })};
  Object.defineProperty(navigator,'serial',{value:mock});
  if(navigator.serial!==mock)throw Error('Mock serial unavailable');
 });
 await click('device');await p.selectOption('#scope','all');await p.check('#motor');
 const phase=key=>p.waitForFunction(k=>usbLink.phase===k,key);
 const step=(op,r=1)=>'STEP '+op+' 500 516 '+r+' 100';
 const down=[step(1),step(1)],up=[step(0),step(0)],skip='SKIP 2 LOWER_LIMIT';
 const cases=[
  ['skip',[skip,...up,'DONE {n} 1 0 1'],/Moves issued 1 · Downward tilts skipped 1 · Partial segments 0/],
  ['legacy',[...down,...up,'DONE {n} 2 0'],/Moves issued 2 · Downward tilts skipped 0 · Partial segments 0/],
  ['partial',[skip,step(0,2),'DONE {n} 1 1 1'],/Moves issued 1 · Downward tilts skipped 1 · Partial segments 1/],
  ['missing skip',[...up,'DONE {n} 1 0 1']],
  ['missing step',[skip,step(0),'DONE {n} 1 0 1']],
  ['duplicate skip',[skip,skip,...up,'DONE {n} 1 0 1']],
  ['wrong skip',['SKIP 1 LOWER_LIMIT',...up,'DONE {n} 1 0 1']],
  ['wrong order',[...up,skip,'DONE {n} 1 0 1']],
  ['wrong frames',[skip,...up,'DONE 1 1 0 1']],
  ['wrong count',[skip,...up,'DONE {n} 2 0 1']],
  ['wrong partial',[skip,...up,'DONE {n} 1 1 1']],
  ['legacy missing',[...down,'DONE {n} 2 0']],
  ['silent',['DONE {n} 0 0'],/Moves issued 0 · Downward tilts skipped 0 · Partial segments 0/],
  ['zh',[skip,...up,'DONE {n} 1 0 1'],/实发动作 1 次 · 跳过低头 1 次 · 部分行程 0 段/],
  ['ja',[skip,...up,'DONE {n} 1 0 1'],/動作指令 1 回 · 下向きの省略 1 回 · 部分動作 0 区間/],
  ['stop',['STOPPED 0 0 0'],/Device stopped/],
  ['error',['ERROR FEEDBACK 0 0 0'],/Stopped or rejected/]
 ];
 await click('connect');await phase('idle');
 for(const [i,[name,lines,pattern]] of cases.entries()){
  if(name==='error'){await click('connect');await phase('idle')}
  await p.evaluate(([name,lines])=>{testWire.lines=lines;localize(['zh','ja'].includes(name)?name:'en')},[name,lines]);
  await p.setChecked('#motor',name!=='silent');
  await click('preload');await phase('ready');
  assert.deepEqual(await p.evaluate(()=>testWire.ops),name==='silent'?[]:[2,1]);
  assert.equal(await p.evaluate(()=>testWire.go),i);
  await click('go');await phase(['stop','error'].includes(name)?'off':'idle');
  const message=await p.innerText('#connection');
  const record=(await p.textContent('#usb details pre')).split('\n')[0];
  if(pattern&&!['stop','error'].includes(name)){
   assert.match(record,pattern,name+' · '+record);
   assert.equal(await p.getAttribute('#connection','data-result'),'done');
   if(name==='zh')assert.match(message,/收到抬头的动作反馈。\n机头已到下限，跳过了 1 次低头。/);
   if(name==='ja')assert.match(message,/上向きの動作応答.*\n下限/);
   if(name==='partial')assert.match(message,/Partial segments: 1/);
  }else{
   assert.match(message,pattern||/incomplete receipt/,name+' · '+message);
   assert.doesNotMatch(message,/finished|已播完|再生終了/);
  }
  if(pattern)assert.doesNotMatch(message,/incomplete|不完整|不完全/);
 }
 assert.deepEqual(await p.evaluate(()=>[testWire.handshakes,testWire.closes]),[2,2]);
 console.log(cases.length,'mock RS2 cases passed');
};
