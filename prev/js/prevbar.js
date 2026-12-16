/* GlanceOS · the previous version (owner, 16 Dec 2026). This copy runs when Settings › System › "Go back to the previous
   version" was tapped. A small pill says so for 20 seconds after it opens and whenever Settings is open; a tap goes back to the
   newest version. Nothing else in this copy changes. */
(function(){
  const b=document.createElement('button');b.type='button';b.id='prevbar';
  b.textContent='Older version · tap to use the newest';
  b.style.cssText='position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483000;'+
    'padding:10px 18px;border:0;border-radius:999px;background:#0A1F4A;color:#fff;font:600 15px/1.2 Inter,-apple-system,sans-serif;'+
    'box-shadow:0 6px 20px rgba(0,0,0,.35);display:none';
  b.addEventListener('click',()=>{try{localStorage.removeItem('glVer')}catch(e){}location.replace('./')});
  document.body.appendChild(b);
  const dlg=document.getElementById('dlg');let until=Date.now()+20000;
  const show=()=>{b.style.display=(Date.now()<until||(dlg&&dlg.open))?'block':'none'};
  show();setTimeout(show,20500);
  if(dlg)try{new MutationObserver(show).observe(dlg,{attributes:true,attributeFilter:['open']})}catch(e){}
})();
