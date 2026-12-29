// A preset holds an immutable v2 script, never a live AudioBuffer or user actor.
const dailyByKey=new Map(),dailyRows=new Map(),dailyShows=new Map();
const dailyLang={zh:'中文',en:'English',ja:'日本語'};
const dailyId=p=>p?[p.scene,p.voice,p.lang].join('/'):'';
const dailySpec=p=>p&&Object.hasOwn(dailyPack.scenes,p.scene)?dailyPack.scenes[p.scene]:null;
let dailyPending=false,directEntry=false;
function dailyShow(p){
 const {scene,voice,lang}=p,rows=dailyRows.get(dailyId(p)),spec=dailySpec(p);
 const toast=scene==='toast',title=[showLabel(scene,'title',lang),voiceLabel(voice,false,lang),dailyLang[lang]].join(' · ');
 const lines=rows.map(({text,key,index:n,seconds})=>{
  const secs=clips.get(key)?.c.duration??seconds;
  const l=line(text,key,[],false,Math.max(.5,secs));
  l.spoken=text;
  l.lead=n===1?.35:n===spec.after+1?0:n===2?.15:.1;
  l.tail=n===spec.after?spec.gap:n===rows.length?.65:.35;
  const min=shotFloor(scene,n);
  if(n!==spec.after)l.tail=Math.max(l.tail,Math.ceil((min-l.lead-secs)*20)/20);
  const end=l.lead+secs,total=end+l.tail;
  const at=(s,m,g=0,op=0,lamp=0,tweaks={})=>{
   const t=l.beats.length?clamp(Math.round(100*s/total),Math.round(100*l.beats.at(-1).t)+1,98)/100:0;
   l.beats.push(Object.assign(beat(m,g,op,lamp,t),tweaks));
  };
  if(!toast&&scene!=='bite')directShot(scene,n,l,at,end,total);
  else if(toast&&n===1){
   at(0,0,4,0,0,{eye:-.2});
   at(.27,0,0,0,0,{brow:.17,smile:.22});
  }else if(toast&&n===2){
   // Eyes find the cup first. Return the gaze while the head is still turned.
   const look=end-1.12;
   at(0,0);
   at(look,2,2,4,0,{lag:.22,smile:.25});
   at(end+.07,0,0,0,0,{smile:.27,brow:.08});
  }else if(toast){
   at(0,1,0,5,5,{lag:.05,glow:.4,eye:.15});
   at(1.05,0,0,0,0,{smile:.42,brow:.1});
  }else if(n===1){
   at(0,4,2,4,0,{lag:.21});
   at(.56,4,4,0,0,{eye:.05});
   at(total-.36,0);
  }else if(n===2){
   at(0,0,0,0,0,{smile:.27});
   at(.14,1,0,0,0,{eye:.25});
   at(end+.22,0,2,0,0,{smile:.12});
   at(end+.84,4,2);
  }else if(n===3){
   at(0,3,0,1,1,{lag:.02,glow:.06});
   at(Math.max(.51,end),2,0,0,0,{brow:.05});
   at(total-.41,4,4,0,0,{smile:.24});
  }else{
   at(0,4,4,0,0,{smile:.24});
   at(.18,2,0,0,0,{smile:.45,eye:-.12});
   at(end-.11,0,0,0,0,{smile:.36,eye:-.17,brow:.19});
  }
  return l;
 });
 return {...work(title,lines),show:{...p}};
}
function dailyValidate(w){
 const p=w.show;
 delete w.show;
 if(p&&[p.scene,p.voice,p.lang].every(x=>typeof x==='string'&&!x.includes('/'))&&dailyRows.has(dailyId(p)))
  w.show={scene:p.scene,voice:p.voice,lang:p.lang};
}
function dailyRestore(w){
 if(!w.show)return;
 const id=dailyId(w.show);
 if(!dailyShows.has(id))dailyShows.set(id,dailyShow(w.show));
}
function dailyBase(){return dailyShows.get(dailyId(P.show))}
function dailyEdited(base){
 if(!base||P.title!==base.title||P.lines.length!==base.lines.length)return true;
 return P.lines.some((l,i)=>{
  const original=base.lines[i];
  return Object.keys(original).some(k=>k!=='beats'&&l[k]!==original[k])||
   JSON.stringify(l.beats)!==JSON.stringify(original.beats)||l.taped||l.tone!==undefined;
 });
}
function dailySync(){
 const base=dailyBase(),p=base?.show,spec=dailySpec(p);
 $('scene').value=p?.scene||'';
 $('voice').value=p?.voice||Object.keys(dailyPack.voices)[0];
 $('lang').value=p?.lang||'zh';
 $('lang').disabled=!base;$('voice').disabled=!base;

 $('recommend').disabled=!base||p.voice===spec.pick;
 $('recommend').textContent=!base?tr('导演推荐'):(p.voice===spec.pick?tr('✓ 推荐声 · '):tr('用推荐声 · '))+voiceLabel(spec.pick);
 if(!base){
  $('turn').textContent=tr('自由创作');
  $('tip').textContent=tr('选择预制场景可回到三语剧场，保留当前角色。');
  $('edition').textContent='';return;
 }
 const seconds=P.lines.reduce((sum,l)=>sum+lengthOf(l),0),edited=dailyEdited(base);
 $('turn').textContent=edited?tr('自定义 · 换版前可先保存'):cueText(p.scene);
 $('tip').textContent=showLabel(p.scene,'hint');
 $('edition').title=$('edition').textContent=seconds.toFixed(1)+tr(' 秒　·　')+(edited?tr('已调整剧本或配音'):voiceLabel(p.voice,true));
}
function dailyVoiceState(l){
 const item=dailyByKey.get(l.key);
 $('localFile').disabled=l.listen||active;
 if(!item||l.listen||l.spoken===undefined)return;
 const who=voiceLabel(item.voice);
 $('context').textContent=stale(l)?tr('改词后请自录或导入新音频'):l.source==='audio'?tr('预制 · ')+who:tr('当前句静音');
}
function dailyCue(t,freeze){
 const box=$('cue'),base=dailyBase(),spec=dailySpec(base?.show),l=current();
 box.hidden=true;
 if(!spec||freeze!==-1||index+1!==spec.after||!playing||!rec(l)||l.key!==base.lines[index].key||
    (document.body.classList.contains('full')&&!$('cueOn').checked))return;
 const remaining=duration()-t;
 if(remaining>l.tail||remaining<=0)return;
 box.textContent=showLabel(base.show.scene,'cue')+'　'+(Math.ceil(remaining*10)/10).toFixed(1)+' s';
 box.hidden=false;
}
async function dailyLoad(p){
 const id=dailyId(p),rows=dailyRows.get(id);
 // Commit all clips at once. The stock map is trimmed by v2 against P, undo and redo.
 const fresh=await Promise.all(rows.filter(r=>!clips.has(r.key)).map(async r=>[r.key,await decode(r.key)]));
 for(const [key,audio] of fresh)clips.set(key,audio);
 const w=dailyShow(p);checkProject(w);dailyShows.set(id,w);
 return clone(w);
}
async function dailySwitch(recommended=false,actor=P.actor){
 const scene=$('scene').value,spec=dailyPack.scenes[scene];
 if(!spec||dailyPending||active)return dailySync();
 const p={scene,voice:recommended||!dailyBase()?spec.pick:$('voice').value,lang:$('lang').value};
 if(dailyId(P.show)===dailyId(p))return dailySync();
 stop();
 if(dailyEdited(dailyBase())&&!confirm(tr('替换当前剧本、声音和动作，保留头像。可撤销。继续吗？取消可先保存作品。')))return dailySync();
 dailyPending=true;
 const lock=document.querySelectorAll('main,header,#daily');
 lock.forEach(x=>x.inert=true);
 try{
  const w=await dailyLoad(p);
  w.actor=actor;w.actors=[...P.actors];
  if(!fits(w))return;
  edit(()=>{P=w;index=sel=0});tab(false);
 }catch(e){notify(tr('此组合载入失败，请检查声音包和分镜。'));console.error(e)}
 finally{trimClips();dailyPending=false;dailySync();lock.forEach(x=>x.inert=false)}
}
function dailyExit(){
 stop();document.body.classList.remove('full');
 if(document.fullscreenElement===$('stage'))document.exitFullscreen().catch(()=>{});
}
function dailyFull(){
 stop();index=sel=0;render();$('notice').hidden=true;
 document.body.classList.add('full');
 const stage=$('stage');stage.focus({preventScroll:true});
 // Retain viewport mode when native fullscreen is unavailable.
 stage.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{});
}
async function dailyBoot(){
 for(const [id,v] of Object.entries(dailyPack.voices)){
  const opt=new Option(v.name,id);opt.title=v.description;$('voice').add(opt);
 }
 for(const [id,s] of Object.entries(dailyPack.scenes))$('scene').add(new Option(s.title,id));
 for(const row of dailyPack.clips){
  dailyByKey.set(row.key,row);
  const id=dailyId(row);
  if(!dailyRows.has(id))dailyRows.set(id,[]);
  dailyRows.get(id)[row.index-1]=row;
 }
 const scene=Object.keys(dailyPack.scenes)[0];
 // One cold start only. A fragment cannot name an audio file or trigger playback.
 let initial={scene,voice:dailyPack.scenes[scene].pick,lang:'en'};
 const fragment=location.hash.slice(1).replaceAll('&amp;','&');
 let face='mikan';
 const parts=fragment.split('&');
 if(fragment.length<=192&&[3,4].includes(parts.length)){
  const params=new URLSearchParams(fragment),keys=['scene','voice','lang'];
  if(keys.every(k=>params.getAll(k).length===1&&/^[a-z][a-z0-9_-]*$/.test(params.get(k)))){
   const choice=Object.fromEntries(keys.map(k=>[k,params.get(k)]));
   const id=params.get('face');
   if(dailyRows.has(dailyId(choice))&&(parts.length===3||params.getAll('face').length===1)){
    initial=choice;directEntry=true;face='pilot';ui=choice.lang;
    if(id==='cat'||stockFaces.some(item=>item.id===id))face=id;
   }
  }
 }
 P=await dailyLoad(initial);
 await prepareFaces();P.actor=face;
 for(const id of ['scene','voice','lang'])$(id).onchange=()=>dailySwitch();
 $('recommend').onclick=()=>dailySwitch(true);
 $('retake').onclick=()=>run('all');
 $('localFile').onclick=()=>$('audio').click();
 $('film').onclick=dailyFull;
 $('stage').addEventListener('click',e=>{
  if(document.body.classList.contains('full')&&!e.target.closest('button'))run('all');
 });
 document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement&&document.body.classList.contains('full'))dailyExit();
 });
 $('daily').inert=false;
}

