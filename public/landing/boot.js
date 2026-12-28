// 落地页首屏前置脚本：内容取自 design-taste-frontend starter <head> 的两段内联脚本，
// 改为外链文件以便页面 CSP 只放行 script-src 'self'（无需维护内联哈希）。顺序保持：入场守卫 → 视口高度。
(d=>{d.classList.add('m-enter');const done=()=>d.classList.add('m-enter-done'),t=setTimeout(done,1200);addEventListener('DOMContentLoaded',()=>{clearTimeout(t);setTimeout(done,100)},{once:true})})(document.documentElement);
(()=>{const d=document.documentElement,touch=matchMedia('(pointer: coarse)').matches;let w=innerWidth,held=false;const read=()=>{const h=innerHeight;d.style.setProperty('--vh100',h+'px');for(const n of [800,720,700])d.classList.toggle('vh-'+n,h<=n)};d.classList.add('vh-js');read();addEventListener('resize',()=>{if(!touch||!held||innerWidth!==w){w=innerWidth;read()}});if(touch)addEventListener('scroll',()=>{held=true},{once:true,passive:true})})();

// 首屏背景按本地小时切换，便于页面在不同时间段保持一致的视觉语气。
(()=>{const h=new Date().getHours();document.documentElement.dataset.heroPhase=h>=20||h<5?'night':h<9?'dawn':h<17?'day':'dusk';})();
