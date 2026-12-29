const repertory=new Map();
async function prepareFaces(){
 // The exact import path, including guard and automatic crop. Skip only the modal.
 for(const {id,voice,name,src} of stockFaces){
  const prepared=await showPhoto(src,null,name,true);
  repertory.set(id,{name,voice,draw:prepared.draw,boxes:prepared.boxes,
    status:$('fitInfo').textContent,framing:[prepared.x,prepared.y,prepared.z]});
 }
 draft=null;
 if(!stockFaces.length)return;
 function thumb(id,width){
  const c=canvas(width,width*.75);
  portrait(c.getContext('2d'),BASE,id);return c;
 }
 for(const [id] of [...repertory].slice(0,4))$('faceStack').append(thumb(id,80));
 $('browseFaces').onclick=()=>{
  stop();
  const pair=$('matchVoice'),available=!!dailyBase();
  pair.disabled=!available;pair.checked=false;
  $('faceHint').textContent=available?tr('换推荐声会重新载入预制剧本。角色库不占八个导入名额。'):tr('可以单独换角色。预制剧场可选推荐声。');
  $('faceGrid').replaceChildren();
  for(const id of [...repertory.keys(),'pilot','cat']){
   const voice=repertory.get(id)?.voice;
   const b=button('',async()=>{
    $('faceLibrary').close();
    if(pair.checked&&voice&&P.show?.voice!==voice){
     $('voice').value=voice;await dailySwitch(false,id);
    }else if(P.actor!==id)edit(()=>P.actor=id);
   },P.actor===id?'on':'');
   b.dataset.face=id;b.setAttribute('aria-pressed',String(id===P.actor));
   b.append(thumb(id,320),el('b',actorName(id)),el('small',voice?tr('推荐 · ')+voiceLabel(voice):tr('沿用当前声音')));
   $('faceGrid').append(b);
  }
  $('faceLibrary').showModal();
 };
 $('faceImport').onclick=()=>{$('faceLibrary').close();$('pic').click()};
}

