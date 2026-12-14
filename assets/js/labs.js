/* Práticas públicas com o motor do TI Ninja Labs (web/engine.js, 2ad1ba4).
   Nenhum pacote sai do navegador. A simulação não usa sessão nem progresso de aluno. */
(() => {
  const modal = document.createElement("dialog");
  modal.className = "lab";
  modal.setAttribute("aria-labelledby", "lab-title");
  const trilhas = document.currentScript.dataset.trilhas;
  modal.innerHTML = `
    <div class="lab-head">
      <strong id="lab-title">TI Ninja Labs</strong><span>Prática gratuita</span>
      <button type="button" aria-label="Fechar simulador" data-close>×</button>
    </div>
    <div class="lab-body">
      <div class="lab-choices">
        <button data-task="0">01 · Ping local</button>
        <button data-task="1">02 · Falha de DNS</button>
      </div>
      <div class="lab-view">
        <h2 id="lab-question"></h2>
        <p id="lab-tip"></p>
        <svg viewBox="0 0 650 252" role="img" aria-label="A estação se liga ao switch. No switch ficam o servidor DNS da rede local e o gateway que leva à filial.">
          <path d="M80 161H574M238 161L355 46" stroke="#b1c6e6" stroke-width="4" fill="none"/>
          <polyline id="lab-route" fill="none" stroke-width="5" stroke-linejoin="round" stroke="#144bec"/>
          <g id="lab-nodes"></g>
          <circle id="lab-packet" r="10" stroke="#123055" stroke-width="3" fill="#55edba" visibility="hidden"/>
        </svg>
        <div class="lab-bar"><code id="lab-cmd"></code><button class="tn-button" id="lab-run">Executar ping</button></div>
        <div class="lab-play" hidden>
          <button id="lab-back" aria-label="Quadro anterior">←</button>
          <button id="lab-pause">Pausar</button>
          <button id="lab-forward" aria-label="Próximo quadro">→</button>
          <span id="lab-count"></span>
          <button id="lab-skip">Resultado</button>
        </div>
        <div id="lab-detail" hidden><strong></strong><div></div></div>
        <div id="lab-result" role="status"></div>
        <div class="lab-repair" hidden>
          <label for="lab-dns">DNS da estação</label>
          <select id="lab-dns">
            <option>192.168.50.99</option><option>192.168.50.1</option><option>192.168.50.10</option>
          </select>
          <button class="tn-button" id="lab-apply">Aplicar e testar</button>
        </div>
        <details id="lab-log" hidden><summary>Saída do terminal simulado</summary><pre></pre></details>
      </div>
      <div class="lab-foot">
        <button id="lab-reset">Reiniciar</button>
        <button id="lab-next" hidden>Testar falha de DNS →</button>
        <a href="#oferta" data-cta="ver-preco">Ver o curso completo →</a>
      </div>
    </div>`;
  document.body.append(modal);
  const find = (sel) => modal.querySelector(sel);
  const nodes = {
    pc:[80,161,"Estação",PC,"M-20 -16H20V9H-20ZM0 9V16M-12 16H12"],
    sw:[238,161,"Switch","","M-21 -11H21V11H-21ZM-15 0H-11M-6 0H-2M3 0H7M12 0H16"],
    dns:[355,46,"Servidor DNS",DNS,"M-19 -15H19V-2H-19ZM-19 2H19V15H-19ZM-13 -8H-8M-13 8H-8"],
    gw:[414,161,"Gateway",GW,"M-16 -7H16L7 -16M16 7H-16L-7 16"],
    srv:[574,161,"Filial",REM,"M-19 -15H19V-2H-19ZM-19 2H19V15H-19ZM-13 -8H-8M-13 8H-8"]
  };
  find("#lab-nodes").innerHTML = Object.entries(nodes).map(([key,[x,y,label,ip,d]]) =>
    `<g id="device-${key}" transform="translate(${x} ${y})">
      <rect x="-34" y="-29" width="68" height="58" rx="12"/>
      <path d="${d}"/>
      <text x="${key==="dns"?46:0}" y="${key==="dns"?0:55}">${label}</text>
      <text class="ip" x="${key==="dns"?46:0}" y="${key==="dns"?25:79}">${ip}</text>
    </g>`).join("");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const run = find("#lab-run"), pause = find("#lab-pause"), back = find("#lab-back");
  const next = find("#lab-forward"), result = find("#lab-result"), detail = find("#lab-detail");
  const cmd = find("#lab-cmd"), log = find("#lab-log"), repair = find(".lab-repair");
  const packet = find("#lab-packet"), route = find("#lab-route"), dns = find("#lab-dns");
  let task, net, frames, index, timer, motion, finished, opener;
  function stop() {
    clearTimeout(timer);
    timer = null;
    if (motion) motion.cancel();
    pause.textContent = "Continuar";
  }
  function reset(id) {
    stop();
    task = id;
    net = new Lab();
    if (task) net.set({dns:LAN+"99"});
    dns.value = net.dns;
    for (const b of modal.querySelectorAll("[data-task]"))
      b.setAttribute("aria-pressed", String(Number(b.dataset.task)===id));
    find("#lab-question").textContent = task ? "O portal da filial não abre." : "Por onde volta a resposta do ping?";
    find("#lab-tip").textContent = task
      ? "Teste o nome do portal. Confira para qual endereço a estação tenta enviar a consulta de DNS."
      : "A estação e o servidor estão na mesma sub-rede. Execute o ping e veja se a resposta passa pelo gateway.";
    cmd.textContent = "ping -n 2 " + (task ? "portal.ninja.test" : DNS);
    route.removeAttribute("points");
    packet.setAttribute("visibility","hidden");
    for (const g of modal.querySelectorAll("#lab-nodes g")) g.classList.remove("active");
    repair.hidden = log.hidden = detail.hidden = find(".lab-play").hidden = find("#lab-next").hidden = true;
    log.open = false;
    result.textContent = "";
    run.disabled = false;
    run.textContent = "Executar ping";
  }
  function show(i,playing) {
    stop();
    index = i;
    const frame = frames[i], path = frame.path;
    back.disabled = i===0;
    next.disabled = i===frames.length-1;
    find("#lab-count").textContent = `${i+1} / ${frames.length}`;
    for (const id in nodes) find("#device-"+id).classList.toggle("active",path.includes(id));
    const coords = path.map(key=>nodes[key].slice(0,2));
    route.setAttribute("points",coords.map(p=>p.join(",")).join(" "));
    packet.setAttribute("visibility","visible");
    const keys = coords.map(([x,y])=>({transform:`translate(${x}px,${y}px)`}));
    packet.style.transform = keys.at(-1).transform;
    detail.hidden = false;
    detail.firstElementChild.textContent = frame.proto+" · "+frame.info;
    detail.lastElementChild.textContent = path.map(key=>nodes[key][2]).join(" → ");
    if (!playing) {
      if (i === frames.length-1) pause.textContent = "Rever";
      return;
    }
    if (!reduced.matches) motion = packet.animate(keys, {duration:810,easing:"ease-in-out"});
    pause.textContent = "Pausar";
    timer = setTimeout(() => i+1 < frames.length ? show(i+1,true) : finish(), 1100);
  }
  function finish() {
    show(frames.length-1,false);
    pause.textContent = "Rever";
    if (finished) return;
    finished = true;
    run.disabled = false;
    run.textContent = "Repetir ping";
    log.hidden = false;
    const failed = task && net.dns!==DNS;
    repair.hidden = !failed;
    find("#lab-next").hidden = Boolean(task);
    if (failed) {
      result.textContent = `O DNS configurado (${net.dns}) não atende esta consulta. Compare o endereço com o servidor DNS do desenho. Escolha o endereço correto e teste de novo.`;
    } else {
      result.textContent = task
        ? "Funcionou! O DNS retornou 192.168.60.10. Como a filial está em outra rede, o ping passou pelo gateway e recebeu duas respostas."
        : "Duas respostas! O pacote voltou do servidor pelo switch, direto à estação. O gateway ficou fora do caminho porque os dois estão na mesma rede. " +
          (frames[0].proto==="ARP" ? "Repita o ping para ver o que muda." : "Agora há menos quadros. A estação já guardou o endereço físico do servidor no cache ARP.");
      window.tnEv?.("trackCustom","LabConcluido",{pratica:task?"dns":"ping"});
    }
  }
  function execute() {
    finished = false;
    run.disabled = true;
    result.textContent = "";
    find("#lab-next").hidden = repair.hidden = log.hidden = true;
    log.open = false;
    log.querySelector("pre").textContent = net.run(cmd.textContent);
    frames = net.frames;
    window.tnEv?.("trackCustom","LabExecutado",{pratica:task?"dns":"ping"});
    if (!frames.length) {
      find(".lab-play").hidden = detail.hidden = true;
      packet.setAttribute("visibility","hidden");
      route.removeAttribute("points");
      for (const g of modal.querySelectorAll("#lab-nodes g")) g.classList.remove("active");
      repair.hidden = log.hidden = run.disabled = false;
      result.textContent = log.querySelector("pre").textContent + " O gateway é o caminho para a filial. Qual endereço pertence ao servidor DNS?";
      dns.focus({preventScroll:true});
      return;
    }
    find(".lab-play").hidden = false;
    show(0,true);
    pause.focus({preventScroll:true});
  }
  run.onclick = execute;
  find("#lab-apply").onclick = () => {net.set({dns:dns.value}); execute();};
  pause.onclick = () => timer ? show(index,false) : show(index===frames.length-1 ? 0 : index,true);
  back.onclick = () => show(index-1,false);
  next.onclick = () => index+1===frames.length-1 ? finish() : show(index+1,false);
  find("#lab-skip").onclick = finish;
  find("#lab-next").onclick = () => {reset(1);run.focus();};
  find("#lab-reset").onclick = () => {reset(task);run.focus();};
  modal.querySelectorAll("[data-task]").forEach(b=>b.onclick=()=>reset(Number(b.dataset.task)));
  function openLab(from) {
    if (modal.open) return;
    opener = from;
    reset(0);
    modal.showModal();
    modal.scrollTop = 0;
    window.tnEv?.("trackCustom","LabAberto");
  }
  document.querySelectorAll('a[href="#simulador"]').forEach(a=>a.onclick=e=>{
    if (e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    e.preventDefault();
    openLab(a);
  });
  modal.onclose = () => {
    stop();
    if (location.hash==="#simulador") history.replaceState(null,"",location.pathname+location.search);
    opener?.focus({preventScroll:true});
  };
  find("[data-close]").onclick = () => modal.close();
  const convite = find(".lab-foot a");
  if (trilhas) {
    convite.setAttribute("href", trilhas);
    convite.textContent = "Comparar trilhas →";
  }
  convite.onclick = () => modal.close();
  window.addEventListener("hashchange",()=>{if(location.hash==="#simulador") openLab();});
  if (location.hash==="#simulador") openLab();
})();
