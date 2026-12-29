// Rivet layered portrait.
// 320x240 local coordinates. The original brushwork remains the registration plate.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const lerp=(a,b,t)=>a+(b-a)*t
const ease=t=>(t=clamp(t),t*t*(3-2*t))
function curve(t,ks){
  if(t<=ks[0][0])return ks[0][1]
  for(let i=1;i<ks.length;i++){
    const [u,a]=ks[i-1],[v,b]=ks[i]
    if(t<v)return lerp(a,b,ease((t-u)/(v-u)))
  }
  return ks.at(-1)[1]
}
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function sample(img){
 const c=canvas(img.width,img.height),x=c.getContext('2d')
 x.drawImage(img,0,0)
 return x.getImageData(0,0,c.width,c.height)
}
const pen=(ctx,path,fill)=>{ctx.fillStyle=fill;ctx.fill(new Path2D(path))}
function prepare(I){
 const face=canvas(320,240),ctx=face.getContext('2d')
 const clean=sample(I.src13),p=clean.data,src=p.slice(),shut=sample(I.src18).data
 const brows=[]
 for(let i=0;i<2;i++){
   const ox=i?187:35, b=canvas(100,30),g=b.getContext('2d'),patch=g.createImageData(100,30)
   for(let j=0;j<30;j++)for(let k=0;k<100;k++){
     let off=((j+56)*320+ox+k)*4,at=(j*100+k)*4
     let alpha=clamp((src[off+320*4*(31-j)+1]-src[off+1]-9)/112)
     if(!alpha)continue
     for(let c=0;c<3;c++){
        let bg=lerp(src[off-j*1280+c],src[off+(31-j)*1280+c],j/31)
        patch.data[at+c]=clamp(bg+(src[off+c]-bg)/alpha,0,255)
     }
     patch.data[at+3]=255*alpha
   }
   g.putImageData(patch,0,0);brows.push(b)
 }
 // Use clean patches from the matching open and resting poses. Leave hair, freckles and nose intact.
 for(let y=52;y<=215;y++)for(let x=24;x<295;x++){
   let ix=4*(320*y+x),a=0,lo,hi,s=src
   if((x<139||x>183)&&y<86){
     a=clamp((y-54)/6)*clamp((87-y)/4)*clamp(Math.min(x-32,288-x,x<139?139-x:x-183)/9)
     lo=54;hi=87
   }else if((x<136||x>189)&&y>=86&&y<147){
     lo=105;hi=(x>239?137:145)
     a=clamp(Math.min((y-86)/5,(x-26)/8,(293-x)/7,(x<136?136-x:x-189)/6,(hi-y)/3))
     if(y<106){for(let j=0;j<3;j++)p[ix+j]=lerp(src[ix+j],shut[ix+j],a);continue}
     s=shut
   }else if(x>111&&x<221&&y>181){
     lo=181;hi=215
     a=clamp(Math.min((x-111)/10,(221-x)/10,(y-lo)/7,(hi-y)/5))
   }
   if(!a)continue
   const grain=(src[4*(320*(44+y%9)+120+(x%64))+1]-168)*.25
   for(let j=0;j<3;j++)p[ix+j]=lerp(src[ix+j],lerp(s[4*(lo*320+x)+j],(hi===137&&x>251&&x<270 ? lerp(src[4*(hi*320+251)+j],src[4*(hi*320+270)+j],(x-251)/19) : src[4*(hi*320+x)+j]),clamp((y-lo)/(hi-lo)))+grain,a)
 }
 ctx.putImageData(clean,0,0)
 // The iris is cut from the original low pose. Keep each eye's own highlight.
 const iris=[0,1].map(i=>{
    const c=canvas(100,100),g=c.getContext('2d');g.scale(2,2)
    g.beginPath();g.ellipse(25,25,24.3,24.6,0,0,Math.PI*2);g.clip()
    g.drawImage(I.src46,(i?232:95)-25,86,50,50,0,0,50,50)
    return c
 })
 // Tiny grain from the paper, repeated only over the moving features.
 const grain=canvas(80,80),gc=grain.getContext('2d'),d=gc.createImageData(80,80)
 let r=31
 for(let i=0;i<d.data.length;i+=4){r=(Math.imul(r,1664525)+1013904223)>>>0;d.data[i]=d.data[i+1]=d.data[i+2]=r>>>24;d.data[i+3]=9}
 gc.putImageData(d,0,0)
 return {face,brows,iris,grain,I,lips:makeLips(I)}
}

