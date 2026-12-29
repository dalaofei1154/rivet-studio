const features={hair:'mikan',access:'pulse',crown:'ink',portrait:'sora',night:'moon'};
const front=()=>document.body.classList.contains('front');
const station=document.querySelector('.theatre');
let hasPlayed=false;
function homeControls(){
 if(!front())return;
 $('homeStop').hidden=!playing;
 $('again').replaceChildren(icon('play'),hasPlayed?local('Play again','再来一次','もう一度'):local('Play scene','播放这场','再生'));
}
function bill(){
 const spec=P.show,scene=spec?.scene,custom=!scene||dailyEdited(dailyBase());
 const duration=P.lines.reduce((a,l)=>a+lengthOf(l),0).toFixed(1);
 $('billing').textContent=[actorName(),!custom?voiceLabel(spec.voice):local('My show','我的作品','自分の作品'),duration+' s'].join('   /   ');
 $('sceneTitle').textContent=custom?P.title:showLabel(scene);
 $('invitation').textContent=custom?local('Rehearse your edit, or select a scene to start a new take.','重演刚才的作品，或另选一场。','編集中の作品を再演するか、別のシーンを選べます。'):showLabel(scene,'hint');
 $('stageNote').textContent=custom?local('Your current project','当前作品','現在の作品'):cueText(scene);
 $('useImage').replaceChildren(icon('plus'),local('Use your image','用自己的图片','自分の画像を使う'));
 $('useImage').title=local('Front-facing character · PNG, JPEG or WebP · up to 6 MB','正面角色图 · PNG、JPEG 或 WebP · 最大 6 MB','正面の画像 · PNG、JPEG、WebP · 6 MB まで');
 $('enterEditor').textContent=local('Open editor','进入导演台','編集する');
 $('homeStop').title=tr('停止');$('homeStop').setAttribute('aria-label',tr('停止'));
 $('pickTitle').textContent=local('Choose a scene','选一场戏','シーンを選ぶ');
 $('autoNote').textContent=local('Select a card to play with sound','点击剧卡即可有声试演','カードを押すと音声付きで再生');
 $('privacy').textContent=local('Offline preview. Follow the scripted cues. No camera or gesture detection.','离线预演，按剧本提示接戏。不开摄像头，不识别动作。','オフライン再生。台本の合図に合わせます。カメラや動作認識は使いません。');
 for(const card of $('cards').children){
  const id=card.dataset.scene;
  card.setAttribute('aria-pressed',String(!custom&&scene===id&&P.actor===features[id]));
  card.querySelector('b').textContent=showLabel(id);
 }
 homeControls();
}
async function chooseScene(scene,play,language=ui){
 if(dailyPending||!front())return;
 const next={scene,voice:dailyPack.scenes[scene].pick,lang:language};
 const unchanged=dailyId(next)===dailyId(P.show)&&P.actor===features[scene]&&!dailyEdited(dailyBase());
 if(!unchanged&&dirty&&!okLeave()){$('homeLang').value=ui;return}
 stop();dailyPending=true;$('home').inert=true;
 try{
  const audio=play?audioEngine().resume():null;
  if(!unchanged){
   const nextProject=await dailyLoad(next);
   nextProject.actor=features[scene];
   visitors=new Map();loadProject(nextProject);
  }
  localize(language);hasPlayed=play;render();bill();
  if(play){await audio;await run('all')}
 }catch(e){notify(local('Could not start. Try playing again.','暂时无法播放，请重试。','再生できません。もう一度お試しください。'));console.error(e)}
 finally{dailyPending=false;$('home').inert=false}
}
function openEditor(){
 stop();document.body.classList.remove('front');
 station.prepend($('stage'));render();window.scrollTo(0,0)
}
function openLobby(){
 stop();document.body.classList.add('front');
 $('marquee').append($('stage'));hasPlayed=false;bill();window.scrollTo(0,0)
}
function setupHome(){
 $('wordmark').append(document.querySelector('header .brand').cloneNode(true));
 for(const [scene,face] of Object.entries(features)){
  const card=button('',()=>chooseScene(scene,true)),img=el('img');
  card.dataset.scene=scene;img.src=stockFaces.find(f=>f.id===face).src;img.alt='';
  const label=el('span','','row');label.append(el('b'),icon('play'));card.append(img,label);$('cards').append(card);
 }
 function switchLanguage(value){
  if(value===ui)return;
  // Only recast a stock card. A saved custom role can have dirty === false.
  const id=P.show?.scene;
  if(Object.hasOwn(features,id)&&P.actor===features[id]&&!P.actors.length&&
     P.show.voice===dailyPack.scenes[id].pick&&!dailyEdited(dailyBase())&&!dirty)
   return chooseScene(P.show.scene,false,value);
  stop();localize(value);render();bill();
 }
 $('homeLang').onchange=e=>switchLanguage(e.target.value);
 for(const b of document.querySelectorAll('[data-ui]'))b.onclick=()=>switchLanguage(b.dataset.ui);
 $('again').onclick=()=>{hasPlayed=true;run('all')};
 $('homeStop').onclick=()=>stop();
 $('useImage').onclick=()=>{stop();$('pic').click()};
 $('enterEditor').onclick=openEditor;$('homeButton').onclick=openLobby;
 localize(ui);
 if(!directEntry)openLobby();
 document.body.classList.remove('starting');
}
