// Two native actors + a local 3-patch puppet. No URL is resolved from a project.
const $=id=>document.getElementById(id);
function loadImage(src){const i=new Image();i.src=src;return i.decode().then(()=>i)}
let rivet;
const moods=[
 ['放松',{}],['开心',{smile:1,left:.44,right:.44,joy:.92,browL:.4,browR:.4}],
 ['好奇',{question:1,browL:.7,browR:.35,smile:.14,left:1.1,right:1.1}],
 ['惊喜',{smile:.5,browL:.98,browR:.98,left:1.24,right:1.24,round:.97,aperture:.62,focus:.9}],
 ['思考',{browL:.6,browR:-.12,smile:-.08,left:.8,right:.8,question:.42}],
 ['无奈',{left:.44,right:.44,browL:-.22,browR:.45,smile:-.32,frown:.3}],
 ['委屈',{smile:-.88,worry:1,browL:.32,browR:.32,left:.8,right:.8}],
 ['眨眼',{left:.02,right:1,smile:.86,joy:.32,browR:.45}]
];
const targets=[['正前',0,0],['向左',-.92,0],['向右',.92,0],['向上',0,-.93],['向下',0,.87]];
const moves=['不动','抬头','低头','左转','右转','点头','摇头'];
const bulbs=['#86908b','#ffbd52','#ff8668','#f89bc3','#b9a2ff','#81cfff','#59ddb2','#f4f5df','#ff2222','#c58045'];
const lightNames=['关闭','琥珀','珊瑚','粉红','浅紫','天空','薄荷','暖白','红灯','夜灯'];
function neutral(b){const a={...BASE,...moods[b.m][1]};
 a.x=targets[b.g][1];a.y=targets[b.g][2];
 for(const k of ['left','right'])a[k]=clamp(a[k]+b.eye,0,1.26);
 for(const k of ['browL','browR'])a[k]=clamp(a[k]+b.brow,-.6,1);
 a.smile=clamp(a.smile+b.smile,-1,1);a.clearance=Math.max(0,a.left-1,a.right-1)*14;return a}
