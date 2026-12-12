(() => {
const burger=document.querySelector('.burger'),nav=document.querySelector('nav');
const folds=Array.from(nav.querySelectorAll('details'));
function closeNav(){
  folds.forEach(d=>d.open=false);
  burger.setAttribute('aria-expanded','false');
  nav.classList.remove('open');
}
burger.onclick=()=> {
  if(nav.classList.contains('open')) closeNav();
  else {nav.classList.add('open');burger.setAttribute('aria-expanded','true')}
};
document.addEventListener('click',e=>{
  if(e.target.closest('a') || !e.target.closest('header')) closeNav();
  else folds.forEach(d=>{if(!d.contains(e.target)) d.open=false});
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape') return;
  const current=folds.find(d=>d.open);
  if(current){current.open=false;current.querySelector('summary').focus()}
  else if(nav.classList.contains('open')){closeNav();burger.focus()}
});
const slides=[...document.querySelectorAll('.home .scene')];
if(slides.length){
  const dots=[...document.querySelectorAll('.steps button')];
  const arrows=document.querySelectorAll('.arrows button');
  let active=0;
  function show(n){
    active=(n+slides.length)%slides.length;
    slides.forEach((el,i)=>{
      el.hidden=i!==active;
      dots[i].setAttribute('aria-pressed',String(i===active));
    });
    document.querySelector('#number').textContent=String(active+1).padStart(2,'0');
  }
  dots.forEach((el,i)=>el.onclick=()=>show(i));
  arrows[0].onclick=()=>show(active-1);
  arrows[1].onclick=()=>show(active+1);
  const hero=document.querySelector('.hero');
  let start=null;
  hero.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
  hero.addEventListener('touchend',e=>{
    if(!start) return;
    const end=e.changedTouches[0],dx=end.clientX-start.clientX;
    if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.5) show(active-Math.sign(dx));
    start=null;
  },{passive:true});
}

// Conservar a origem da visita ao navegar da página pública para uma oferta.
const query = new URLSearchParams(location.search);
for (const a of document.querySelectorAll('a[href^="/lp/"]')) {
  const dest = new URL(a.href);
  for (const [key,value] of query) {
    if (/^(utm_(source|medium|campaign|term|content|id)|src|sck|fbclid)$/.test(key)) dest.searchParams.set(key,value);
  }
  if (query.size) a.href = dest.href;
}
function abrirDiagnostico() {
  const panel = document.querySelector('details#diagnostico');
  if (panel && location.hash === '#diagnostico') panel.open = true;
}
abrirDiagnostico();
window.addEventListener('hashchange',abrirDiagnostico);
})();
