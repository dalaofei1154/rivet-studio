const assert=require('node:assert/strict');
module.exports=async function matrixTest(p,select,click,settled){
 const {scenes,voices,sample}=await p.evaluate(()=>({scenes:dailyPack.scenes,voices:Object.keys(dailyPack.voices),sample:dailyPack.sample}));
 const matrix=[];
 for(const [scene,spec] of Object.entries(scenes)){
  await select('scene',scene);
  if(!sample){
   await select('voice',voices.find(v=>v!==spec.pick));await click('recommend');await settled();
   assert.equal(await p.evaluate(()=>P.show.voice),spec.pick);
  }
  for(const voice of sample?[spec.pick]:voices){
   if(!sample)await select('voice',voice);
   for(const lang of ['zh','en','ja']){
    await select('lang',lang);
    const stats=await p.evaluate(async()=>{
     checkProject(P);
     const spec=dailySpec(P.show),lines=P.lines,v=await encodeMovie(lines,true);
     const packed=lines.every((l,i)=>l.key===dailyRows.get(dailyId(P.show))[i].key&&l.spoken===l.text&&!!rec(l));
     const cut=spec.after-1,end=lines.slice(0,cut).reduce((a,l)=>a+Math.round(1000*lengthOf(l)),0)/1000+lengthOf(lines[cut])-lines[cut].tail;
     const pcm=new Int16Array(v.bytes.buffer,v.bytes.length-v.count*3200);
     const dark=pcm.slice(Math.round(end*16000)+20,Math.round((end+spec.gap)*16000)-20).every(x=>x===0);
     const ops=[],lights=[],colors=[],a=v.bytes,dv=new DataView(a.buffer);
     let pos=8;
     if(dv.getUint32(0,true)!==0x32535652||dv.getUint16(4,true)!==v.count||
       dv.getUint16(6,true)!==1||v.count<1||v.count>400||a.length>4194304)throw Error('RS2 header');
     for(let i=0;i<v.count;i++){
      const rgb=Array.from(a.subarray(pos,pos+3));
      if(a[pos+3])ops.push([i,a[pos+3]]);
      if(rgb.some(v=>v>5))lights.push(i);
      const color=rgb.join(',');
      if(colors.at(-1)!==color)colors.push(color);
      const runs=dv.getUint32(pos+4,true);pos+=8;
      if(runs>12000||rgb.some(x=>x>152)||a[pos-5]>6)throw Error('RS2 frame');
      let next=0;
      for(let j=0;j<runs;j++){
       const offset=dv.getUint32(pos,true),n=dv.getUint16(pos+4,true);
       if(!n||offset<next||(!i&&offset!==next)||offset+n>76800)throw Error('RS2 span');
       next=offset+n;pos+=6+2*n;
      }
      if(!i&&next!==76800)throw Error('RS2 frame zero');
     }
     const left=lines[1],time=lengthOf(left)-left.tail;
     const live=[...clips.keys()].filter(k=>k.startsWith('data:'));
     const wanted=new Set([P,...undo.map(s=>s.w),...redo.map(s=>s.w)].flatMap(w=>w.lines.map(l=>l.key)));
     return {id:dailyId(P.show),packed,frames:v.count,bytes:a.length,ops,colors,end,lights,
      gap:lines[cut].tail+lines[cut+1].lead,dark,tail:pos===v.bytes.length-v.count*3200,
      wink:pose(left,time+.35).a.left<.1&&pose(left,time+.35).a.right>.9,
      across:lines[2]&&pose(lines[2],0).yaw,
      decoded:live.length,retained:live.every(k=>wanted.has(k)),mb:live.reduce((s,k)=>s+clips.get(k).pcm.length*8,0)/1048576,
      heap:performance.memory?.usedJSHeapSize/1048576};
    });
    assert.equal(stats.id,[scene,voice,lang].join('/'));
    assert(stats.dark&&stats.packed&&stats.tail&&stats.retained&&stats.decoded<=116,JSON.stringify(stats).slice(0,480));
    assert.equal(stats.gap,spec.gap);assert(stats.lights.length>0);assert.equal(stats.colors.at(-1),'0,0,0');
    const ops={hair:[6,2],access:[5,1],duel:[3],crown:[2,1],portrait:[2],luck:[4,5],shift:[5],night:[2],toast:[4,5],bite:[4,1]};
    assert.deepEqual(stats.ops.map(x=>x[1]),ops[scene]);
    assert(stats.ops.every(([f],j)=>f+18<=stats.frames&&(!j||f-stats.ops[j-1][0]>=20)));
    if(scene==='access'){
     const red=stats.colors.indexOf('152,20,20');
     assert(red>=0&&stats.colors.findIndex(x=>{let [r,g,b]=x.split(',').map(Number);return b>r&&b>g})>red);
    }
    if(scene==='duel')assert(stats.ops[0][0]/10>=stats.end&&stats.across<-12);
    if(scene==='portrait')assert(stats.wink&&stats.lights[0]/10>=stats.end);
    if(scene==='night')assert(stats.colors.length===3&&stats.lights.length>=19&&stats.lights[0]/10>=stats.end+stats.gap-.01);
    matrix.push(stats);
   }
  }
  console.log(scene,matrix.length,'OK');
 }
 return matrix;
}
