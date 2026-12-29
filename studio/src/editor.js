const icons={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',plus:'M12 5v14M5 12h14',folder:'M2 6h8l2 2h10v12H2z M2 11h20',usb:'M12 22V3m-3 3 3-3 3 3M6 9v4l6 4 6-4V9M5 9h2M17 9h2',save:'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',undo:'M8 5 3 10l5 5M3 10h11a6 6 0 0 1 6 6v2',redo:'M16 5l5 5-5 5M21 10H10a6 6 0 0 0-6 6v2',more:'M4 12h1m6 0h1m6 0h1',up:'M6 10l6-6 6 6M12 4v16',down:'M6 14l6 6 6-6M12 20V4',copy:'M8 8h12v13H8z M4 16H3V3h12v1',trash:'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7',list:'M3 5h1m5 0h12M3 12h1m5 0h12M3 19h1m5 0h12',focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',prev:'M6 5v14M18 5 8 12l10 7z',next:'M18 5v14M6 5l10 7-10 7z',play:'M6 4l13 8-13 8z',stop:'M5 5h14v14H5z',pause:'M7 5h3v14H7zM14 5h3v14h-3z',film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4',duet:'M2 4h14v10H7l-4 3V4M10 17v1h7l4 3V9h-2',volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',magic:'M4 17 15 6l3 3L7 20zM14 8l3 3M6 3v6M3 6h6m9 8v6m-3-3h6',slate:'M3 10h18v11H3z M3 10 2 6l18-4 1 4zM8 5l3 3m3-5 3 4',x:'M5 5l14 14M19 5 5 19'};
function icon(name){let sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('width','17');sv.setAttribute('height','17');sv.setAttribute('aria-hidden','true');
 const path=document.createElementNS(sv.namespaceURI,'path');path.setAttribute('d',icons[name]);path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width',name==='more'?3.5:1.85);path.setAttribute('fill',['play','pause','prev','next'].includes(name)?'currentColor':'none');path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-linecap','round');sv.append(path);return sv}
