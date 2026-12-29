// STEP uses a zero-based gesture ID. SKIP carries the one-based wire command.
// One gesture may produce several segments. A partial last segment ends it early.
function matchMotion(plan,rows){
 let positions=new Set([0]);
 for(const op of plan){
  const next=new Set();
  for(const start of positions){
   if(op===2&&rows[start]?.skip){next.add(start+1);continue}
   const limit=op===6?3:2;
   for(let j=0;j<limit;j++){
    const r=rows[start+j];
    if(!r||r.op!==op)break;
    if(r.reason===9&&(op!==6||j===limit-1))break;
    if(r.reason===2||op===5||j===limit-1)next.add(start+j+1);
    if(r.reason===2)break;
   }
  }
  positions=next;
 }
 return positions.has(rows.length);
}
function feedback(s){
 if(s==='RS2 SKIP 2 LOWER_LIMIT')return {skip:true};
 const step=/^RS2 STEP ([0-5]) (\d+) (\d+) ([129]) (\d+)$/.exec(s);
 if(!step)return {};
 return {op:1+Number(step[1]),from:step[2],to:step[3],reason:Number(step[4])};
}
function takeResult(info,rows,line,take){
 const done=/^RS2 DONE (\d+) (\d+) (\d+)(?: (\d+))?$/.exec(line);
 const incomplete=tr('回执不完整，无法确认演出结果。');
 if(!done)return {message:incomplete,verified:false,counts:''};
 const [frames,issued,partial,skipped]=done.slice(1).map(v=>Number(v||0));
 const counts=local(
  'Frames '+frames+' · Moves issued '+issued+' · Downward tilts skipped '+skipped+' · Partial segments '+partial,
  '画面 '+frames+' 帧 · 实发动作 '+issued+' 次 · 跳过低头 '+skipped+' 次 · 部分行程 '+partial+' 段',
  '映像 '+frames+' フレーム · 動作指令 '+issued+' 回 · 下向きの省略 '+skipped+' 回 · 部分動作 '+partial+' 区間');
 const ok=frames===info.count&&issued+skipped===info.nMoves&&
  skipped===rows.filter(r=>r.skip).length&&partial===rows.filter(r=>[2,9].includes(r.reason)).length&&
  matchMotion(info.plan,rows);
 if(!ok)return {message:incomplete+'\n'+local('Unverified device totals','机身上报，未核实','本体の報告値（未確認）')+' · '+counts,verified:false,counts};
 const title=local('Take '+take+' finished · USB connected','第 '+take+' 场已播完 · USB 仍连接','第 '+take+' 回の再生終了 · USB 接続中');
 const lines=[title];
 const names=local(['','look up','look down','turn left','turn right','nod','shake'],
  ['','抬头','低头','左转','右转','点头','摇头'],['','上向き','下向き','左向き','右向き','うなずき','首振り']);
 const moves=[...new Set(rows.filter(r=>r.op).map(r=>names[r.op]))].join(local(', ','、','、'));
 if(issued)lines.push(local('Movement feedback for '+moves+'.','收到'+moves+'的动作反馈。',moves+'の動作応答を受信しました。')+
  (partial?local(' Partial segments: '+partial+'.','有 '+partial+' 段动作没有走完。','途中までの動作は '+partial+' 区間です。'):''));
 if(skipped)lines.push(local('At the lower limit, downward tilts skipped: '+skipped+'.','机头已到下限，跳过了 '+skipped+' 次低头。','下限のため下向き動作を '+skipped+' 回省略しました。'));
 lines.push(local('To film again, load the take and start the show.','再拍一场，点「预装」再点「开始演出」。','再撮影するには、もう一度転送して再生を開始してください。'));
 return {message:lines.join('\n'),verified:true,counts};
}
