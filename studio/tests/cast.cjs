const assert=require('node:assert/strict');
module.exports=async({p,click})=>{
 await click('enterEditor');
 const roles=await p.evaluate(()=>[...repertory.keys(),'pilot','cat']);
 assert.equal(new Set(roles).size,10);
 const rows=[];
 for(const id of roles){
  await click('browseFaces');await p.click('[data-face="'+id+'"]');
  const row=await p.evaluate(async()=>{
   checkProject(P);
   const v=await encodeMovie(P.lines,true);
   return {actor:P.actor,show:dailyId(P.show),slots:P.actors.length,bytes:v.bytes.length,
    frames:v.count,cues:v.plan,voiced:P.lines.every(l=>!!rec(l))};
  });
  assert.equal(row.actor,id);assert.equal(row.show,'hair/pip/en');
  assert.equal(row.slots,0);assert.deepEqual(row.cues,[6,2]);
  assert(row.voiced&&row.bytes<=4194304);
  if(rows.length)assert.equal(row.frames,rows[0].frames);
  rows.push(row);
 }
 console.log('All ten roles preserved script, timing and audio and encoded with motion.');
 return rows;
};