function drawCat(g,s){
 g.save();g.setTransform(g.canvas.width/320,0,0,g.canvas.height/240,0,0);
 const dot=(x,y,w,h,c)=>{if(w<=0||h<=0)return;g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()};
 const ink='#322137',cream='#fff0ca';
 const stroke=(d,col,w)=>{g.lineWidth=w;g.strokeStyle=col;g.lineCap='round';g.stroke(new Path2D(d))};
 g.fillStyle='#acdcc9';g.fillRect(0,0,320,240);
 pen(g,'M6 99 Q-5 -30 32 4 L111 46H210L288 4 Q325 -30 314 99Z','#ed8945');
 pen(g,'M21 84 L23 19 L84 61 L233 61 L297 19 L300 84Z','#c35a4c');
 dot(160,143,174,130,'#faad53');dot(160,191,156,86,cream);
 for(let i=-1;i<=1;i++)dot(160+29*i,21,9,i?22:34,'#d57236');
 for(const i of [-1,1]){
  g.save();g.translate(160+i*75,116);g.scale(i,1);
  dot(32,45,25,12,'#ffb29d');let open=i<0?s.left:s.right;
  let br= -41-(i<0?s.browL:s.browR)*12;
  stroke('M-24 '+(br+6*s.frown-15*s.worry)+' Q-4 '+(br-11)+' 18 '+br,ink,6);
  if(open<.14||s.joy>.8)stroke('M-23 5 Q0 '+(s.joy>.6?-24:12)+' 23 5',ink,7);
  else{g.scale(1,open);dot(0,0,30,31,ink);dot(0,1,26,26,'#fff8db');dot(s.x*10*i,s.y*7,17,21,ink);dot(s.x*10*i-6,s.y*7-9,5,5,'#fff');}
  g.restore()
 }
 dot(160,151,10,6,ink);
 const w=(1-.57*s.round)*(22+10*s.smile),y=177,dy=16*s.smile;
 let d='M'+(160-w)+' '+(y-dy)+' Q160 '+(y+dy)+' '+(160+w)+' '+(y-dy);
 if(s.aperture>.02){pen(g,d+' Q160 '+(y+dy+60*s.aperture)+' '+(160-w)+' '+(y-dy),ink);if(s.aperture>.45)dot(160,178+21*s.aperture,w*.48,5*s.aperture,'#fc8f86')}
 stroke(d,ink,5);g.restore()
}
const boxKeys=['left','right','mouth'];
function fitBox(v){
 const w=clamp(Math.round(v[2]),12,152),h=clamp(Math.round(v[3]),6,140);
 return [clamp(Math.round(v[0]),w/2,320-w/2),clamp(Math.round(v[1]),h/2,240-h/2),w,h]
}
function cropped(i,r){
 const c=canvas(320,240),g=c.getContext('2d'),k=Math.max(320/i.naturalWidth,240/i.naturalHeight)*r.z;
 g.fillStyle='#ffe9cb';g.fillRect(0,0,320,240);
 g.drawImage(i,160+r.x-i.naturalWidth*k/2,120+r.y-i.naturalHeight*k/2,i.naturalWidth*k,i.naturalHeight*k);return c
}
function puppet(src,boxes,guard=protector(src,boxes,{z:1,x:0,y:0})){
 const c=canvas(320,240),g=c.getContext('2d');g.drawImage(src,0,0);
 const img=g.getImageData(0,0,320,240),data=img.data;
 const original=new Uint8ClampedArray(data);
 const parts=boxes.map(([cx,cy,w,h],partsIndex)=>{
  const x=Math.round(cx-w/2),y=Math.round(cy-h/2),patch=canvas(w,h),p=patch.getContext('2d');
  const piece=p.createImageData(w,h),{skin,neon}=featurePalette(original,x,y,w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const off=4*((j+y)*320+i+x),k=4*(j*w+i);
   
   const a=featureMatte(original,off,i,j,w,h,skin,partsIndex<2);
   for(let ch=0;ch<3;ch++){
    const back=featureBack(original,x,y,w,h,i,j,skin,ch);
    piece.data[k+ch]=lerp(original[off+ch],back,guard.mask[off+3]/255);
    data[off+ch]=lerp(data[off+ch],back,a)
   }
piece.data[k+3]=a*255
  }
  p.putImageData(piece,0,0);return {cx,cy,w,h,patch,neon}
 });
 g.putImageData(img,0,0);
 return (d,s)=>{
  d.save();d.setTransform(d.canvas.width/320,0,0,d.canvas.height/240,0,0);d.drawImage(c,0,0);
  parts.forEach(({cx,cy,w,h,patch,neon},i)=>{
   d.save();d.translate(cx,cy);
   if(i<2){
    const open=i?s.right:s.left;d.translate(0,-(i?s.browR:s.browL)*h*.085);
    d.rotate((i?1:-1)*(s.worry*.13-s.frown*.1)+s.question*.06);
    if(open<.19||s.joy>.8){
     const arc=(s.joy>.6?-.41:.24)*h,ink=clamp(.17*h,3,10);
     d.beginPath();d.moveTo(-w*.41,1);d.quadraticCurveTo(0,arc-ink*.5,w*.41,1);
     d.quadraticCurveTo(0,arc+ink*.5,-w*.41,1);d.fillStyle=neon||'#46262c';d.fill()
    }else{
     
     // Shift solid pupils as well as irises. Leave very wide outlines in place.
     if(w<88)d.translate(s.x*Math.min(6,w*.09),s.y*Math.min(4,h*.06));
     const dx=(w>=100&&h>=100?.077:.115)*s.x;
     const X=[-w/2,(-.21+dx)*w,(.21+dx)*w,w/2];
     const Y=[-.5,-.21+.11*s.y,.21+.11*s.y,.5].map(y=>y*h*open);
     const u=[0,.29,.71,1];
     for(let j=0;j<3;j++)for(let k=0;k<3;k++){
      d.drawImage(patch,w*u[k],h*u[j],w*(u[k+1]-u[k]),h*(u[j+1]-u[j]),X[k],Y[j],X[k+1]-X[k]+.3,Y[j+1]-Y[j]+.3)
     }
    }
   }else{
    const a=s.aperture;d.scale((1-.42*s.round)*(.9+s.smile*.19),1);
    if(a<.06 && s.worry>.65){
     d.beginPath();d.moveTo(-w*.41,h*.14);
     d.quadraticCurveTo(0,-Math.max(5,h*.61),w*.41,h*.14);
     d.lineWidth=clamp(h*.24,2.5,6);d.lineCap='round';
     d.strokeStyle=neon||'#522d37';d.stroke()
    }else if(a<.06){
     for(let x=0;x<w;x++){const y=-(s.smile-.46)*(Math.pow(x/w-.5,2)-.048)*h*1.65;d.drawImage(patch,x,0,1,h,x-w/2,y-h/2,1,h)}
    }else{
     const hh=clamp(h*.26+w*.19,5,24)*a;
     const lip=w*.44,tip=-s.smile*hh*.46;
     d.beginPath();d.moveTo(-lip,tip);d.bezierCurveTo(-lip*.75,-hh*.6,lip*.75,-hh*.6,lip,tip);
     d.bezierCurveTo(lip*.69,hh*1.24,-lip*.69,hh*1.24,-lip,tip);
     d.fillStyle=neon?'#112362':'#5f2e32';d.fill();d.strokeStyle=neon||'#6b372e';d.lineWidth=neon?5:1.7;d.stroke();d.clip();
     d.beginPath();d.ellipse(0,hh*.91,w*.31,hh*.42,0,0,7);d.fillStyle=neon||'#ec8383';d.fill()
    }
   }
   d.restore()
  });d.drawImage(guard.layer,0,0);d.restore()
 }
}
let visitors=new Map();
function actorName(id=P.actor){return id==='pilot'?'Rivet':id==='cat'?tr('杏仁'):(repertory.has(id)&&ui!=='zh'?labels.faces[id][ui==='ja'?1:0]:repertory.get(id)?.name)||P.actors.find(a=>a.id===id)?.name||tr('新角色')}
function portrait(g,s,id=P.actor){if(id==='pilot')paint(g,rivet,s);else if(id==='cat')drawCat(g,s);else (repertory.get(id)?.draw||visitors.get(id))?.(g,s)}
const defaultBoxes=()=>[[85,116,98,53],[239,114,94,52],[165,198,88,24]];
let draft=null,drag=null,photoFrame=0;
// Layer a stationary foreground above the actor. Brush samples are stored in image coordinates.
function protector(src,boxes,a){
 const c=canvas(320,240),h=c.getContext('2d',{willReadFrequently:true}),im=src.getContext('2d').getImageData(0,0,320,240),p=im.data;
 const shade=h.createImageData(320,240),out=shade.data;
 if(a.guard!==false){
  // Trace strands down from above the eye. Stop where color changes or the iris starts.
  for(const [cx,cy,w,b] of boxes.slice(0,2)){
   const localPalette=featurePalette(p,Math.round(cx-w/2),Math.round(cy-b/2),w,b);
   // Flat bright fields are face paint, not stray hair. Explicit brush strokes still apply.
   if(localPalette.reverse || w>=100 && b>=100 && b/w>.85 && b/w<1.2)continue;
   const top=Math.max(0,Math.round(cy-b*.5)),stop=Math.min(239,Math.round(cy+b*.43));
   // Include strands entering through either side of an eye, bounded by strong edges.
   for(let y=top;y<Math.min(240,cy+b*.51);y++)for(let side of [-1,1]){
    const edge=Math.round(cx+side*(w*.5+3));
    if(edge<0||edge>=320)continue;
    const k=(y*320+edge)*4;
    if(p[k+2]-p[k]<14||p[k+2]<57||p[k+2]>230)continue;
    for(let j=0;j<w*.25;j++){
     const x=edge-side*j;
     const i=4*(y*320+x);
     if(p[i+2]-p[i]<8||Math.abs(p[i+2]-p[k+2])>85)break;
     out[i+3]=255
    }
   }
   for(let x=Math.max(0,Math.floor(cx-w*.56));x<Math.min(320,cx+w*.56);x++){
    let start=Math.max(0,top-Math.max(6,Math.round(b*.31))),avg=null;
    for(let y=start;y<stop;y++){
     let i=4*(y*320+x),r=p[i],g=p[i+1],blue=p[i+2],bright=(r+g+blue)/3;
     if(bright>199||Math.abs(r-localPalette.skin[0])+Math.abs(g-localPalette.skin[1])+Math.abs(blue-localPalette.skin[2])<50||r>g+14&&r>blue+14&&r>110)break;
     if(!avg)avg=[r,g,blue];
     if(Math.hypot(avg[0]-r,avg[1]-g,avg[2]-blue)>106)break;
     if(y>top+b*.15&&Math.abs(x-cx)<w*.28)break;
     out[i+3]=255
    }
   }
  }
 }
 h.putImageData(shade,0,0);
 for(const [kind,width,...points] of a.strokes||[]){
  h.globalCompositeOperation=kind?'source-over':'destination-out';h.lineWidth=width*a.z;h.lineCap=h.lineJoin='round';h.strokeStyle='#fff';h.beginPath();
  for(let i=0;i<points.length;i+=2){
   const x=160+a.x+points[i]*a.z,y=120+a.y+points[i+1]*a.z;
   if(!i){h.moveTo(x,y);h.lineTo(x+.01,y)}else h.lineTo(x,y)
  }h.stroke()
 }
 h.globalCompositeOperation='source-over';
 const mask=h.getImageData(0,0,320,240).data;
 const indicator=canvas(320,240),v=indicator.getContext('2d');v.drawImage(c,0,0);v.globalCompositeOperation='source-in';v.fillStyle='#00dbbdcc';v.fillRect(0,0,320,240);
 h.globalCompositeOperation='source-in';h.drawImage(src,0,0);h.globalCompositeOperation='source-over';
 return {layer:c,mask,indicator}
}
// The most common shade around the feature is a better prior than a skin-tone range.
// Sample all four edges so a blush or muzzle on just one side cannot dominate.
function featurePalette(p, x, y, w, h) {
 const samples = [], luminance = c => .25*c[0]+.60*c[1]+.15*c[2];
 function take(px,py) {
   if(px<0||py<0||px>=320||py>=240) return;
   const o=(py*320+px)*4;
   samples.push([p[o],p[o+1],p[o+2]]);
 }
 for (const n of [2,4]) {
   for(let i=1;i<w;i+=3){take(x+i,y-n);take(x+i,y+h+n-1)}
   for(let j=1;j<h;j+=3){take(x-n,y+j);take(x+w+n-1,y+j)}
 }
 if(!samples.length) samples.push([255,223,210]);
 const dist=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
 let center=samples[0],best=-1;
 for (let n=0;n<samples.length;n+=3) {
   let value=0;
   for (const c of samples) value+=Math.max(0,1-dist(c,samples[n])/34);
   if(value>best){best=value;center=samples[n]}
 }
 const cluster=samples.filter(c=>dist(c,center)<22);
 const skin=[0,1,2].map(k=>Math.round(cluster.reduce((a,c)=>a+c[k],0)/cluster.length));
 const light=luminance(skin);
 let bright=0, hits=0;
 const ink=[0,0,0];
 for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2) {
   const offset=4*((y+j)*320+x+i);
   const l=.25*p[offset]+.6*p[offset+1]+.15*p[offset+2];
   if(l>Math.max(108,light+75)) {
     bright++;
     for(let k=0;k<3;k++)ink[k]+=p[offset+k];
   }
   hits++;
 }
 const reverse=light<88 && bright>hits*.09;
 const neon=reverse?'rgb('+ink.map(x=>Math.round(x/bright)).join(',')+')':null;
 return {skin,reverse,neon}
}
function featureMatte(p,o,i,j,w,h,skin,eye) {
 const contrast=Math.max(Math.abs(p[o]-skin[0]),Math.abs(p[o+1]-skin[1]),Math.abs(p[o+2]-skin[2]));
 const edge=Math.min(i+1,w-i,j+1,h-j);
 const radius=Math.hypot((i+.5)*2/w-1,(j+.5)*2/h-1);
 // Corner decorations near very large circular eyes should stay attached to the face.
 const round=eye&&w>=100&&h>=100&&h/w>.85&&h/w<1.2;
 const limit=round?clamp((1.045-radius)/.038):1;
 const feather=clamp(edge/Math.min(6,Math.min(w,h)*.24));
 // Preserve the original fur and gradients in the corners of button eyes.
 const soft=eye&&w<92&&h>=w*.84?clamp((1.17-radius)/.3):1;
 const a=lerp(feather*soft,1,clamp((contrast-19)/30));
 return limit*a
}
function featureBack(p,x,y,w,h,i,j,skin,ch) {
 const ref=skin[ch];
 function delta(px,py){
   if(px<0||py<0||px>=320||py>=240) return 0;
   const o=(py*320+px)*4;
   const diff=Math.max(Math.abs(skin[0]-p[o]),Math.abs(skin[1]-p[o+1]),Math.abs(skin[2]-p[o+2]));
   return (p[o+ch]-ref)*clamp((52-diff)/28);
 }
 const top=delta(x+i,y-2),bottom=delta(x+i,y+h+1);
 const left=delta(x-2,y+j),right=delta(x+w+1,y+j);
 return ref+.28*(lerp(top,bottom,(j+.5)/h)+lerp(left,right,(i+.5)/w))
}

