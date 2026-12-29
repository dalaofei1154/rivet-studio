// Silent audition. Only paints the preview. No USB calls or changes to the project.
let trialFrame=0,trialOn=false;
const trialBtn=$('audition'),trialLabel=$('trialLabel');
function endTrial(){
 if(!trialOn)return;
 cancelAnimationFrame(trialFrame);trialFrame=0;trialOn=false;
 trialBtn.replaceChildren(icon('play'),tr('试镜 6 秒'));
 trialBtn.classList.remove('running');trialLabel.hidden=true;$('caption').hidden=false;
 controls();draw(duration()*focusBeat().t,sel)
}
function trial(op=0){
 stop();$('cue').hidden=true;
 const actor=P.actor,b={...focusBeat(),t:0,op,lag:0,l:0};
 const short=op!==0;
 const frames=short?[b]:[
  beat(0),beat(2,2,4,0,.18),beat(0,0,0,0,.43),beat(0,0,5,1,.49),
  beat(5,0,6,0,.69),beat(1,0,0,3,.92)
 ];
 const limit=short?(op===5?1.02:op===6?1.31:1.72):6;
 const shot={...line('','',frames,false,limit),lead:0,tail:0};
 if(!short)for(const v of frames)v.lag=.07;
 const start=performance.now();
 trialOn=true;trialBtn.replaceChildren(icon('stop'),short?tr('停止预演'):tr('结束试镜'));trialBtn.classList.add('running');
 $('indicator').textContent=tr('电脑试镜 · 静音');
 $('caption').hidden=true;trialLabel.hidden=false;
 function step(now){
  const t=Math.max(0,(now-start)/1000);
  if(!trialOn||actor!==P.actor||t>=limit)return endTrial();
  const s=pose(shot,t,short?0:-1);
  if(!short){
   const closed=Math.max(0,1-Math.abs(t-.55)/.12);
   s.a.left*=1-closed;s.a.right*=1-closed;
   s.a.aperture=Math.max(s.a.aperture,t>.8&&t<1.45?.38*Math.sin((t-.8)*14)**2:0)
  }
  portrait($('face').getContext('2d'),s.a,actor);
  $('head').style.transform='translateY('+(-s.pitch*.34)+'px) rotateY('+s.yaw+'deg) rotateX('+s.pitch+'deg)';
  $('head').style.setProperty('--light',s.color.some(v=>v>10)?'rgb('+s.color.join(',')+')':'#44685b');
  trialLabel.textContent=short?tr(moves[op]):[tr('眨眼'),tr('向右看 · 转头'),tr('回正'),tr('点头'),tr('摇头'),tr('开心')][s.i];
  trialFrame=requestAnimationFrame(step)
 }
 trialFrame=requestAnimationFrame(step)
}
trialBtn.onclick=()=>trialOn?endTrial():trial();
const hint=$('dropHint'),editable=()=>!front()&&!dailyPending&&document.body.dataset.ready==='yes'&&!document.querySelector('dialog[open]');
document.addEventListener('dragover',e=>{
 if(!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();e.dataTransfer.dropEffect=editable()?'copy':'none';
 hint.hidden=!editable()
});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)hint.hidden=true});
document.addEventListener('drop',e=>{
 if(!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();hint.hidden=true;if(!editable())return;
 const f=e.dataTransfer.files[0];if(f)importPhoto(f)
});
document.addEventListener('paste',e=>{
 if(!editable())return;
 const f=[...e.clipboardData.files].find(v=>v.type.startsWith('image/'));
 if(f){e.preventDefault();importPhoto(f)}
});

