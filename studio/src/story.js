// All assets live inside this file or in the user's project. Timings in seconds.
const beat=(m=0,g=0,op=0,l=0,t=0)=>({m,g,op,l,t,shine:'flash',eye:0,brow:0,smile:0,lag:.23,glow:.08});
const line=(text='',key='',beats=[beat()],listen=false,hold=2.6)=>({text,source:key?'audio':'silent',key,listen,hold,beats,lead:.35,tail:.55,gain:1});
const work=(title,lines,actor='pilot')=>({kind:'RivetDirector',version:2,actor,actors:[],title,lines});
const presets=[
 [tr('空白作品'),tr('自己选头像，写下第一句，配上自己的声音'),()=>work(tr('我的新作品'),[line()])]
];
let P=presets[0][2](),index=0,sel=0,dirty=false,undo=[],redo=[];
const current=()=>P.lines[index], focusBeat=()=>current().beats[sel];
const clips=new Map();
let audioCtx;
function audioEngine(){return audioCtx??=new (window.AudioContext||window.webkitAudioContext)()}
function fileURI(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error(tr('文件读取失败')));reader.readAsDataURL(file)})}
async function decode(uri){
 const b=atob(uri.slice(uri.indexOf(',')+1)),a=new Uint8Array(b.length);
 for(let j=0;j<b.length;j++)a[j]=b.charCodeAt(j);
 const o=new OfflineAudioContext(1,1,16000),c=await o.decodeAudioData(a.buffer);
 if(c.duration>60||!c.length||c.numberOfChannels>8)throw Error(tr('每段音频需在 60 秒以内，请先分句'));
 const pcm=new Float32Array(c.length);
 for(let i=0;i<c.numberOfChannels;i++){const k=c.getChannelData(i);for(let j=0;j<c.length;j++)pcm[j]+=k[j]/c.numberOfChannels}
 const raw=[];for(let i=0;i<c.length;i+=320){
  let sum=0;for(let j=i;j<Math.min(c.length,i+320);j++)sum+=pcm[j]**2;
  raw.push(Math.sqrt(sum/320))
 }
 const ref=Math.max(.025,raw.slice().sort((a,b)=>a-b)[Math.floor(.95*raw.length)]);
 const env=raw.map((v,i)=>Math.sqrt(clamp((.48*v+.26*(raw[i-1]||0)+.26*(raw[i+1]||0)-.012*ref)/ref)));
 return {c,pcm,env}
}
const rec=l=>l.source==='audio'&&!l.listen&&!stale(l)?clips.get(l.key):null;
const lengthOf=l=>l.lead+(rec(l)?.c.duration??l.hold)+l.tail;
const duration=()=>lengthOf(current());
function pose(l,time,freeze=-1){
 const d=lengthOf(l),p=time/d;
 const i=freeze>=0?freeze:Math.max(0,l.beats.findLastIndex(b=>b.t<=p));
 const b=l.beats[i],a=neutral(b),age=time-d*b.t;
 if(i&&freeze<0&&age<.2){
  const before=neutral(l.beats[i-1]);for(const k in a)a[k]=lerp(before[k]||0,a[k],ease(age/(k==='x'||k==='y'?.12:.2)))
 }
 let open=1;
 if(freeze<0&&!l.holdEyes&&time>.3){const u=(time+1.31)%2.96;if(u<.21)open=1-Math.sin(u/.21*Math.PI)**2}
 a.left*=open;a.right*=open;
 const clip=rec(l);if(clip){const q=Math.floor((time-l.lead)*50);a.aperture=clamp((clip.env[q]||0)*l.gain+.4*a.aperture)}
 const lamp=age-b.glow;
 const light=b.l?(freeze>=0?1:lamp<0?0:b.shine==='flash'?ease(lamp/.09)*ease((.86-lamp)/.65):b.shine==='pulse'?.58-.42*Math.cos(lamp*5):1):0;
 const color=[1,3,5].map(k=>Math.round(light*parseInt(bulbs[b.l].slice(k,k+2),16)));
 let yaw=0,pitch=0;
 const prior=freeze<0&&time<1.6&&P.lines[P.lines.indexOf(l)-1];
 if(prior){
  const elapsed=lengthOf(prior)+time;
  if(prior.beats.some(x=>x.op&&elapsed-x.t*lengthOf(prior)-x.lag<1.6)){
   const old=pose(prior,elapsed,prior.beats.length-1);
   yaw=old.yaw;pitch=old.pitch;
  }
 }
 for(const v of l.beats){
  const t=time-v.t*d-v.lag;if(t<0)continue;
  const wave=Math.sin(Math.PI*clamp(t/.9)),swing=ease(t/.5)*ease((1.6-t)/.48);
  if(v.op===5)pitch=-13*wave;else if(v.op===6)yaw=15*Math.sin(2*Math.PI*clamp(t/1.2));
  else if(v.op===3||v.op===4)yaw=(v.op===3?-20:20)*swing;else if(v.op===1||v.op===2)pitch=(v.op===1?12:-12)*swing
 }
 return {a,color,yaw,pitch,i}
}
function suggested(l){
 const t=l.text;
 if(l.listen)return [beat(2,1,0,0)];
 if(/[？?]|哪里|为什么|how |why /i.test(t))return [beat(4,3),beat(2,0,0,5,.52)];
 if(/想到了|明白|idea|know|懂了/i.test(t))return [beat(4,3),beat(3,0,0,1,.34),beat(0,0,0,0,.76)];
 if(/唉|哎|\.\.\.|…|sorry|难过/i.test(t))return [beat(6,4,2,4),beat(5,1,0,0,.65)];
 if(/[!！]|开心|哈哈|thank/i.test(t))return [beat(3,0,5,1),beat(1,0,0,6,.45)];
 return [beat(0,0,5,0),beat(2,2,0,6,.68)]
}
function fits(w){
 const size=w.actors.reduce((n,a)=>n+a.data.length,0)+w.lines.reduce((n,l)=>n+(l.key?.startsWith('data:')?l.key.length:0),0);
 if(size>44*1024*1024||w.actors.length>8||w.lines.length>80){notify(tr('单部最多 8 个导入角色、80 句，素材总计约 32 MB。'));return false}
 return true
}
function checkProject(w){
 function must(ok){if(!ok)throw Error(tr('无法打开。请选用本版保存的 .rivet.json 作品。'))}
 const n=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 const str=(v,m)=>typeof v==='string'&&v.length<=m;
 must(w?.kind==='RivetDirector'&&w.version===2&&str(w.title,54)&&Array.isArray(w.lines)&&n(w.lines.length,1,80)&&Array.isArray(w.actors)&&w.actors.length<=8);
 const ids=new Set(['pilot','cat',...repertory.keys()]);
 for(const a of w.actors){
  must(validGuard(a));must(str(a.id,32)&&/^user[0-9]+$/.test(a.id)&&!ids.has(a.id)&&str(a.name,20)&&n(a.x,-280,280)&&n(a.y,-210,210)&&n(a.z,.5,3)&&str(a.data,8600000)&&/^data:image\/(jpeg|png|webp);base64,/.test(a.data));
  must(Array.isArray(a.boxes)&&a.boxes.length===3&&a.boxes.every(b=>Array.isArray(b)&&b.length===4&&fitBox(b).every((x,i)=>x===b[i])));ids.add(a.id)
 }
 must(ids.has(w.actor));
 for(const l of w.lines){
  must((l.spoken===undefined||str(l.spoken,480))&&(l.tone===undefined||[0,1,2].includes(l.tone)));must(str(l.text,480)&&typeof l.listen==='boolean'&&n(l.hold,.5,60)&&n(l.lead,0,5)&&n(l.tail,0,5)&&n(l.gain,0,2)&&['audio','silent'].includes(l.source));
  must(str(l.key,11400000)&&(l.key===''?l.source==='silent':/^data:audio\/[\w.+-]+;base64,/.test(l.key)));
  must(Array.isArray(l.beats)&&n(l.beats.length,1,12));let prev=-1;
  for(const b of l.beats){
   must(n(b.t,0,.98)&&(prev<0?b.t===0:b.t>prev)&&['stay','flash','pulse'].includes(b.shine)&&n(b.lag,0,1.5)&&n(b.glow,0,1.5)&&n(b.eye,-1,1)&&n(b.brow,-1,1)&&n(b.smile,-1,1));
   for(const [k,limit] of [['m',moods.length],['g',targets.length],['op',moves.length],['l',bulbs.length]])must(Number.isInteger(b[k])&&n(b[k],0,limit-1));
   prev=b.t
  }
 }
 must(fits(w))
}
function download(file,content,type='application/json'){
 const a=document.createElement('a');const link=URL.createObjectURL(new Blob([content],{type}));
 a.href=link;a.download=file.replace(/[/\\:*?"<>|\x00-\x1f]/g,'_');a.click();setTimeout(()=>URL.revokeObjectURL(link),10000)
}
function exportPlan(sub){
 let start=0;const pad=(v,n=2)=>String(v).padStart(n,'0');
 const stamp=t=>{const x=Math.round(t*1000);return '00:'+pad(Math.floor(x/60000)%60)+':'+pad(Math.floor(x/1000)%60)+','+pad(x%1000,3)};
 const rows=P.lines.map((l,i)=>{
  const d=lengthOf(l),a=start+l.lead,b=start+d-l.tail;start+=d;
  return sub?[i+1,stamp(a)+' --> '+stamp(b),l.text,''].join('\n'):{speaker:l.listen?tr('我'):actorName(),text:l.text,sec:d,voice:!!rec(l),beats:l.beats.map(x=>({sec:x.t*d,mood:moods[x.m][0],look:targets[x.g][0],move:moves[x.op],moveDelay:x.lag,light:lightNames[x.l],effect:x.shine,lightDelay:x.glow}))}
 });
 download(P.title+(sub?'.srt':'.plan.json'),sub?rows.join('\n'):JSON.stringify({title:P.title,rows},null,2),sub?'text/plain':'application/json')
}