let brush=0,guardArt;
function tool(k){
 brush=k;
 ['boxTool','paintTool','eraseTool'].forEach((id,i)=>$(id).classList.toggle('on',i===k));
 $('photoCanvas').style.cursor=k?'crosshair':'move';
 $('guardWidth').hidden=!k
}
function strokePoint(x,y){
 const [u,v]=[(x-160-draft.x)/draft.z,(y-120-draft.y)/draft.z];
 const s=draft.strokes.at(-1);
 if(s.length>2&&Math.hypot(s.at(-2)-u,s.at(-1)-v)<1/draft.z||s.length>=4002)return;
 s.push(+u.toFixed(2),+v.toFixed(2));align()
}
function protectTools(){
 $('boxTool').onclick=()=>tool(0);$('paintTool').onclick=()=>tool(1);$('eraseTool').onclick=()=>tool(2);
 $('clearTool').onclick=()=>{draft.strokes=[];align()};
 $('guardUndo').onclick=()=>{draft.strokes.pop();align()};
 $('guard').onchange=()=>{draft.guard=$('guard').checked;align()};
 $('checkBlink').onclick=()=>{$('checkBlink').classList.toggle('on');$('checkBlink').textContent=$('checkBlink').classList.contains('on')?tr('恢复试演'):tr('检查闭眼')};
 $('fitFace').onclick=()=>{Object.assign(draft,{x:0,y:0,z:1});locateNow(true)};
}
function validGuard(a){
 return (a.guard===undefined||typeof a.guard==='boolean')&&(!('strokes'in a)||
  Array.isArray(a.strokes)&&a.strokes.length<=120&&a.strokes.every(s=>Array.isArray(s)&&s.length>=4&&s.length<=4002&&s.length%2===0&&(s[0]===0||s[0]===1)&&s[1]>=1&&s[1]<=64&&s.every(v=>Number.isFinite(v)&&Math.abs(v)<1800)))
}
function locateNow(frame=false){
 function find(){return rivetLocateV1(cropped(draft.src,draft).getContext('2d').getImageData(0,0,320,240))}
 let hit=find(),framed=false;
 if(frame&&hit&&hit.gap<109&&hit.confidence>=.55){
  const z=clamp(143/hit.gap,1,3);
  const x=clamp((160-(hit.left[0]+hit.right[0])/2)*z,-280,280),y=clamp(130+(120-(hit.left[1]+hit.right[1])/2)*z-120,-210,210);
  Object.assign(draft,{z,x,y});const second=find();
  if(second&&Math.abs(second.gap-hit.gap*z)<.28*hit.gap*z){hit=second;framed=true}
  else Object.assign(draft,{x:0,y:0,z:1})
 }
 $('zoom').value=draft.z;
 if(hit){
  draft.boxes=boxKeys.map(k=>fitBox(hit[k]));
  $('fitInfo').textContent=(framed?tr('已放大脸部。'):'')+(hit.confidence>=.68?tr('已找到双眼和嘴。请检查闭眼时刘海是否稳定。'):tr('定位把握较低，请核对三个框，尤其是嘴。'))
 }else $('fitInfo').textContent=tr('没认准。请先放大到脸部，点「定位五官」，或直接拖动三个框。');
 align()
}

