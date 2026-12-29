// Seconds from the start of each shot. Dialog is timed from decoded sound.
// Keep the viewer's interval unchanged. Only expand other tails for motion.
function shotFloor(scene,n){
 const floors={
  hair:[1.7,0,1.05],access:[0,1.25,2.95],duel:[1.28,0,1.35],
  crown:[0,2.04,1.6],portrait:[1.25,0,2.12],luck:[0,1.28,2.07],
  shift:[0,1.38,1.84],night:[0,2.65],toast:[0,0,2],bite:[1.95,0,1.72,0]
 };
 if(!Object.hasOwn(floors,scene)||n>floors[scene].length)throw Error(tr('缺少分镜 ')+scene);
 return floors[scene][n-1];
}
function directShot(scene,n,l,at,end,total){
 const start=l.lead,mid=(start+end)/2;
 if(scene==='hair'){
  if(n===1){
   at(0,4,3,6,0,{brow:-.46,smile:-.48,lag:.27});
   at(.42,5,0,0,0,{brow:-.22});at(total-.39,4,1);
  }else if(n===2){
   at(0,4,3,0,0,{smile:-.38});at(end+.06,1,3,2,3,{eye:-.56,lag:.24,glow:.17});
   at(end+1.11,0,4,0,0,{eye:-.52,smile:.5});
  }else{
   at(0,0,3,0,0,{smile:.26});at(.26,2,0,0,0,{smile:.55,brow:.38});
   at(total-.48,1,0,0,0,{eye:.25});
  }
 }else if(scene==='access'){
  if(n===1){
   at(0,0,0,0,0,{smile:-.47});at(mid,4,4,0,8,{shine:'stay',glow:0,smile:-.4});
  }else if(n===2){
   at(0,0,0,5,5,{lag:.14,glow:0,smile:-.35});
   at(total-.31,0,0,0,0,{smile:-.45});
  }else{
   at(0,4,1,0,0,{smile:-.35});at(1.01,0,0,1,0,{lag:.06,brow:.24,smile:-.46});
   at(total-.55,5,0,0,0,{eye:.16,smile:.2});
  }
 }else if(scene==='duel'){
  if(n===1){
   at(0,2,1);at(mid,4,2);at(total-.31,0,0,0,0,{eye:.25});
  }else if(n===2){
   at(0,2,0);at(mid,4,0,0,0,{eye:.22});
   // Start after the last syllable even on the 100 ms RS2 grid.
   at(end+.05,1,1,3,6,{lag:.09,glow:.32,eye:.32});
  }else{
   at(0,1,1,0,0,{eye:.32});at(.32,2,0,0,0,{brow:.56});at(total-.38,4,0,0,0,{smile:.41});
  }
 }else if(scene==='crown'){
  if(n===1){
   at(0,5,3,2,0,{lag:.21});
   at(mid,4,3,0,0,{smile:-.32});at(end+.42,0,3,0,0,{eye:-.34,smile:-.39});
  }else if(n===2){
   at(0,0,3,1,1,{lag:.22,glow:.25,smile:-.25});at(1.14,0,0,0,0,{smile:-.32});
  }else{
   at(0,5,1,0,0,{brow:.13});at(mid,4,0,0,0,{eye:-.34});
   at(end+.04,0,0,0,0,{brow:.24,smile:-.5});
  }
 }else if(scene==='portrait'){
  l.holdEyes=true;
  if(n===1){
   at(0,2,0);at(mid,0,0,0,0,{eye:.46,smile:.31});
  }else if(n===2){
   at(0,0,0,0,0,{eye:.65,smile:.44});
   at(end+.06,7,0,0,7,{glow:0});at(end+.51,3,0,0,0,{eye:.25});
  }else{
   at(0,6,4,2,0,{lag:.18});at(mid,5,1);at(total-.43,0,0,0,0,{smile:.36,brow:.21});
  }
 }else if(scene==='luck'){
  if(n===1){
   at(0,2,2,4,0,{lag:.24});at(mid,4,4);at(end+.84,0,4,0,0,{smile:.35});
  }else if(n===2){
   at(0,4,4);at(mid,2,4,0,0,{eye:-.2,smile:.26});at(total-.32,0,4);
  }else{
   at(0,1,4,5,1,{lag:.17,glow:.26});at(1.06,0,0,0,0,{smile:.58,eye:-.13});
  }
 }else if(scene==='shift'){
  if(n===1){
   at(0,4,4,0,0,{smile:-.4});at(mid,0,0,0,0,{smile:-.44});
   at(end,4,4,0,0,{eye:-.12});
  }else if(n===2){
   at(0,0,4,5,6,{glow:0,lag:.36,smile:-.38});at(.94,0,0,0,0,{smile:-.4});
  }else{
   at(0,0,0,0,0,{smile:-.41});at(mid,5,2,0,0,{smile:.27});
   at(end+.06,4,0,0,0,{brow:.23,smile:.18});
  }
 }else if(scene==='night'){
  if(n===1){
   at(0,0,4,0,0,{eye:-.23,smile:.18});at(end+.7,0,0,0,0,{eye:-.3,smile:.28});
  }else{
   at(0,0,0,2,9,{lag:.34,glow:0,shine:'stay',eye:-.33,smile:.42});
   at(total-.39,0,0,0,0,{eye:-.33,smile:.42});
  }
 }else throw Error(tr('缺少分镜 ')+scene);
}

