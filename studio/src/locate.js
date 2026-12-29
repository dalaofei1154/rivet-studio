// Local, synchronous component detector for front-facing cartoon heads. No learned weights.
globalThis.rivetLocateV1=function({data,width:W,height:H}){
 if(W!==320||H!==240)return null;
 const size=W*H,Y=new Uint8Array(size),queue=new Int32Array(size),seen=new Uint8Array(size);
 for(let i=0;i<size;i++)Y[i]=(.25*data[4*i]+.6*data[4*i+1]+.15*data[4*i+2])|0;
 // Run the same shape test on the opposite polarity only when the original
 // dark-on-light pass has no face. Never mix features from different passes.
 const dark=find(false);
 if(dark)return dark;
 for(let i=0;i<size;i++)Y[i]=255-Y[i];
 return find(true);

 function find(light){
  const regions=[];
  for(const t of [48,73,99,125,155,185]){
   seen.fill(0);
   for(let k=0;k<size;k++){
    if(seen[k]||Y[k]>t)continue;
    let head=0,n=1,x0=W,x1=0,y0=H,y1=0,min=255,total=0;
    queue[0]=k;seen[k]=1;
    while(head<n){
     const q=queue[head++],x=q%W,y=q/W|0;
     x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);min=Math.min(min,Y[q]);total+=Y[q];
     for(let j=0;j<4;j++){
      const p=q+[-1,1,-W,W][j];
      if(j===0&&!x||j===1&&x===W-1||p<0||p>=size||seen[p]||Y[p]>t)continue;
      queue[n++]=p;seen[p]=1
     }
    }
    let w=x1-x0+1,h=y1-y0+1;
    if(n<4||w<4||w>144||h>134||x0<1||x1>=319||y0<1||y1>=239)continue;
    const x=(x1+x0+1)/2,y=(y1+y0+1)/2;
    let outside=0;
    for(let i=x0;i<=x1;i++)outside+=Y[Math.max(0,y0-3)*W+i]+Y[Math.min(239,y1+3)*W+i];
    const diff=outside/(w*2)-total/n;
    if(diff<16)continue;
    regions.push({x,y,w,h,t,n,diff,min})
   }
  }
  if(regions.length>650)return null;
  const eyes=regions.filter(a=>a.y>30&&a.y<179&&a.h>=6&&a.w>=12&&a.w/a.h<3.7&&a.w/a.h>.53&&a.n>42&&a.min<125&&a.n/(a.w*a.h)>.115);
  let best=null,score=-1e3;
  for(const a of eyes)for(const b of eyes){
   let gap=b.x-a.x,mid=(a.x+b.x)/2,level=(a.y+b.y)/2;
   if(gap<43||gap>234||Math.abs(a.y-b.y)>.16*gap||Math.abs(mid-160)>94||Math.abs(a.t-b.t)>55)continue;
   if([a,b].some(v=>v.w>gap*.88||v.w<gap*.17||v.h>gap*.88))continue;
   const eyeScore=6-7*Math.abs(a.y-b.y)/gap-2*Math.abs(Math.log(a.h/b.h))-1.5*Math.abs(Math.log(a.w/b.w))
    -Math.abs(mid-160)/73-Math.abs(level-111)/100-Math.abs(a.t-b.t)/80
    -3*Math.abs((a.w+b.w)/gap/2-.54)-3*Math.abs((a.h+b.h)/gap/2-.32)
    +Math.min(1,(a.diff+b.diff)/220);
   if(eyeScore+4<score)continue;
   for(const m of regions){
    let dy=(m.y-level)/gap,dx=Math.abs(m.x-mid)/gap;
    if(dy<.23||dy>.97||dx>.26||m.w>gap*.84||m.h>gap*.46||m.w<gap*.044||m.h>m.w*1.65||m.y<58)continue;
    const value=eyeScore+2.5-6*dx-4*Math.abs(dy-.49)-1.6*Math.abs(m.w/gap-.35)
      -Math.max(0,m.h/m.w-.55)-Math.min(1,23/m.n)+Math.min(.65,m.diff/150);
    if(value>score){best={a,b,m,gap,level,mid};score=value}
   }
  }
  if(!best||score<4.6||Math.min(best.a.h/best.a.w,best.b.h/best.b.w)<.305)return null;
  let {a,b,m,gap}=best;
  // If the strongest dark pair was actually the pupils, look for separate,
  // concentric rims. Both eyes need matching outlines at the same threshold.
  const rims=v=>eyes.filter(r=>r.t===v.t&&r.w>v.w+4&&r.h>v.h+4&&
    r.w<=gap*.88&&r.h<=gap*.88&&r.n/(r.w*r.h)<.42&&
    Math.abs(r.x-v.x)<Math.min(r.w*.18,(r.w-v.w)/2)&&
    Math.abs(r.y-v.y)<Math.min(r.h*.18,(r.h-v.h)/2));
  const outerLeft=rims(a),outerRight=rims(b);
  for(const l of outerLeft)for(const r of outerRight){
   if(Math.abs(l.w-r.w)+Math.abs(l.h-r.h)>.22*(l.h+l.w))continue;
   if(l.w>a.w&&r.w>b.w){a=l;b=r}
  }
  gap=b.x-a.x;
  // Use nearby thresholds to keep thin lashes and the corners of a smile.
  // Only follow a slightly larger component containing the original one.
  const fix=(v,s=false)=>{
   const contain=r=>r.w>=v.w&&r.h>=v.h&&r.w<=v.w+8&&r.h<=v.h+(v.w<v.h?v.h*.4:6)&&
     2*Math.abs(r.x-v.x)<=r.w-v.w&&2*Math.abs(r.y-v.y)<=r.h-v.h;
   let full=v;
   for(const r of regions)if(contain(r)&&r.w*r.h>full.w*full.h)full=r;
   v=full;
   const w=Math.min(152,Math.max(v.w+6,s?gap*.14:12)),h=Math.max(v.h+(s?4:6),s?gap*.058:10);
   // A dark component can end halfway through a pale blue iris. Follow contiguous saturated rows.
   let down=0;
   // Reserve the lower-lid heuristic for wide, dark-on-light eyes.
   // On round, solid eyes the next color is often cheek, muzzle or fur.
   if(!light&&!s&&v.w>1.15*v.h){
    const edge=Math.round(v.y+v.h/2);
    // A white sclera or pale iris can extend past the dark outline. Compare the
    // central band with the local cheek and follow it through the lower lid.
    const skinRow=Math.min(239,edge+Math.max(9,Math.round(gap*.115)));
    const cheek=[];
    for(let i=Math.floor(v.x-w*.26);i<=v.x+w*.26;i++)cheek.push(Y[skinRow*320+i]);
    const normal=cheek.sort((l,r)=>l-r)[cheek.length>>1];
    for(let j=edge;j<Math.min(238,edge+gap*.19);j++){
     let color=0;
     for(let i=Math.floor(v.x-w*.26);i<=v.x+w*.26;i++){
      const q=(j*320+i)*4;
      if(data[q+2]>data[q]+9||Y[q>>2]<72||Y[q>>2]>normal+21||down>0&&Y[q>>2]<normal-38)color++
     }
     if(color<w*.075)break;
     down++
    }
    if(down>1)down+=2;
   }
   const width=Math.round(w),height=Math.min(140,Math.round(h)+down);
   const fit=(c,d,max)=>Math.max(d/2,Math.min(max-d/2,Math.round(c)));
   return [fit(v.x,width,W),fit(v.y+down/2,height,H),width,height]
  };
  return {left:fix(a),right:fix(b),mouth:fix(m,true),confidence:Math.max(.24,Math.min(.98,(score-3.5)/5)),gap}
 }
};