function align(){
 const c=cropped(draft.src,draft),g=$('photoCanvas').getContext('2d');guardArt=protector(c,draft.boxes,draft);draft.draw=puppet(c,draft.boxes,guardArt);$('guardUndo').disabled=$('clearTool').disabled=!draft.strokes.length;
 g.setTransform(2,0,0,2,0,0);g.drawImage(c,0,0);g.drawImage(guardArt.indicator,0,0);
 draft.boxes.forEach(([x,y,w,h],i)=>{
  g.lineWidth=2;g.strokeStyle=i===2?'#ff9b40':'#0af2ca';g.shadowColor='#0009';g.shadowBlur=3;
  g.strokeRect(x-w/2,y-h/2,w,h);g.fillStyle=g.strokeStyle;g.fillRect(x+w/2-4,y+h/2-4,8,8);
  g.fillStyle='#132b26';g.font='bold 10px system-ui';g.fillRect(x-w/2,Math.max(0,y-h/2-14),26,14);g.fillStyle='white';g.fillText([tr('左眼'),tr('右眼'),tr('嘴巴')][i],x-w/2+2,Math.max(11,y-h/2-3))
 })
}
async function showPhoto(src,prev,name,libraryOnly=false){
 stop();const im=await loadImage(src);if(im.naturalWidth*im.naturalHeight>25000000)throw Error(tr('图片过大，请先缩小'));
 draft={src:im,data:src,x:0,y:0,z:1,boxes:defaultBoxes(),guard:true,...prev,strokes:structuredClone(prev?.strokes||[])};
 $('name').value=prev?.name||name.slice(0,20);$('zoom').value=draft.z;
 tool(0);$('guard').checked=draft.guard;$('checkBlink').textContent=tr('检查闭眼');$('checkBlink').classList.remove('on');if(prev){align();$('fitInfo').textContent=tr('在原来的框上继续微调。')}else locateNow(true);
 if(libraryOnly)return draft;
 if(!$('photo').open)$('photo').showModal();
 cancelAnimationFrame(photoFrame);
 function tick(t){if(!$('photo').open)return;const a=$('checkBlink').classList.contains('on')?.34:(t%3000)/3000;
  draft.draw($('testFace').getContext('2d'),{...BASE,x:Math.sin(a*Math.PI*2),left:a>.3&&a<.36?0:1,right:a>.3&&a<.36?0:1,aperture:$('checkBlink').classList.contains('on')?0:Math.max(0,Math.sin(a*27))*.73});
  photoFrame=requestAnimationFrame(tick)}
 photoFrame=requestAnimationFrame(tick)
}
function photoPoint(e){const r=$('photoCanvas').getBoundingClientRect();return [(e.clientX-r.left)*320/r.width,(e.clientY-r.top)*240/r.height]}
$('photoCanvas').onpointerdown=e=>{
 const [x,y]=photoPoint(e);
 if(brush){if(draft.strokes.length>=120)return notify(tr('已达到 120 笔，请撤销或清空笔迹。'));
   drag={paint:true};e.currentTarget.setPointerCapture(e.pointerId);draft.strokes.push([brush===1?1:0,+$('guardWidth').value/draft.z]);strokePoint(x,y);return}
 drag={x,y,x0:draft.x,y0:draft.y,index:-1};e.currentTarget.setPointerCapture(e.pointerId);
 draft.boxes.forEach(([cx,cy,w,h],index)=>{
  let scale=Math.hypot(x-cx-w/2,y-cy-h/2)<9;
  if(scale||Math.abs(x-cx)<w/2&&Math.abs(y-cy)<h/2)Object.assign(drag,{index,cx,cy,w,h,scale})
 })
};
$('photoCanvas').onpointermove=e=>{
 if(!drag)return;if(drag.paint)return strokePoint(...photoPoint(e));const [x,y]=photoPoint(e),dx=x-drag.x,dy=y-drag.y,{index,cx,cy,w,h}=drag;
 if(index<0){draft.x=clamp(drag.x0+dx,-280,280);draft.y=clamp(drag.y0+dy,-210,210)}
 else draft.boxes[index]=fitBox(drag.scale?[cx+dx/2,cy+dy/2,w+dx,h+dy]:[cx+dx,cy+dy,w,h]);align()
};
$('photoCanvas').onlostpointercapture=()=>drag=null;
$('zoom').oninput=e=>{draft.z=+e.target.value;align()};
$('resetPhoto').onclick=()=>{draft.z=1;draft.x=draft.y=0;$('zoom').value=1;locateNow()};
protectTools();$('locate').onclick=()=>locateNow(false);
$('commitPhoto').onclick=()=>{
 let {x,y,z,boxes,data}=draft;
 let id=draft.id||'user'+Date.now();
 let a={x,y,z,boxes,data,id,guard:draft.guard,strokes:draft.strokes,name:$('name').value.trim()||tr('新角色')};
 const next={...P,actor:id,actors:[...P.actors.filter(r=>r.id!==id),a]};
 if(!fits(next))return;
 $('photo').close();edit(()=>{P=next;visitors.set(id,draft.draw)});tab(false);trial()
};
$('newFace').onclick=$('changePic').onclick=()=>$('pic').click();
$('pic').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(front())openEditor();importPhoto(f)};
async function importPhoto(f){
 try{if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>6*1024*1024)throw Error(tr('请选择 6 MB 内的 JPG、PNG 或 WebP'));
 await showPhoto(await fileURI(f),null,f.name.replace(/\.[^.]+$/,''))}
 catch(err){notify(err.message)}
};
$('adjust').onclick=()=>{const a=P.actors.find(a=>a.id===P.actor);if(a)showPhoto(a.data,a,a.name)};
$('forget').onclick=()=>edit(()=>{P.actors=P.actors.filter(a=>a.id!==P.actor);P.actor='pilot'});

