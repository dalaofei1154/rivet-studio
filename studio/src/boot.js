async function boot(){
 document.querySelector('main').inert=true;
 const imgs={};await Promise.all(Object.entries(art).map(async([k,v])=>imgs[k]=await loadImage(v)));
 rivet=prepare(imgs);
 await dailyBoot();
 setupHome();render();document.querySelector('main').inert=false;document.body.dataset.ready='yes'
}
boot().catch(e=>{console.error(e);notify(tr('载入失败，请用新版桌面 Chrome 或 Edge 打开完整 HTML。'))});
