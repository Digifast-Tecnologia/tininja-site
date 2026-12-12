(function(){
var N=Net,$=function(i){return document.getElementById(i)},F=N.fIP,fmt=function(n){return BigInt(n).toLocaleString('pt-BR')};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
function copy(t,b){var done=function(){if(b.classList.contains('done'))return;var o=b.textContent;b.classList.add('done');b.textContent='Copiado!';setTimeout(function(){b.classList.remove('done');b.textContent=o},1400)};function fallback(){window.prompt('Copie o conteúdo abaixo',t)}if(navigator.clipboard)navigator.clipboard.writeText(t).then(done,fallback);else fallback()}
var mk=$('mk'),h='';for(var p=32;p>=0;p--)h+='<option value="'+p+'">/'+p+' · '+F(N.mask(p))+'</option>';mk.innerHTML=h;mk.value='24';
var last=null;
function tabs(a,b,pa,pb,cb){[a,b].forEach(function(t){t.addEventListener('click',function(){var on=t===a;a.setAttribute('aria-selected',on);b.setAttribute('aria-selected',!on);a.tabIndex=on?0:-1;b.tabIndex=on?-1:0;$(pa).hidden=!on;$(pb).hidden=on;cb&&cb(on)});t.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){var o=t===a?b:a;o.click();o.focus()}})})}
tabs($('tab4'),$('tab6'),'p4','p6',function(on){if(!on)run6()});
var vmode='v';tabs($('tabv'),$('tabe'),'pv','pe',function(on){vmode=on?'v':'e';runV()});
function binRow(k,n,p){var b=N.bin(n),s='<span class="k">'+k+'</span>';for(var i=0;i<32;i++){s+='<span class="'+(i<p?'n':'h')+'">'+b[i]+'</span>';if(i%8===7&&i<31)s+='.'}return s+'<br>'}
function run(){var ipv=$('ip').value,hasP=/[\/\s]/.test(ipv.trim());var r=N.parse(ipv,hasP?null:mk.value);
 if(r.error){$('err4').textContent=r.error;$('out4').style.opacity=.35;last=null;['share','copyall'].forEach(id=>$(id).disabled=true);return}
 $('err4').textContent='';$('out4').style.opacity=1;if(hasP)mk.value=String(r.p);var c=N.calc(r.ip,r.p);last=c;['share','copyall'].forEach(id=>$(id).disabled=false);
 var note=c.prefix===31?' (ponto a ponto, RFC 3021)':c.prefix===32?' (host único)':'';
 var items=[['Endereço de rede',F(c.network)+'/'+c.prefix],['Broadcast',c.prefix>=31?'— (não há em /'+c.prefix+')':F(c.broadcast)],['Primeiro host',F(c.first)],['Último host',F(c.last)],['Hosts utilizáveis',fmt(c.usable)+note],['Total de endereços',fmt(c.total)],['Máscara',F(c.mask)],['Wildcard',F(c.wildcard)],['CIDR','/'+c.prefix],['Faixa',F(c.network)+' – '+F(c.broadcast)],['Classe (histórica)',c.cls,1],['Tipo de endereço','<span class="sn-type '+c.type.kind+'">'+esc(c.type.label)+'</span>',2]];
 var cells=items.map(function(x,i){return'<div><dt>'+x[0]+'</dt><dd>'+(x[2]===2?x[1]:esc(x[1]))+(x[2]?'':'<button type="button" class="cp" data-i="'+i+'" aria-label="Copiar '+x[0]+'">Copiar</button>')+'</dd></div>'});
 $('res').innerHTML=[0,1,2,3,4,6].map(i=>cells[i]).join('');
 $('sn-rest').innerHTML=[5,7,8,9,10,11].map(i=>cells[i]).join('');
 $('sn-track').innerHTML=Array.from({length:32},(_,i)=>'<i class="'+(i<c.prefix?'net':'host')+'"></i>').join('');
 $('sn-net').textContent=c.prefix+' bits de rede';
 $('sn-host').textContent=(32-c.prefix)+' bits de host';
 $('out4').querySelectorAll('.cp').forEach(function(b){b.onclick=function(){copy(items[b.dataset.i][1].replace(/ \(.*$/,''),b)}});
 $('bin').innerHTML=binRow('IP',c.ip,c.prefix)+binRow('Máscara',c.mask,c.prefix)+binRow('Rede',c.network,c.prefix)+binRow('Broadcast',c.broadcast,c.prefix);
 document.querySelectorAll('#ref tr').forEach(function(t){t.classList.toggle('sel',+t.dataset.p===c.prefix)});
 var q=new URLSearchParams(location.search);q.set('ip',F(c.ip));q.set('p',c.prefix);if(location.protocol!=='file:')history.replaceState(null,'','?'+q)}
function summary(c){return['IP: '+F(c.ip)+'/'+c.prefix,'Rede: '+F(c.network),'Broadcast: '+F(c.broadcast),'Hosts: '+F(c.first)+' – '+F(c.last)+' ('+c.usable+')','Máscara: '+F(c.mask),'Wildcard: '+F(c.wildcard),'Tipo: '+c.type.label].join('\n')}
$('ip').addEventListener('input',run);mk.addEventListener('change',function(){
 $('ip').value=$('ip').value.trim().split(/[\/\s]/)[0];run()
});
$('share').onclick=function(){if(last)copy((location.origin+location.pathname)+'?ip='+F(last.ip)+'&p='+last.prefix,$('share'))};
$('copyall').onclick=function(){if(last)copy(summary(last),$('copyall'))};
function run6(){var r=N.calc6($('ip6').value);if(r.error){$('err6').textContent=r.error;$('res6').innerHTML='';return}$('err6').textContent='';
 var it=[['Endereço (RFC 5952)',r.address],['Forma expandida',r.full],['Prefixo de rede',r.network+'/'+r.prefix],['Último endereço',r.last],['Total de endereços',r.prefix>=64?fmt(r.total):'2^'+(128-r.prefix)],['Sub-redes /64',r.n64?fmt(r.n64):'— (prefixo maior que /64)']];
 $('res6').innerHTML=it.map(function(x){return'<div><dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd></div>'}).join('')}
$('ip6').addEventListener('input',run6);
var vrows=[];
function parseList(t){var out=[],bad=null;t.split('\n').forEach(function(l,i){l=l.trim();if(!l)return;var m=/^(.*?)[\s:=,;]+(\d+)$/.exec(l)||/^()(\d+)$/.exec(l);if(!m){bad='Linha '+(i+1)+': escreva o nome e o número de hosts, ex.: "Financeiro 50".';return}var n=+m[2];if(n<1){bad='Linha '+(i+1)+': o número de hosts precisa ser 1 ou mais.';return}out.push({name:m[1].trim()||'Sub-rede '+(out.length+1),hosts:n})});return{list:out,error:bad}}
function runV(){var r=N.parse($('vnet').value,null),e=$('errv');vrows=[];$('vtb').innerHTML='';$('vsum').textContent='';
 if(r.error){e.textContent=/prefixo/.test(r.error)?'Informe a rede com prefixo, ex.: 192.168.10.0/24.':r.error;return}
 var base=(r.ip&N.mask(r.p))>>>0,res,head;
 if(vmode==='v'){var pl=parseList($('vlist').value);if(pl.error){e.textContent=pl.error;return}if(!pl.list.length){e.textContent='Adicione ao menos uma sub-rede.';return}
  res=N.vlsm(base,r.p,pl.list);e.textContent=res.error||'';vrows=res.rows;head=['Nome','Pedidos','Rede','Máscara','Primeiro host','Último host','Broadcast','Utilizáveis'];
  $('vsum').textContent='Usado: '+fmt(res.used)+' de '+fmt(res.size)+' endereços ('+Math.round(res.used/res.size*100)+'%). Livre a partir de '+(res.used<res.size?F(base+res.used):'—')+'.'}
 else{res=N.equal(base,r.p,+$('vn').value);if(res.error){e.textContent=res.error;return}e.textContent='';vrows=res.rows.map(function(c,i){c.name='Sub-rede '+(i+1);return c});head=['Nome','','Rede','Máscara','Primeiro host','Último host','Broadcast','Utilizáveis'];
  $('vsum').textContent=res.count+' sub-redes /'+res.prefix+' com '+fmt(res.rows[0].usable)+' hosts utilizáveis cada.'}
 $('vth').innerHTML='<tr>'+head.map(function(x){return'<th scope="col">'+x+'</th>'}).join('')+'</tr>';
 $('vtb').innerHTML=vrows.map(function(c){return'<tr><td class="t">'+esc(c.name)+'</td><td>'+(c.need||'')+'</td><td>'+F(c.network)+'/'+c.prefix+'</td><td>'+F(c.mask)+'</td><td>'+F(c.first)+'</td><td>'+F(c.last)+'</td><td>'+(c.prefix>=31?'—':F(c.broadcast))+'</td><td>'+fmt(c.usable)+'</td></tr>'}).join('')}
['vnet','vlist','vn'].forEach(function(i){$(i).addEventListener('input',runV)});
function vlink(){var u=(location.origin+location.pathname)+'?vnet='+encodeURIComponent($('vnet').value.trim());if(vmode==='v')u+='&vlsm='+encodeURIComponent(parseList($('vlist').value).list.map(function(x){return x.name+':'+x.hosts}).join(';'));else u+='&n='+$('vn').value;return u}
$('vshare').onclick=function(){if(!$('errv').textContent)copy(vlink(),$('vshare'))};
$('vcsv').onclick=function(){if(!$('errv').textContent)copy('nome;hosts;rede;mascara;primeiro;ultimo;broadcast;utilizaveis\n'+vrows.map(function(c){return[c.name,c.need||'',F(c.network)+'/'+c.prefix,F(c.mask),F(c.first),F(c.last),F(c.broadcast),c.usable].join(';')}).join('\n'),$('vcsv'))};
var rh='';for(p=8;p<=32;p++){var t=Math.pow(2,32-p),u=p===32?1:p===31?2:t-2;rh+='<tr data-p="'+p+'"><td><button type="button" aria-label="Aplicar /'+p+'">/'+p+'</button></td><td>'+F(N.mask(p))+'</td><td>'+F(~N.mask(p)>>>0)+'</td><td>'+fmt(t)+'</td><td>'+fmt(u)+(p===31?' (RFC 3021)':'')+'</td></tr>'}
$('ref').innerHTML=rh;$('ref').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;$('tab4').click();var p=b.closest('tr').dataset.p,ip=$('ip').value.trim().split(/[\/\s]/)[0]||'192.168.1.10';$('ip').value=ip+'/'+p;run();$('ip').scrollIntoView({behavior:'smooth',block:'center'});$('ip').focus({preventScroll:true})});
var q=new URLSearchParams(location.search);
if(q.get('ip')){$('ip').value=q.get('ip')+(q.get('p')?'/'+q.get('p'):'')}
if(q.get('vnet'))$('vnet').value=q.get('vnet');
if(q.get('vlsm'))$('vlist').value=q.get('vlsm').split(';').map(function(x){var i=x.lastIndexOf(':');return x.slice(0,i)+' '+x.slice(i+1)}).join('\n');
if(q.get('n')){$('vn').value=q.get('n');$('tabe').click()}
if(q.get('ip6')){$('ip6').value=q.get('ip6');$('tab6').click()}
run();runV();
})();
