// RS2 only. Connecting, loading and starting are separate, explicit user actions.
function crc32(a){let c=-1;for(let x of a){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (~c)>>>0}
async function encodeMovie(lines,includeMoves,onProgress=()=>{}){
 const cap=4*1024*1024,buf=new Uint8Array(cap),dv=new DataView(buf.buffer);
 let desc=[],durationMs=0;
 for(let l of lines){const start=durationMs;durationMs+=Math.round(1000*lengthOf(l));desc.push({start,l})}
 let count=Math.ceil(durationMs/100),pos=8;
 if(count>400)throw Error(tr('超过 40 秒，请改选当前一句，或缩短录音。'));
 const movesAt=new Uint8Array(count);let last=-20,nMoves=0;
 if(includeMoves)for(const {start,l} of desc)for(const b of l.beats)if(b.op){
  const j=Math.round((start+1000*(b.t*lengthOf(l)+b.lag))/100);
  if(j-last<20||j+18>count)throw Error(tr('头部动作需相隔至少 2 秒，最后一个动作后留 1.8 秒。请调时机、增加结尾留白或取消头部动作。'));
  last=j;movesAt[j]=b.op;++nMoves
 }
 dv.setUint32(0,0x32535652,true);dv.setUint16(4,count,true);dv.setUint16(6,includeMoves?1:0,true);
 const g=canvas(320,240).getContext('2d',{willReadFrequently:true}),prev=new Uint16Array(76800),frame=new Uint16Array(76800);
 function room(n){if(pos+n+count*3200>cap)throw Error(tr('演出大于 4 MiB，请用单句模式或缩短录音。'))}
 let ix=0;
 for(let j=0;j<count;j++){
  const ms=j*100;while(ix+1<desc.length&&desc[ix+1].start<=ms)++ix;
  const {start,l}=desc[ix],v=pose(l,(ms-start)/1000);portrait(g,v.a);
  const pixels=g.getImageData(0,0,320,240).data;
  for(let i=0;i<76800;i++)frame[i]=((pixels[i*4]&248)<<8)|((pixels[i*4+1]&252)<<3)|(pixels[i*4+2]>>3);
  room(8);buf.set(v.color.map(x=>Math.round(x*152/255)),pos);buf[pos+3]=movesAt[j];const base=pos+4;pos+=8;
  let runs=0,i=0;
  while(i<76800){
   if(j&&prev[i]===frame[i]){i++;continue}
   const a=i++;let end=i;
   while(i<76800&&i-a<65000&&i-end<6){if(!j||prev[i]!==frame[i])end=i+1;i++}
   const n=end-a;room(6+n*2);dv.setUint32(pos,a,true);dv.setUint16(pos+4,n,true);pos+=6;
   for(let k=a;k<end;k++,pos+=2)dv.setUint16(pos,frame[k],true);
   ++runs
  }
  dv.setUint32(base,runs,true);prev.set(frame);
  if(j%8===0){onProgress(j/count);await new Promise(r=>setTimeout(r,0))}
 }
 const end=pos+count*3200;
 for(let {start,l} of desc){
  const a=rec(l);if(!a)continue;
  let k=pos+Math.round((start+l.lead*1000)*16)*2;
  for(let v of a.pcm){if(k>=end)break;dv.setInt16(k,Math.round(clamp(v,-1,1)*32767),true);k+=2}
 }
 const bytes=buf.slice(0,end);return {bytes,crc:crc32(bytes),count,nMoves,movesAt,plan:Array.from(movesAt).filter(Boolean)}
}
const usbLink=(()=>{
 const dlg=$('usb'),log=$('connection'),encoder=new TextEncoder();
 let port,reader,writer,token=0,phase='off',timer,wait=null,info,dead,receipts=[];
 let startTime=0,take=0,detail='';
 function explainPose(line){
  if(/^RS2 CHECK TOUCH_(BEFORE|AFTER)$/.test(line))
   return local('Touch screen triggered','开场检测到触屏','タッチ検出')+' · '+line.slice(10);
  if(line==='RS2 CHECK CAL')
   return local('Calibration unavailable','未读到有效的原厂校准','校正データが無効です');
  if(/^RS2 CHECK OFFSET -?\d{1,4} -?\d{1,4}$/.test(line))
   return local('Start outside range. Yaw / pitch offsets (ticks)','起始位置超出范围。左右轴和俯仰轴偏差（编码格）','開始位置が範囲外。左右・上下の差（目盛）')+' '+line.split(' ').slice(3).join(' / ');
  if(!/^RS2 CHECK ARM( -?\d{1,6}){22}$/.test(line))return '';
  const data=line.split(' ').slice(3).map(Number),index=data[1],offset=index===1?2:12;
  const reason=index===1||index===2?data[offset]:0;
  let text=local('Servo startup check','舵机启动检查','サーボ起動確認');
  if(reason===9)text=local('Stationary check failed','静止检查未通过','静止未確認');
  if(reason===1)text=local('No valid servo reply','舵机通信读数无效','サーボ応答不良');
  if(reason===7)text=local('Voltage, temperature or load','电压、温度或负载异常','電圧・温度・負荷異常');
  if(reason===8)text=local('Torque still enabled','扭矩未释放','トルク未解除');
  if(reason===10)text=local('Axis outside range','轴位置超出范围','軸が範囲外');
  const axis=index===1?local('Yaw','左右轴','左右軸'):index===2?local('Pitch','俯仰轴','上下軸'):'';
  return axis+' '+text+' · '+line.slice(10)
 }
 const note=document.createElement('p');
 note.hidden=true;note.id='poseSummary';
 $('transfer').after(note);
 const takes=document.createElement('details'),history=document.createElement('pre'),summary=document.createElement('summary');
 function labelHistory(){
  summary.textContent=local('Last three takes','最近三次开演记录','直近3回の再生記録');
 }
 history.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px';
 takes.append(summary,history);takes.hidden=true;note.after(takes);
 const rows=[];
 function profile(info){
  if($('yawMode').value!=='ACT'||!info.plan.some(op=>op>=3))return;
  const inputs=['turnDeg','shakeDeg','nodDeg'].map($);
  if(inputs.some(x=>!x.value||!x.validity.valid))throw Error(local(
   'Turn 5–128°, shake 5–30°, nod 5–20°. Use whole degrees.',
   '请填整数角度。侧转 5–128°，摇头 5–30°，点头 5–20°。','整数で横向き5–128°、首振り5–30°、うなずき5–20°。'));
  const [turn,shake,nod]=inputs.map(x=>Number(x.value));
  let next=info.count;
  for(let j=next-1;j>=0;--j){
   const op=info.movesAt[j];if(!op)continue;
   const deg=op===6?shake:op===5?nod:op>=3?turn:5;
   const ms=Math.ceil(Math.floor(deg*16/5)*(op===6?4:2)*1300/160)+(op===6?700:600);
   if((next-j)*100<ms){
    const secs=(Math.ceil(ms/100)/10).toFixed(1);
    throw Error(local('Allow '+secs+' s for this move and return, or reduce the angle.',
     '这个动作和回程需要 '+secs+' 秒。增加留白，或调小角度。','戻りを含め '+secs+' 秒必要です。時間を延ばすか角度を下げてください。'));
   }
   next=j;
  }
  return 'GO ACT '+[turn,shake,nod].join(' ');
 }
 function angles(){$('angles').hidden=$('yawMode').value!=='ACT'}
 $('yawMode').onchange=angles;
 let lastStart='',alignment='';
 $('motor').addEventListener('change',()=>{$('yawBox').hidden=!$('motor').checked});
 function remember(result){
  labelHistory();
  rows.unshift('#'+take+' '+result+(lastStart?' · '+lastStart:''));
  rows.length=Math.min(rows.length,3);
  history.textContent=rows.join('\n');takes.hidden=false
 }
 function state(key,msg){
  phase=key;log.textContent=msg;delete log.dataset.result;
  $('preflight').disabled=!['off','idle'].includes(phase);$('connect').disabled=phase!=='off';$('disconnect').disabled=!port;
  $('yawBox').hidden=!$('motor').checked;
  angles();
  for(const id of ['turnDeg','shakeDeg','nodDeg'])$(id).disabled=!['off','idle'].includes(key);
  $('yawMode').disabled=$('scope').disabled=$('motor').disabled=!['off','idle'].includes(key);
  $('preload').disabled=phase!=='idle';$('go').disabled=phase!=='ready';
  $('abort').disabled=!['encode','sending','ready','starting','playing'].includes(key);
  $('device').lastChild.textContent=phase==='off'?tr('连接机身'):tr('机身 · ')+({idle:tr('已连'),ready:tr('就绪'),playing:tr('演出中')}[key]||tr('通信中'))
 }
 const out=t=>writer.write(encoder.encode('RS2 '+t+'\n'));
 function clear(){clearInterval(timer);clearTimeout(dead);if(wait){const old=wait;wait=null;old.reject(Error(tr('通信已结束')))}}
 async function disconnect(msg=tr('已断开')){
  ++token;clear();info=null;receipts=[];
  const p=port,r=reader,w=writer,stopNow=['playing','starting','ready'].includes(phase);
  port=reader=writer=null;state('closing',tr('正在断开…'));
  if(w){if(stopNow)try{await w.write(encoder.encode('RS2 STOP\n'))}catch{}try{w.releaseLock()}catch{}}
  if(r){try{await r.cancel();r.releaseLock()}catch{}}
  if(p)try{await p.close()}catch{}
  $('transfer').value=0;state('off',msg)
 }
 // V1 clears the clip and goes idle before emitting this exact pre-play error.
 // Invalidate GO first. Never re-upload or send a second GO on the user's behalf.
 async function checkIdleAfterPose(){
  const moves=info.nMoves,ms=Math.round(performance.now()-startTime);
  remember('POSE '+ms+' ms '+detail);
  const id=++token;clear();info=null;receipts=[];$('transfer').value=0;
  $('motor').checked=false;
  note.hidden=false;
  note.textContent=local(
   'Take '+take+' · POSE before playback · '+ms+' ms · '+moves+' planned moves · 0 frames, 0 moves started.',
   '第 '+take+' 次 · 开场检查 POSE · '+ms+' 毫秒 · 原定 '+moves+' 个动作 · 播放 0 帧，发起 0 个动作。',
   'テイク '+take+' · 開始前の POSE · '+ms+' ms · 動作予定 '+moves+' 回 · 0 フレーム、動作開始 0 回。')+
   (detail?' '+detail:'');
  state('checking',local('Checking the player…','正在确认机身是否空闲…','本体の待機状態を確認中…'));
  try{
   await ack('HELLO','RS2 K151 V1');
   if(id!==token||phase!=='checking')return;
   state('idle',moves?local(
    'USB connected. Check that the screen is clear and the head is still. Head motion is now off. To play without motion, preload again and press Start.',
    'USB 仍连接。请确认没碰屏幕，机头已停稳。已取消头动，可重新预装，再点「开始演出」播放声画和灯光。',
    'USB 接続中。画面に触れず、頭の静止を確認してください。頭の動作をオフにしました。再転送してから開始できます。'):
    local('USB connected. No motion was requested. Check the touch screen before preloading again.',
    'USB 仍连接。本次没有动作指令，请先检查触屏是否有接触，再重新预装。',
    'USB 接続中。動作指令はありません。画面に触れていないか確認してから再転送してください。'));
  }catch(e){
   if(id===token)disconnect(local('POSE. Idle check failed. USB disconnected.','开场检查未通过，未确认机身空闲，已断开 USB。','待機状態を確認できないため USB を切断しました。'))
  }
 }
 function receive(s){
  if(!s.startsWith('RS2 '))return;
  if(phase==='sending'&&info&&s==='RS2 CHECK D4'){info.d4=true;return}
  if(phase==='sending'&&info&&s==='RS2 CHECK D3'){info.d3=true;return}
  if(phase==='starting'&&info&&/^RS2 CHECK HOME( [0-9]{1,4}){3} [1234]$/.test(s)){
   const [from,goal,to,why]=s.slice(15).split(' ').map(Number);
   info.homeMiss=why===3||Math.abs(goal-to)>8;
   alignment=local('Yaw centering','开场回正','正面合わせ')+' '+from+'→'+to+' / '+goal+
    (info.homeMiss?local(' · incomplete',' · 未到位',' · 未完了'):'');
   note.hidden=false;note.textContent=alignment;lastStart=alignment;return
  }
  if(phase==='starting'&&/^RS2 CHECK START( -?\d{1,4}){3}$/.test(s)){
   const [x,y,ref]=s.slice(16).split(' ');
   lastStart=(alignment?alignment+' · ':'')+'X '+x+' / Y '+y+' / ref '+ref;
   return
  }
  if(phase==='starting'&&s.startsWith('RS2 CHECK ')){
   detail=explainPose(s);return
  }
  if(phase==='starting'&&wait&&info&&s==='RS2 ERROR POSE 0 0 0'){
   checkIdleAfterPose();return
  }
  // Older players advertise no ACT support until the upload is complete.
  // They may return counters from the preceding take when cancelling a load.
  if(phase==='discarding'&&wait&&/^RS2 STOPPED( [0-9]{1,3}){3}$/.test(s)){
   const obj=wait;wait=null;clearTimeout(dead);obj.resolve(s);return
  }
  if(phase==='checking'&&s!=='RS2 K151 V1'){
   disconnect(local('Unexpected reply after POSE. USB disconnected.','开场检查后机身回执异常，已断开 USB。','予期しない応答のため USB を切断しました。'));return
  }
  const fields=s.split(' '),kind=fields[1];
  if(kind==='ERROR'||kind==='STOPPED'){
   const why=fields[2];
   if(phase==='starting'||phase==='playing')remember(s.slice(4,84));
   disconnect(kind==='STOPPED'?tr('机身已停止。'):tr('设备拒绝或已停机 · ')+why+(why==='POSE'?tr('。请检查原厂校准和摆位，或取消头部动作。'):''));return
  }
  if(wait&&wait.matches(s)){
   const obj=wait;wait=null;clearTimeout(dead);
   // PLAYING and a first-frame SKIP can arrive in the same serial read.
   if(phase==='starting'&&kind==='PLAYING')state('playing',tr('机身报开始，等待结束回执…'));
   obj.resolve(s);return
  }
  if(phase==='playing'&&(kind==='STEP'||kind==='SKIP')){
   const item=feedback(s);
   if(receipts.length<=info.nMoves*3)receipts.push(item);
   const skipped=receipts.filter(r=>r.floor).length;
   const steps=receipts.filter(r=>r.op).length;
   log.textContent=local('Playing · Segments '+steps+' · Downward tilts skipped '+skipped,
    '演出中 · 轴反馈 '+steps+' 段 · 跳过低头 '+skipped+' 次',
    '再生中 · 動作応答 '+steps+' 区間 · 下向きの省略 '+skipped+' 回')+
    (item.op?' · '+item.from+' → '+item.to:'');
   return
  }
  if(phase==='playing'&&kind==='DONE'){
   const result=takeResult(info,receipts,s,take);
   const missed=receipts.some(r=>r.restOp||r.reason===3);
   const verdict=missed&&result.verified?local('Motion incomplete','动作未完成','動作未完了'):result.verified?local('Finished','已播完','再生終了'):local('Unverified','未核实','未確認');
   const path=receipts.map(r=>r.restOp?'pause '+r.restOp:r.skip?local('skip','跳过低头','省略'):r.op?r.from+'→'+r.to:'?').join(' ');
   remember(verdict+' · '+result.counts+(path?' · '+path:''));
   clear();state('idle',result.message);log.dataset.result=result.verified?(missed?'partial':'done'):'unknown';info=null;receipts=[];return
  }
 }
 async function pump(r){
  const decoder=new TextDecoder();let tail='';
  try{while(r===reader){const {done,value}=await r.read();if(done)break;
    const rows=(tail+decoder.decode(value,{stream:true})).split(/\r?\n/);tail=rows.pop().slice(-200);
    for(const s of rows){if(r!==reader)break;receive(s)}
  }}catch{}
  if(r===reader)disconnect(tr('连接丢失，未确认执行结果。'))
 }
 function ack(payload,reply,ms=3500){
  return new Promise((resolve,reject)=>{
   wait={matches:s=>s===reply,resolve,reject};
   dead=setTimeout(()=>{wait=null;reject(Error(tr('未收到 ')+reply+tr('。核对 RS2 固件和 USB 连接。')))},ms);
   const task=typeof payload==='string'?out(payload):writer.write(payload);task.catch(reject)
  })
 }
 function fail(e,id){if(id===token)disconnect(e.message||tr('连接失败'))}
 $('device').onclick=()=>{stop();labelHistory();note.hidden=true;$('motor').checked=false;state('off',tr('电脑预演不占用串口。确认播放固件是 RS2 后再选择设备。'));$('motor').checked=false;dlg.showModal()};
 $('connect').onclick=async()=>{
  if(!navigator.serial)return state('off',tr('当前没有 Web Serial。请使用新版桌面 Chrome 或 Edge。'));
  const id=++token;state('opening',tr('请选择 K151 的 USB 串口…'));
  try{
   const p=await navigator.serial.requestPort({filters:[{usbVendorId:0x303a}]});
   if(id!==token)return;
   await p.open({baudRate:115200,bufferSize:16384});if(id!==token){await p.close();return}
   port=p;reader=p.readable.getReader();writer=p.writable.getWriter();pump(reader);
   await ack('HELLO','RS2 K151 V1');if(id===token)state('idle',tr('K151 · RS2 已确认，请准备演出。'))
  }catch(e){
   if(id===token&&!port&&e.name==='NotFoundError'){
    state('off',local('No port selected. Choose the matching USB device, then click Connect.',
      '没有选中串口。请选中对应的 USB 设备那一行，再点「连接」。',
      'ポート未選択。該当する USB 機器の行を選択して「接続」を押してください。'));return
   }
   fail(e,id)
  }
 };
 $('preflight').onclick=async()=>{
  const id=token,prev=phase;state('encode',tr('按机身格式试排中，未发送…'));
  try{
   const lines=$('scope').value==='all'?P.lines:[current()];
   const v=await encodeMovie(lines,$('motor').checked,x=>{if(id!==token)throw Error(tr('已取消'));$('transfer').value=x});
   if(id!==token)return;profile(v);$('transfer').value=1;
   state(prev,tr('离线预检通过 · ')+(v.count/10).toFixed(1)+tr(' 秒，')+(v.bytes.length/1048576).toFixed(2)+' MiB，'+v.nMoves+tr(' 次动作。')+lines.filter(l=>rec(l)).length+tr(' 句有音频。尚未发送。'))
  }catch(e){if(id===token)state(prev,e.message)}
 };
 $('preload').onclick=async()=>{
  if(phase!=='idle')return;const id=token;state('encode',tr('正在准备图片、口型和音轨…'));
  try{
   info=await encodeMovie($('scope').value==='all'?P.lines:[current()],$('motor').checked,v=>{if(token!==id)throw Error(tr('已取消'));$('transfer').value=v*.25});
   if(token!==id)return;
   const performanceGo=profile(info);
   const {bytes,crc,count,nMoves}=info;state('sending',tr('传送到临时内存 · ')+(bytes.length/1048576).toFixed(2)+' MiB');
   await ack('LOAD '+bytes.length+' '+crc.toString(16),'RS2 ACK 0');
   for(let i=0;i<bytes.length;i+=2048){
    if(id!==token)return;const j=Math.min(bytes.length,i+2048);
    await ack(bytes.subarray(i,j),j===bytes.length?'RS2 READY '+count+' '+nMoves:'RS2 ACK '+j,5500);$('transfer').value=.25+.75*j/bytes.length
   }
   if(id!==token)return;
   info.go='GO';
   const wantsYaw=info.plan.some(op=>[3,4,6].includes(op))&&$('yawMode').value!=='LOCAL';
   if(performanceGo){
    if(!info.d4){
     state('discarding',local('Cancelling unsupported load…','旧固件不支持自定角度，正在取消预装…','角度指定に未対応のため転送を取り消しています…'));
     await ack('STOP','RS2 STOPPED');
     if(id!==token)return;
     state('checking',local('Checking idle state…','正在核对待机状态…','待機状態を確認中…'));
     await ack('HELLO','RS2 K151 V1');
     if(id!==token)return;
     info=null;$('transfer').value=0;
     state('idle',local('USB connected. Custom angles need D4.1. Nothing started. Choose Start here · 5° or disable motion, then load again.',
      'USB 仍连接。旧固件不支持自定幅度，已取消预装，未开演。请选择「从当前位置起演 · 5°」或关闭头动后重新预装。自定幅度请用 D4.1。',
      'USB 接続中。角度指定には D4.1 が必要です。再生せず取り消しました。「現在位置から開始 · 5°」を選ぶか、動作をオフにして再転送してください。'));
     return
    }
    info.go=performanceGo;
   }else if(wantsYaw&&info.d3)info.go+=' '+$('yawMode').value;
   const prompt=performanceGo?local('Clear the selected angles and return path. Yaw may center first.',
    '请给所选幅度和回程留出空间。左右动作前可能先回正。','設定角度と復帰の経路を空けてください。左右の動作前に正面に戻ることがあります。'):!wantsYaw?'':info.d3?local(
    'Start may center the head first (up to ~15°).','点击开始后，可能先左右回正，最多约 15°。','開始後、左右を正面に戻します（最大約15°）。'):
    local('Older player · 5° only, no centering.','旧固件 · 仅 5°，不支持回正。','旧版 · 5°のみ、正面合わせなし。');
   const used=[];
   if(performanceGo){
    if(info.plan.includes(6))used.push(tr('摇头 ±')+$('shakeDeg').value+'°');
    if(info.plan.includes(5))used.push(tr('点头')+' '+$('nodDeg').value+'°');
    if(info.plan.some(op=>op===3||op===4))used.push(tr('侧转')+' '+$('turnDeg').value+'°');
   }
   state('ready',(used.length?used.join(' / ')+' · ':'')+prompt+' '+tr('预装完成，还没开演。')+(count/10).toFixed(1)+tr(' 秒，')+nMoves+tr(' 个头部动作。请在两分钟内点开始。'))
  }catch(e){if(phase==='encode'&&id===token)state('idle',e.message);else fail(e,id)}
 };
 $('go').onclick=async()=>{
  if(phase!=='ready')return;const id=token;receipts=[];state('starting',tr('等待机身确认…'));
  note.hidden=true;take++;detail='';alignment=lastStart='';startTime=performance.now();
  try{
   await ack(info.go,'RS2 PLAYING',5500);if(id!==token||phase!=='playing')return;
   timer=setInterval(()=>{if(writer)out('PING').catch(e=>fail(e,id))},290);
   dead=setTimeout(()=>fail(Error(tr('结束回执超时，连接已停止。')),id),info.count*100+3000)
  }catch(e){fail(e,id)}
 };
 $('disconnect').onclick=()=>disconnect();$('abort').onclick=()=>disconnect(tr('已取消，连接已断开。请核对机身已停止。'));
 dlg.onclose=()=>{if(port||phase!=='off')disconnect()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&port)disconnect(tr('页面进入后台，已中断。'))});
 window.addEventListener('pagehide',()=>{if(port)disconnect()});
 return {get phase(){return phase}};
})();
