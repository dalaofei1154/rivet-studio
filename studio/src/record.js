let requestCancel=null,active=false,recorder=null,recordTimer=null;
function pcmWav(pcm){
 const a=new Uint8Array(44+2*pcm.length),v=new DataView(a.buffer);
 function str(at,s){for(const ch of s)a[at++]=ch.charCodeAt(0)}
 str(0,'RIFF');v.setUint32(4,a.length-8,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,pcm.length*2,true);
 for(let i=0;i<pcm.length;i++)v.setInt16(44+2*i,Math.round(32767*clamp(pcm[i],-1,1)),true);
 return new Blob([a],{type:'audio/wav'})
}
const stale=l=>typeof l.spoken==='string'&&l.spoken!==l.text;
function voiceState(){
 const l=current();
 $('recordHere').disabled=l.listen||active;
 $('audioLink').replaceChildren(icon('volume'),l.listen?tr('留白'):tr('更多配音'));
 $('context').textContent=l.listen?tr('这一句留给你说'):stale(l)?tr('台词已改，旧配音暂停使用'):l.key&&l.source==='audio'?(l.taped?tr('已录制'):tr('已有声音 · 改字只改字幕')):tr('可自录或导入本地音频');
 dailyVoiceState(l);
}
function beginWork(title,msg){
 stop();$('notice').hidden=true;active=true;$('workTitle').textContent=title;$('workMsg').textContent=msg;$('finishRec').hidden=true;
 $('working').showModal()
}
function endWork(){active=false;requestCancel=null;$('working').close();voiceState()}
$('working').oncancel=e=>{e.preventDefault();requestCancel?.()};
$('cancelWork').onclick=()=>requestCancel?.();
$('finishRec').onclick=()=>{if(recorder?.state==='recording')recorder.stop()};
$('recordHere').onclick=async()=>{
 if(active||current().listen)return;
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')return notify(tr('这个浏览器不支持录音。请用桌面 Chrome 或导入音频。'));
 const l=current(),chunks=[];let cancelled=false,stream=null,finished=false;
 beginWork(tr('录制这一句'),tr('请允许使用麦克风。录音仅保留在当前作品中。'));
 function closeMic(){clearInterval(recordTimer);stream?.getTracks().forEach(t=>t.stop());recorder=null}
 function cancel(){if(finished)return;cancelled=true;finished=true;closeMic();endWork()}
 requestCancel=cancel;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(cancelled){stream.getTracks().forEach(t=>t.stop());return}
  recorder=new MediaRecorder(stream);
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onerror=()=>{cancel();notify(tr('录音中断，原有声音保留。'))};
  recorder.onstop=async()=>{
   if(finished)return;
   closeMic();$('finishRec').hidden=true;
   try{
    const b=await decode(await fileURI(new Blob(chunks,{type:chunks[0]?.type||'audio/webm'})));
    let i=b.pcm.findIndex(v=>Math.abs(v)>.012),j=b.pcm.findLastIndex(v=>Math.abs(v)>.012);
    if(i<0||j-i<1700)throw Error(tr('没听清，请再录一次。'));
    const key=await fileURI(pcmWav(b.pcm.slice(Math.max(0,i-2200),j+3200))),a=await decode(key);
    if(cancelled||l!==current())return;
    const w=clone(P);w.lines[index].key=key;
    if(!fits(w)){cancel();return notify(tr('作品太大，请缩短录音。'))}
    edit(()=>{clips.set(key,a);Object.assign(l,{key,source:'audio',taped:true});delete l.spoken;delete l.tone});
    finished=true;endWork();await run()
   }catch(e){if(!cancelled){cancel();notify(tr('录音太轻或未能解码，请重录。'))}}
  };
  recorder.start();$('finishRec').hidden=false;
  let ticks=0;const tick=()=>{$('workMsg').textContent=tr('录音 ')+ticks+tr(' / 50 秒　')+l.text.slice(0,50);if(ticks++>=50)$('finishRec').click()};
  tick();recordTimer=setInterval(tick,1000)
 }catch(e){if(!cancelled){cancel();notify(tr('麦克风不可用，请导入本地音频。'))}}
};
window.addEventListener('pagehide',()=>{requestCancel?.();});