function brow(g,A,i,s,lift,f){
 const b=A.brows[i],q=s.question||0,w=s.worry||0,h=s.joy||0
 const ox=i?187:35, cx=i?237:85,sign=i?1:-1
 const y=56-lift*13-(s.clearance||0)
 // Follow the hook on the inside of the question brow and the droop on 33.
 // Move columns of the actual eyebrow together so the edges keep their brush taper.
 for(let j=0;j<100;j++){
   const a=clamp((i?94-j:j-6)/88)
   const arch=Math.sin(a*Math.PI)
   const puzzled=i?(-4-13*arch+5*a+11*Math.exp(-(((a-.84)/.16)**2))):(-2+6*arch+4*a-16*a**10)
   const worried=4+6*arch-23*a**2
   const grin=-15*arch-(i?7:2)*a-6
   let offset=(j-50)*sign*f*.22*(1-Math.max(q,w,h)*.9)
   offset=lerp(lerp(lerp(offset,puzzled,q),worried,w),grin,h)
   const dy=clamp(y+offset,26,61)
   g.drawImage(b,j,0,1,30,ox+j,dy,1,30)
 }
}
function drawEye(g,A,i,s){
 const dir=i?-1:1,level=i?s.right:s.left
 const open=clamp(level,0,1.26),h=clamp(s.joy),f=clamp(s.frown,-1,1),sign=i?1:-1
 const lift=i?s.browR:s.browL
 brow(g,A,i,s,lift,f)
 g.save()
 g.translate(i?234:90,i?114:117)
 g.scale(dir,1)
 const z=1-clamp(open)
 // Curve from outer corner to inner corner. Eyelid and iris have separate clocks.
 const outer=lerp(7,7-h*5,z),inside=lerp(18,16-h*12,z)
 const cy=lerp(22,-24,h)
 const ctl1=lerp(cy, -31,open),ctl2=lerp(cy+2,-21,open)
 const b1=lerp(cy,25,open),b2=lerp(cy+2,24,open)
 const endX=38
 const path='M-38 '+outer+' C-38 '+ctl1+' 30 '+ctl2+' '+endX+' '+inside
 const socket=new Path2D(path+' C20 '+b2+' -33 '+b1+' -38 '+outer+'Z')
 if(open>.015){
  g.save();g.clip(socket)
  let ivory=g.createLinearGradient(0,-26*open,0,21)
  ivory.addColorStop(0,'#cb8560');ivory.addColorStop(.39,'#f6d0ad');ivory.addColorStop(1,'#ffdfb8')
  g.fillStyle=ivory;g.fillRect(-46,-42,93,80)
  let x=6+dir*s.x*20,y=1+s.y*14
  const radius=21.6+clamp(s.focus,-1,1)*1.65
  g.save();g.translate(x,y);g.scale(dir,1)
  g.drawImage(A.iris[i],-radius,-radius*1.08,radius*2,radius*2.16);g.restore()
  g.restore()
  g.beginPath();g.moveTo(-38,outer);g.bezierCurveTo(-33,b1,20,b2,endX,inside)
  g.lineWidth=1.45;g.strokeStyle='rgba(141,58,29,'+(.55*clamp(open))+')';g.stroke()
 }
 let ink=g.createLinearGradient(-28,0,35,6);ink.addColorStop(0,'#532418');ink.addColorStop(.5,'#411d15');ink.addColorStop(1,'#72301e')
 
 // Soft brush taper and twin lashes. On a blink, both arcs meet before reopening.
 const line=path+' C34 '+(ctl2-6)+' -32 '+(ctl1-9)+' -41 '+(outer-13-3*open)+
 ' Q-46 '+(outer-10-4*open)+' -54 '+(outer-16-8*open)+
 ' Q-49 '+(outer-6-5*open)+' -42 '+(outer-6-4*open)+
 ' Q-42 '+(outer-1)+' -38 '+outer+'Z'
 pen(g,line,ink)
 pen(g,`M-37 ${outer-6-8*open} Q-43 ${outer-11-7*open} -44 ${outer-16-10*open} Q-36 ${outer-11-10*open} -30 ${outer-14-9*open}Z`,ink)
 g.restore()
}
// Build a continuous colour map of the painted lip interior from the painted mouth references.
// Reparameterise every column between its actual ink edges, never blend skin.
function makeLips(I){
 const bank={}
 for(const name of ['wide','talk','round','sad','small']){
   const d=sample(I[name]).data,cols=[]
   for(let x=12;x<114;x++){
     const y0=name==='wide'?1:13
     const ink=[]
     for(let y=y0;y<56;y++)if(d[(y*124+x)*4+1]<110)ink.push(y)
     if(ink.length>=3)cols.push([x,ink[0],ink.at(-1)])
   }
   const samples=bank[name]=new Uint8Array(128*64*3)
   for(let u=0;u<128;u++)for(let v=0;v<64;v++){
     const [x,start,end]=cols[Math.round((.04+.92*u/127)*(cols.length-1))]
     const y=lerp(start,end,v/63),k=(Math.floor(y)*124+x)*4
     for(let c=0;c<3;c++)samples[(v*128+u)*3+c]=lerp(d[k+c],d[k+496+c],y%1)
   }
 }
 const tile=canvas(320,216),g=tile.getContext('2d')
 return {bank,tile,g,img:g.createImageData(tile.width,tile.height)}
}
function drawMouth(g,A,s){
 const q=clamp(s.round),a=clamp(s.aperture),m=clamp(s.smile,-1,1)
 const laugh=clamp(s.joy)*ease((m-.6)/.4)*ease((a-.18)/.65)
 const w=lerp(31+13*m+m*m+10*laugh,10+5*a,q)
 const mid=198-3*m-2*a+q*4-1*laugh, bend=m*(12+8*laugh)*(1-.75*q),skew=m*3.2
 const depth=5.2+a*(22+8*Math.max(0,m)+2*q)+18*laugh
 const {tile,g:b,img,bank}=A.lips, pixels=img.data
 pixels.fill(0)
 const wSmile=ease((m-.12)/.78),wSad=ease(-m/.54),wQuiet=1-ease((a-.1)/.5),part=ease(a/.19)
 for(let px=0;px<320;px++){
   const x=(px/3-53)/w
   if(Math.abs(x)>1)continue
   const k=1-x*x,scale=Math.pow(k,lerp(.87,.54,q)),u=Math.round((x+1)*63.5)
   const line=mid-bend*x*x-skew*x
   const top=line-(depth*.34)*scale, h=Math.max(.1,depth*scale)
   for(let py=Math.max(0,Math.floor(3*(top-158))-1);py<Math.min(216,3*(top+h-158)+2);py++){
     const dy=py/3+158-top,v=clamp(dy/h),t=(Math.round(v*63)*128+u)*3,at=4*(py*320+px)
     for(let ch=0;ch<3;ch++){
       const l=t+ch
       let tone=lerp(bank.talk[l],bank.small[l],wQuiet)
       tone=lerp(lerp(tone,bank.sad[l],wSad),bank.wide[l],wSmile)
       tone=lerp(tone,bank.round[l],q)
       const tooth=ease((laugh-.35)/.55)*ease((v-.025)*40)*ease((.265-v)*42)*ease((.86-Math.abs(x))*26)
       tone=lerp(tone,[255,223,184][ch],tooth)
       pixels[at+ch]=lerp([158,54,30][ch]+[38,18,12][ch]*v,tone,part)
     }
     pixels[at+3]=255*clamp(Math.min(dy,h-dy)*1.6+.5)
   }
 }
 b.putImageData(img,0,0)
 g.drawImage(tile,110,158,320/3,216/3)
}
function paint(g,A,s){
 g.save()
 g.setTransform(g.canvas.width/320,0,0,g.canvas.height/240,0,0)
 g.drawImage(A.face,0,0)
 if(s.joy>0)for(const x of [60,263]){
   let blush=g.createRadialGradient(x,154,2,x,154,46)
   blush.addColorStop(0,'rgba(237,79,44,'+s.joy*.28+')');blush.addColorStop(1,'rgba(235,82,53,0)')
   g.fillStyle=blush;g.fillRect(x-47,107,94,94)
 }
 if(s.joy>.45)for(const side of [-1,1])for(let i=0;i<3;i++){
    g.save();g.translate(160+side*(91+i*10),148-i*2);g.rotate(side*.76)
    g.fillStyle='rgba(176,54,22,'+((s.joy-.45)*.55)+')';g.beginPath();g.ellipse(0,0,7,1.4,0,0,Math.PI*2);g.fill();g.restore()
 }
 drawEye(g,A,0,s);drawEye(g,A,1,s);drawMouth(g,A,s)
 g.fillStyle=g.createPattern(A.grain,'repeat');g.fillRect(0,0,320,240)
 g.restore()
}
const BASE={x:0,y:0,left:1,right:1,browL:0,browR:0,frown:0,smile:.46,aperture:0,round:0,joy:0,focus:0,question:0,worry:0}

