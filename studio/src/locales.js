let ui='en';
const local=(en,zh,ja)=>ui==='zh'?zh:ui==='ja'?ja:en;
function tr(value){
 if(ui==='zh'||typeof value!=='string')return value;
 const key=value.trim(),pair=phrases[key];
 return pair?value.replace(key,pair[ui==='ja'?1:0]):value;
}
function showLabel(id,k='title',lang=ui){
 if(lang==='zh')return dailyPack.scenes[id][k];
 return labels.scenes[id][{title:0,cue:2,hint:4}[k]+Number(lang==='ja')];
}
function voiceLabel(id,description=false,lang=ui){
 if(lang==='zh')return dailyPack.voices[id][description?'description':'name'];
 return labels.voices[id][Number(lang==='ja')+2*description];
}
function cueText(id){
 const s=dailyPack.scenes[id],gap=s.gap.toFixed(2),act=showLabel(id,'cue');
 return local('After line '+s.after+' · '+act+' · '+gap+' s','第 '+s.after+' 句后 · '+act+' '+gap+' 秒',s.after+'行目の後 · '+act+' · '+gap+'秒');
}
// Capture only author-supplied static labels. Never translate imported content.
const staticLabels=[];
for(const root of document.querySelectorAll('body > :is(header, main, footer, dialog, #daily)')){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode,key=node.data;
  if(phrases[key.trim()])staticLabels.push(()=>node.data=tr(key));
 }
 for(const element of root.querySelectorAll('*'))for(const attr of ['aria-label','title','placeholder']){
  const key=element.getAttribute(attr);
  if(key&&phrases[key.trim()])staticLabels.push(()=>element.setAttribute(attr,tr(key)));
 }
}
function localize(language){
 ui=language;document.documentElement.lang=ui;
 staticLabels.forEach(update=>update());
 const blank=$('presets').firstElementChild;
 blank.querySelector('b').textContent=tr('空白作品');
 blank.querySelector('small').textContent=tr('自己选头像，写下第一句，配上自己的声音');
 for(const opt of $('voice').options){opt.text=voiceLabel(opt.value);opt.title=voiceLabel(opt.value,true)}
 for(const opt of $('scene').options)if(opt.value)opt.text=showLabel(opt.value);
 $('homeLang').value=ui;
 for(const b of document.querySelectorAll('[data-ui]'))b.setAttribute('aria-pressed',String(b.dataset.ui===ui));
 $('tips').replaceChildren(...local([
  'Click a scene for a voiced preview. Follow the cue on screen. There is no camera or gesture detection.',
  'Try a different face in the character library. Changing the voice or language reloads the original script.',
  'Import a front view with open eyes. Adjust the three boxes and test a blink. Cyan marks protected areas.',
  'Add keyframes for facial expressions, gaze, motion and lights. Auto pose uses punctuation and keywords.',
  'Changing a preset line pauses its audio. Import a clip or record locally. Duet waits for Space on your lines.',
  'Click Full screen, then click the stage or press Space to replay. Escape exits. Film with your own camera.',
  'Save a copy before closing. Projects contain your images and audio. Only share media you have rights to.'],
 ['点剧卡即播放。按合拍提示入镜。页面不使用摄像头，也不识别动作。','角色库可单独换角。切换声线或语言会重新载入预制剧本。','导入睁眼正脸，调好三个框，检查闭眼。青色表示保护区域。','给表情、眼神、动作和灯光增加变化。按语气试排使用标点和关键词。','改预制台词会暂停旧声音，可录一句或导入音频。对戏到你的台词时等空格。','全屏后点击画面或按空格重拍，Esc 退出。拍摄用自己的相机。','关闭前保存。作品含图片和音频，请只分享有权使用的素材。'],
 ['カードを押すと音声付きで再生します。合図に合わせてください。カメラや動作認識は使いません。','キャラ一覧で顔を変更できます。音色や言語を変えると元の台本に戻ります。','目を開けた正面の画像を読み込み、3つの枠を調整してまばたきを確認します。水色は保護範囲です。','表情・視線・動き・ライトを追加できます。自動演出は句読点とキーワードで決まります。','セリフ変更時は元の声が停止します。録音または音声を追加してください。掛け合いで自分の番はスペースで進みます。','全画面でクリックかスペースで再演。Esc で終了します。撮影には別のカメラを使います。','終了前に保存してください。作品には画像と音声が含まれます。権利のある素材だけ共有してください。']
 ).map(t=>el('p',t)));
}
