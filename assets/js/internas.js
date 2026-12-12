for(const el of document.querySelectorAll('.prose .cmd')){
  if(!el.querySelector('button')) el.insertAdjacentHTML('beforeend','<button type="button">Copiar</button>');
}
const query=document.querySelector('#query');
if(query){
  const list=document.querySelectorAll('#results a'), filters=document.querySelectorAll('.filter button'), empty=document.querySelector('#empty');
  let topic="Todos";
  const normalize=text=>text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  function search(){
    let count=0;
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.textContent===topic)));
    for(const link of list){
      link.hidden=(topic!=="Todos" && link.dataset.topic!==topic)||!normalize(link.textContent).includes(normalize(query.value.trim()));
      if(!link.hidden) count++;
    }
    empty.hidden=!!count;
  }
  filters.forEach(b=>b.onclick=()=>{topic=b.textContent;search()});
  query.addEventListener('input',search);
  empty.querySelector('button').onclick=()=>{topic='Todos';query.value='';search();query.focus()};
  search();
}
const toc=document.querySelector('.artigo-sumario');
if(toc){
  const items=[...toc.querySelectorAll('a')];
  function highlight(){
    const current=items.filter(a=>document.getElementById(a.hash.slice(1))?.getBoundingClientRect().top<140).pop()||items[0];
    for(const a of items) if(a===current) a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  }
  document.addEventListener('scroll',highlight,{passive:true});
  highlight();
}