for(const b of document.querySelectorAll('[data-i]')){b.prepend(icon(b.dataset.i));if(b.title)b.setAttribute('aria-label',b.title)}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
function el(name,t='',css=''){let n=document.createElement(name);n.textContent=t;n.className=css;return n}
function button(t,action,cls=''){const b=el('button',t,cls);b.onclick=action;return b}
let noteTimer;
function notify(t){
 const n=$('notice');(document.querySelector('dialog[open]')||document.body).append(n);n.hidden=false;n.textContent=t;
 clearTimeout(noteTimer);noteTimer=setTimeout(()=>n.hidden=true,4300)
}
let pos=0,mode='one',playing=false,waiting=false,src=null,origin=0,raf=0;
function draw(t,freeze=-1){
 dailyCue(t,freeze);
 const l=current(),s=pose(l,t,freeze);
 portrait($('face').getContext('2d'),s.a);
 $('head').style.transform='rotateY('+s.yaw+'deg) rotateX('+s.pitch+'deg)';
 $('head').style.setProperty('--light',s.color.some(v=>v>10)?'rgb('+s.color.join(',')+')':'#44685b');
 let r=clamp(t/lengthOf(l));$('seek').value=Math.round(r*1000);$('marker').style.left='min(calc(100% - 2px),'+r*100+'%)';
 $('time').textContent=t.toFixed(2)+' / '+duration().toFixed(2)+' s';
 [...$('beats').children].forEach((k,i)=>k.classList.toggle('on',i===s.i))
}
function wave(){
 let g=$('wave').getContext('2d'),l=current(),d=duration(),a=rec(l);
 g.clearRect(0,0,1200,60);g.fillStyle='#eff4ef';g.fillRect(0,0,1200,60);
 for(let x=4;x<1200;x+=6){let j=Math.floor((x/1200*d-l.lead)*50),v=a?.env[j]||0;g.fillStyle=v?'#418874':'#b4c7bf';g.fillRect(x,29-25*v,3,2+50*v)}
 for(const b of l.beats){g.fillStyle='#135d4c';g.fillRect(1200*b.t,0,3,60)}
}
function controls(){
 homeControls();
 $('play').replaceChildren(icon(playing?'pause':'play'),waiting?tr('接下一句'):playing?tr('暂停'):pos>0&&pos<duration()?tr('继续'):tr('试演本句'));
 $('indicator').textContent=waiting?tr('轮到你了 · 空格接戏'):playing?mode==='duet'?tr('对戏中'):mode==='all'?tr('连演中'):tr('试演中'):tr('电脑预演');
 $('all').classList.toggle('on',mode==='all');$('duet').classList.toggle('on',mode==='duet');
 $('foot').textContent=waiting?tr('等你说完，按空格继续'):current().listen?tr('听你说 · 角色不发声'):rec(current())?tr('按音量驱动口型'):tr('无声排练 · 可导入录音')
}
function cancelAudio(){if(src){try{src.stop()}catch{}src.disconnect();src=null}cancelAnimationFrame(raf)}
function stop(reset=true){endTrial();cancelAudio();playing=waiting=false;mode='one';if(reset)pos=0;controls();if(rivet)draw(pos)}
function advance(){
 cancelAudio();playing=waiting=false;
 if(mode==='one'||index===P.lines.length-1){pos=duration();draw(pos);mode='one';controls();return}
 index++;pos=sel=0;render();startLine()
}
function animate(){
 if(waiting){draw(0);const s=pose(current(),0,0);const x=(performance.now()%3100)/3100;if(x<.07){s.a.left=s.a.right=1-Math.sin(x/.07*Math.PI)**2;portrait($('face').getContext('2d'),s.a)}}
 else if(playing){pos=audioEngine().currentTime-origin;if(pos>=duration()){advance();return}draw(Math.max(0,pos))}
 else return;raf=requestAnimationFrame(animate)
}
function startLine(){
 const l=current(),c=audioEngine(),a=rec(l);cancelAudio();
 if(pos>=duration()-.002)pos=0;
 waiting=mode==='duet'&&l.listen;playing=!waiting;
 origin=c.currentTime-pos;
 if(a&&pos<l.lead+a.c.duration){
  src=c.createBufferSource();src.buffer=a.c;src.connect(c.destination);src.start(c.currentTime+Math.max(l.lead-pos,0),Math.max(0,pos-l.lead))
 }
 controls();animate()
}
async function run(desired){endTrial();
 if(playing&&!desired){cancelAudio();playing=false;controls();return}
 if(waiting&&!desired){advance();return}
 if(desired){stop();mode=desired;if(mode==='all')index=0;sel=0;render()}
 try{const c=audioEngine();if(c.state!=='running')await c.resume();startLine()}catch{stop();notify(tr('浏览器无法开始播放，请检查音频设置。'))}
}
function selectLine(i){stop();index=clamp(i,0,P.lines.length-1);sel=pos=0;render()}
function snapshot(){return {w:clone(P),actors:new Map(visitors),index,sel}}
function clone(p){return {...p,actors:[...p.actors],lines:p.lines.map(l=>({...l,beats:l.beats.map(b=>({...b}))}))}}
function historyStep(from,to){
 if(!from.length)return;stop();to.push(snapshot());const s=from.pop();P=s.w;visitors=s.actors;index=s.index;sel=s.sel;dirty=true;render()
}
function remember(){undo.push(snapshot());if(undo.length>28)undo.shift();redo=[];dirty=true;status()}
function trimClips(){
 const keys=new Set([P,...undo.map(s=>s.w),...redo.map(s=>s.w)].flatMap(w=>w.lines.map(l=>l.key)));
 for(const k of clips.keys())if(k.startsWith('data:')&&!keys.has(k))clips.delete(k)
}
function status(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;$('saveState').textContent=dirty?tr('有改动'):tr('本地作品')}
function edit(change){stop();remember();change();sel=clamp(sel,0,current().beats.length-1);render()}
$('undo').onclick=()=>historyStep(undo,redo);$('redo').onclick=()=>historyStep(redo,undo);
function updateText(){endTrial();
 $('caption').textContent=(current().listen?tr('你  ·  '):'')+current().text;
 $('context').textContent=current().listen?tr('演到这一句时等你说话'):rec(current())?tr('改文字只改字幕，录音保持原样'):tr('台词只作字幕，可在「声音」导入音频');
 $('audioLink').replaceChildren(icon('volume'),current().listen?tr('设置留白'):rec(current())?tr('换录音 · ')+rec(current()).c.duration.toFixed(1)+' s':tr('导入音频'));
 voiceState();$('shot').textContent=(index+1)+' / '+P.lines.length
}
function list(){
 $('count').textContent=P.lines.length+tr(' 句');$('lines').replaceChildren();
 P.lines.forEach((l,i)=>{
  let b=button('',()=>selectLine(i),i===index?'on':'');b.dataset.row=i;
  let top=el('div','','top');top.append(el('span',String(i+1).padStart(2,'0')),el('b',l.listen?tr('我'):actorName()),el('span','','gap'));if(rec(l))top.append(icon('volume'));
  top.append(el('span',lengthOf(l).toFixed(1)+' s'));b.append(top,el('div',l.text||tr('写下第一句…'),'line'));$('lines').append(b)
 });
 for(const [k,t] of Object.entries({up:index===0,down:index===P.lines.length-1,trash:P.lines.length===1,add:P.lines.length>=80,copy:P.lines.length>=80}))$(k).disabled=t;
 const box=$('lines'),active=box.children[index];if(active){const r=active.getBoundingClientRect(),c=box.getBoundingClientRect();if(r.bottom>c.bottom||r.top<c.top||r.left<c.left||r.right>c.right)active.scrollIntoView({block:'nearest',inline:'nearest'})}
}
function actorStrip(){
 const root=$('actors');root.replaceChildren();
 for(const id of [...(repertory.has(P.actor)?[P.actor]:[]),'pilot','cat',...P.actors.map(a=>a.id)]){
  const b=button('',()=>edit(()=>P.actor=id),'actor'+(P.actor===id?' on':'')),c=canvas(160,120);
  portrait(c.getContext('2d'),BASE,id);b.append(c,el('span',actorName(id)));root.append(b);
  if(id===P.actor)requestAnimationFrame(()=>{root.scrollLeft=Math.max(0,b.offsetLeft-root.offsetLeft-root.clientWidth+b.clientWidth+18)})
 }
 const plus=button('',()=>$('pic').click());plus.append(icon('plus'),tr('新角色'));root.append(plus);
 $('adjustRow').hidden=!P.actor.startsWith('user')
}
function slider(root,label,obj,key,min,max,step,suffix,refresh){
 const r=el('label','','row adjust'),inp=el('input'),out=el('output');inp.type='range';inp.min=min;inp.max=max;inp.step=step;inp.value=obj[key];
 function show(){out.textContent=(+inp.value).toFixed(2)+suffix}show();let began=false;
 inp.oninput=()=>{if(!began){stop();remember();began=true}obj[key]=+inp.value;show();refresh()};inp.onchange=()=>began=false;
 r.append(el('span',label),inp,out);root.append(r)
}
function poseSelect(k,v){
 edit(()=>{focusBeat()[k]=v;if(k==='op'&&v)focusBeat().lag=Math.min(focusBeat().lag,duration()*.36)});
 if(k==='op'&&v)trial(v)
}
function inspector(){endTrial();
 const b=focusBeat();$('expressions').replaceChildren();
 moods.forEach(([t],i)=>{
  let x=button('',()=>poseSelect('m',i),b.m===i?'on':''),c=canvas(144,108);portrait(c.getContext('2d'),neutral(beat(i,i===4?3:0)));x.append(c,tr(t));$('expressions').append(x)
 });
 function group(id,k,opts){$(id).replaceChildren(...opts.map((n,i)=>button(tr(n),()=>poseSelect(k,i),b[k]===i?'on':'')))}
 group('eyes','g',targets.map(t=>t[0]));group('motion','op',moves);
 $('lights').replaceChildren(...bulbs.map((v,i)=>{const x=button(i?'':'×',()=>poseSelect('l',i),b.l===i?'on':'');x.style.background=i?v:'#fff';x.title=i?tr(lightNames[i]):local('Off','关闭','消灯');return x}));
 $('shine').value=b.shine;$('shine').onchange=e=>poseSelect('shine',e.target.value);
 const l=current();$('beatAdd').disabled=l.beats.length>=12;$('beats').replaceChildren(...l.beats.map((k,i)=>button((i===0?tr('开场'):(duration()*k.t).toFixed(2)+'s')+' '+tr(moods[k.m][0]),()=>{stop();sel=i;inspector()},i===sel?'on':'')));
 $('beatEdit').hidden=!sel;$('position').value=Math.round(100*b.t);$('position').min=sel?Math.round(100*l.beats[sel-1].t)+1:0;$('position').max=sel+1<l.beats.length?Math.round(l.beats[sel+1].t*100)-1:98;
 const frame=()=>{dailySync();pos=0;const where=duration()*b.t;$('beatTime').textContent='#'+(sel+1)+' · '+where.toFixed(2)+' s';draw(where,sel);controls()};
 $('fine').replaceChildren();
 for(const [t,k] of [[tr('眼睛开合'),'eye'],[tr('眉毛高低'),'brow'],[tr('嘴角弧度'),'smile'],[tr('动作延后'),'lag'],[tr('亮灯延后'),'glow']]){
  const time=['lag','glow'].includes(k);
  slider($('fine'),t,b,k,time?0:-1,time?1.5:1,.05,time?'s':'',frame)
 }
 frame()
}
function soundPanel(){
 const l=current();$('soundType').replaceChildren(new Option(tr('无声排练'),'silent'));
 if(l.key)$('soundType').add(new Option(tr('使用本句的录音'),'audio'));
 $('soundType').value=l.source;$('soundType').disabled=l.listen||!l.key;$('pickAudio').disabled=l.listen;$('detach').disabled=!l.key;
 $('clipInfo').textContent=l.listen?tr('这句由你说。对戏模式会等你按空格。'):l.key?tr('已载入 ')+clips.get(l.key).c.duration.toFixed(2)+tr(' 秒')+(l.key.startsWith('data:')?tr('本地音频。'):tr('示例音频。')):tr('从电脑选择你自己制作的音频。推荐 WAV 或 MP3，最长 60 秒、8 MB。');
 if(stale(l))$('clipInfo').textContent=tr('台词已改，旧配音暂停。可录一句或导入自己的新音频。'); $('timing').replaceChildren();
 for(const [label,k,min,max] of [[tr('开头留白'),'lead',0,5],[tr('结尾留白'),'tail',0,5],...(rec(l)?[[tr('嘴巴开合'),'gain',0,2]]:[[tr('无声时长'),'hold',.5,60]])]){
  slider($('timing'),label,l,k,min,max,.05,k==='gain'?'':'s',()=>{list();wave();draw(0);dailySync()})
 }
 $('timingHelp').textContent=tr('支持浏览器能解码的本地录音。人声越干净，口型越自然。留白会改变整句时长，表演变化按比例跟随。')
}
function render(){
 dailySync();
 trimClips();status();$('title').value=P.title;$('words').value=current().text;updateText();list();actorStrip();wave();inspector();soundPanel();controls();
 $('listen').classList.toggle('on',current().listen);$('speak').classList.toggle('on',!current().listen)
}
function tab(audio){$('sound').hidden=!audio;$('act').hidden=audio;$('soundTab').classList.toggle('on',audio);$('actTab').classList.toggle('on',!audio);if(!audio)inspector()}
$('actTab').onclick=()=>{stop();tab(false)};$('soundTab').onclick=()=>{stop();tab(true)};
$('audioLink').onclick=()=>{stop();tab(true)};
$('prev').onclick=()=>selectLine(index-1);$('next').onclick=()=>selectLine(index+1);
$('play').onclick=()=>run();$('stop').onclick=()=>stop();$('all').onclick=()=>run('all');$('duet').onclick=()=>run('duet');
$('focus').onclick=dailyFull;
$('seek').oninput=e=>{stop();pos=duration()*Number(e.target.value)/1000;draw(pos);controls()};
$('seek').onchange=()=>{let t=pos;sel=pose(current(),pos).i;inspector();pos=t;draw(pos);controls()};
$('beatAdd').onclick=()=>{
 let t=Math.round(Number($('seek').value)/10);const l=current();
 if(t<1||t>98||l.beats.some(b=>Math.round(b.t*100)===t)){
  let gap=0;l.beats.forEach((b,i)=>{const end=l.beats[i+1]?.t??1;if(end-b.t>gap){gap=end-b.t;t=Math.round((end+b.t)*50)}})
 }
 edit(()=>{const b={...focusBeat(),t:t/100,op:0,l:0};l.beats.push(b);l.beats.sort((a,c)=>a.t-c.t);sel=l.beats.indexOf(b)})
};
$('beatDel').onclick=()=>{if(sel)edit(()=>current().beats.splice(sel--,1))};
$('position').oninput=e=>{if(!e.target.dataset.changing){stop();remember();e.target.dataset.changing='1'}focusBeat().t=Number(e.target.value)/100;wave();pos=focusBeat().t*duration();draw(pos,sel);$('beatTime').textContent=pos.toFixed(2)+' s'};
$('position').onchange=e=>{delete e.target.dataset.changing;inspector()};
$('up').onclick=()=>edit(()=>{const l=current();P.lines.splice(index,1);P.lines.splice(--index,0,l)});
$('down').onclick=()=>edit(()=>{const l=current();P.lines.splice(index,1);P.lines.splice(++index,0,l)});
$('add').onclick=()=>{edit(()=>{P.lines.splice(++index,0,line());sel=0});$('words').focus()};
$('copy').onclick=()=>{const l=clone(P).lines[index];if(fits({...P,lines:[...P.lines,l]}))edit(()=>P.lines.splice(++index,0,l))};
$('trash').onclick=()=>edit(()=>{P.lines.splice(index,1);index=Math.min(index,P.lines.length-1);sel=0});
$('listen').onclick=()=>edit(()=>current().listen=true);$('speak').onclick=()=>edit(()=>current().listen=false);
$('make').onclick=()=>{edit(()=>{current().beats=suggested(current());sel=0});tab(false);notify(tr('已按关键词和标点试排本句。可撤销。'))};
for(const id of ['words','title']){
 const x=$(id);let changed=false;
 x.onblur=()=>{changed=false};x.oninput=()=>{if(!changed){stop();remember();changed=true}if(id==='words'){current().text=x.value;dailySync();list();updateText();soundPanel();wave();draw(0);controls()}else {P.title=x.value;dailySync()}}
}
$('pickAudio').onclick=()=>$('audio').click();
$('audio').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;stop();const l=current();
 try{
  if(f.size>8*1024*1024||!/^audio\//.test(f.type))throw Error(tr('请选择小于 8 MB 的音频文件'));
  const key=await fileURI(f);const a=await decode(key);
  if(current()!==l)throw Error(tr('选中句已经变化，请重新导入'));
  const w=clone(P);w.lines[index].key=key;if(!fits(w))return;
  clips.set(key,a);edit(()=>{l.key=key;l.source='audio';delete l.spoken;delete l.tone;delete l.taped});notify(tr('已将录音放入当前句'))
 }catch(e){notify(/60/.test(e.message)?e.message:tr('音频无法导入，请尝试 8 MB 内的 WAV 或 MP3'))}
};
$('detach').onclick=()=>edit(()=>{current().key='';current().source='silent';delete current().spoken;delete current().tone;delete current().taped});
$('soundType').onchange=e=>edit(()=>current().source=e.target.value);
$('script').onclick=()=>{stop();$('paste').showModal()};
$('useScript').onclick=()=>{
 const arr=$('batch').value.trim().split(/\n+/).map(t=>t.trim()).filter(Boolean);
 if(!arr.length||P.lines.length+arr.length>80||arr.some(t=>t.length>480))return notify(tr('请每句一行，不超过 480 字，全剧最多 80 句。'));
 const lines=arr.map(t=>{const l=line(t.replace(/^(我|私|角色|キャラ|me|actor|robot|rivet)[:：]\s*/i,''),'',[beat()],/^(我|私|me)[:：]/i.test(t));l.hold=clamp(l.text.length*.11,1.4,9);l.beats=suggested(l);return l});
 $('paste').close();edit(()=>{if(P.lines.length===1&&!current().text&&!current().key)P.lines=[];index=P.lines.length;P.lines.push(...lines);sel=0});$('batch').value=''
};
function loadProject(w){dailyRestore(w);$('notice').hidden=true;stop();P=w;index=sel=0;dirty=false;undo=[];redo=[];render();tab(false)}
function okLeave(){return !dirty||confirm(tr('当前作品有未保存的改动。确定放弃并切换吗？'))}
$('gallery').onclick=()=>{stop();$('reuseLabel').hidden=!P.actors.length&&!repertory.has(P.actor);$('library').showModal()};
presets.forEach(([title,sub,create])=>{const b=button('',()=>{if(okLeave()){$('library').close();const w=create();if($('keepActor').checked&&(P.actors.length||repertory.has(P.actor))){w.actors=P.actors;w.actor=P.actor}loadProject(w)}});b.append(el('b',title),el('small',sub));$('presets').append(b)});
$('more').onclick=$('help').onclick=()=>{stop();$('utility').showModal()};
$('plan').onclick=()=>exportPlan(false);$('subs').onclick=()=>exportPlan(true);
$('save').onclick=()=>{stop();checkProject(P);download((P.title||'Rivet')+'.rivet.json',JSON.stringify(P));dirty=false;status();notify(tr('已请求下载作品，请保留下载的文件。'))};
$('open').onclick=()=>{stop();$('project').click()};
$('project').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>48*1024*1024)throw Error(tr('文件超过 48 MB'));
  const w=JSON.parse(await f.text());checkProject(w);dailyValidate(w);
  let actors=new Map(),audio=new Map();
  for(const a of w.actors){const im=await loadImage(a.data);if(im.naturalWidth*im.naturalHeight>25000000)throw Error(tr('角色原图过大'));actors.set(a.id,puppet(cropped(im,a),a.boxes,protector(cropped(im,a),a.boxes,a)))}
  for(const l of w.lines)if(l.key&&!clips.has(l.key)&&!audio.has(l.key))audio.set(l.key,await decode(l.key));
  if(!okLeave())return;visitors=actors;for(const [k,a] of audio)clips.set(k,a);loadProject(w);notify(tr('已打开作品'))
 }catch{notify(tr('无法打开文件。请选择本版保存的完整 .rivet.json 工程。'))}
};
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||dailyPending)return;
 if(front()){if(e.key==='Escape')stop();return}
 if(document.body.classList.contains('full')){
  if(e.key==='Escape')dailyExit();
  if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)run('all')}
  return
 }
 if(e.key==='Escape'){stop();document.body.classList.remove('full');return}
 if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 if(e.key===' '){e.preventDefault();if(!e.repeat)run()}
 if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click();
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
