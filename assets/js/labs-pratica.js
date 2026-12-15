// Prática 01 de Fundamentos (TI Ninja Labs). Apenas a rede simulada desta aba.
const $ = (id) => document.getElementById(id);
const on = (id, fn) => ($(id).onclick = fn);
const lab = new Lab();
const dlg = document.querySelector("dialog");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const command = "ping " + DNS;
const labels = { pc: "Estação", sw: "Switch", dns: "DNS / DHCP", gw: "Gateway", srv: "Filial" };
let pos = 0, speed = 1, tab = 0, model = 0, sequenceMode = false;
let highWater = -1, arrivedAt = -1, beforeCache = {}, beforeTable = {};
let pingLog = null, commandLine = "";
let prediction = null, solved = false, evidence = null;
function notify(name) {
  window.frameElement?.dispatchEvent(new Event(name));
}
function compareCourses() {
  if (window.frameElement) notify("comparar");
  else location.assign("/lp/trilhas/");
}
on("courses", compareCourses);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !dlg.open && window.frameElement) {
    e.preventDefault();
    notify("fechar");
  }
});

const coords = {
  pc: [84, 170],
  sw: [239, 174],
  dns: [389, 82],
  gw: [389, 231],
  srv: [570, 153],
};
function scene() {
  const f = lab.frames[pos],
    ids = { pc: lab.ip, sw: "Camada 2", gw: GW, dns: DNS, srv: REM };
  $("scene").pauseAnimations();
  $("scene").setCurrentTime(0);
  $("phase").hidden = !f;
  networkScene(
    $("scene"),
    Object.keys(coords).map((key) => ({
      id: key,
      type: key,
      x: coords[key][0],
      y: coords[key][1],
      name: labels[key] + (key === "pc" && lab.p ? " · /" + lab.p : ""),
      ip: ids[key],
    })),
    [
      ["pc", "sw"],
      ["sw", "dns"],
      ["sw", "gw"],
      ["gw", "srv"],
    ],
    f,
  );
  for (const el of $("scene").querySelectorAll("[data-node]")) {
    const key = el.dataset.node;
    el.onclick = () => device(key);
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", labels[key]);
    el.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        device(key);
      }
    };
  }
  if (f) showEcho(false);
}
function showEcho(arrived) {
  const f = lab.frames[pos],
    series = f?.series;
  if (!series) return;
  const completed = lab.frames
    .slice(0, pos + Number(arrived))
    .filter((x) => x.result)
    .map((x) => x.result);
  const finished = completed.length === series.count;
  const final = arrived && f.result;
  const via = f.path.map((k) => labels[k]).join(" → ");
  let why;
  if (f.proto === "ARP" || gatewayEcho(f)) why = explainFrame(f);
  else if (f.path[0] === "gw")
    why =
      "O gateway troca o quadro Ethernet e reduz o TTL. O número de sequência continua o mesmo.";
  else if (f.reply)
    why = "O destino devolve uma resposta com o mesmo número de sequência.";
  else
    why = f.path.includes("gw")
      ? "A filial está em outra rede. O switch entrega o quadro ao gateway."
      : "O switch encaminha o quadro na rede local sem reduzir o TTL.";
  if (f.path[0] === "srv")
    why =
      "A filial responde pela interface do gateway na rede 60. O IP de destino é o da estação.";
  const title =
    f.type === undefined
      ? f.proto + " · " + f.info
      : (f.reply ? "Volta · Echo Reply" : "Ida · Echo Request") +
        " · seq=" +
        f.seq +
        " · TTL=" +
        f.ttl;
  const phase = $("phase");
  phase.innerHTML =
    '<strong class="echoTitle"></strong><div class="echoVia"></div><div class="echoWhy"></div>';
  const caption = phase.querySelector(".echoTitle");
  caption.textContent = title;
  caption.style.color = f.reply ? "var(--vio)" : "var(--lime)";
  phase.querySelector(".echoVia").textContent = via;
  phase.querySelector(".echoWhy").textContent =
    final && !f.result.received ? f.result.line : why;
  if (final && !f.result.received)
    phase.querySelector(".echoWhy").style.color = "var(--warn)";
  const received = completed.filter((r) => r.received).length;
  feedback(
    finished
      ? series.summary
      : (f.seq
          ? "Ping " + f.seq + " de " + series.count
          : "Preparando o ping") +
          " · " +
          received +
          (received === 1 ? " resposta" : " respostas"),
    finished && received < series.count,
  );
  if (pingLog?.series === series && pos + Number(arrived) > arrivedAt) {
    $("log").textContent =
      pingLog.head +
      completed.map((r) => r.seq + " · " + r.line + "\n").join("") +
      (finished ? series.summary + "\n" : "");
    $("log").scrollTop = 1e6;
  }
}
function modal(title, html) {
  stop();
  $("dtitle").textContent = title;
  $("body").innerHTML = html;
  if (!dlg.open) dlg.showModal();
}
on("closeDialog", () => dlg.close());
function showTab(n) {
  tab = n;
  $("filter").hidden = $("captureCount").hidden = n > 1;
  document.querySelector("article").classList.toggle("dual", n === 1);

  ["packets", "term", "layers", "tables"].forEach(
    (k, i) => ($(k).hidden = n !== i),
  );
  document
    .querySelectorAll("[data-tab]")
    .forEach((b, i) => b.classList.toggle("active", n === i));
  if (n === 1 && lab.frames.length) $("packets").hidden = false;
  followRow();
  if (n === 1) $("cmd").focus({ preventScroll: true });
}
document
  .querySelectorAll("[data-tab]")
  .forEach((b) => (b.onclick = () => showTab(+b.dataset.tab)));
function details(f) {
  const layers = [
    ["Aplicação", ""],
    ["Apresentação", ""],
    ["Sessão", ""],
    ["Transporte", ""],
    [
      "Rede",
      f.proto === "ARP"
        ? ""
        : "IPv4 · " +
          f.src +
          " → " +
          f.dst +
          " · TTL " +
          f.ttl +
          (f.proto === "ICMP" ? " · ICMP" : ""),
    ],
    [
      "Enlace",
      "Ethernet · " +
        f.from +
        " → " +
        f.to +
        (f.proto === "ARP" ? " · ARP" : ""),
    ],
    ["Física", "Enlace simulado"],
  ];
  const groups = model
    ? [
        ["Aplicação", ""],
        layers[3],
        ["Internet", layers[4][1]],
        ["Acesso à rede", layers[5][1]],
      ]
    : layers;
  return groups
    .map(
      ([k, v], i) =>
        '<div class="layer"><b>' +
        (groups.length - i) +
        " · " +
        k +
        "</b> &nbsp; " +
        (v.trim() || "—") +
        "</div>",
    )
    .join("");
}

function render() {
  const f = lab.frames[pos];
  scene();
  highWater = Math.max(highWater, pos);
  $("seek").max = Math.max(0, lab.frames.length - 1);
  $("seek").value = pos;
  $("seek").disabled = lab.frames.length < 2;
  drawFlow(f);
  startFrame(f);
  renderDashboard(f);
  renderLayers(f);
  showTables(f ? lab.frames[pos - 1] : null);
}
function arrive(f) {
  showEcho(true);
  arrivedAt = Math.max(pos, arrivedAt);
  showTables(f);
  renderDashboard(f, true);
  if (pos !== lab.frames.length - 1) return;
  if (lab.frames.some(localReply)) {
    evidence = lab.frames;
    $("proof").hidden = false;
    const cached = lab.frames[0].proto !== "ARP";
    feedback(cached
      ? "O MAC do servidor já estava no cache ARP. O ping começou direto com ICMP."
      : "Teste concluído. Escolha a evidência na captura.");
    $("action").textContent = "Repetir ping";
  } else {
    $("tip").textContent = f.src === REM
      ? "A filial está em outra sub-rede. A resposta passou pelo gateway e chegou com TTL 63."
      : "O gateway respondeu ao ping. Para verificar o encaminhamento, teste a filial.";
  }
  progress();
  // Em telas pequenas o mapa vem antes da missão. Não interromper quem lê a captura.
  const actions = $("actions");
  if (matchMedia("(max-width: 800px)").matches && actions.getBoundingClientRect().bottom > innerHeight) {
    actions.scrollIntoView({ block: "nearest", behavior: reduced.matches ? "instant" : "smooth" });
  }
}
function renderLayers(f) {
  $("layers").innerHTML = f
    ? '<button id="model">Modelo ' +
      (model ? "TCP/IP ⇄ OSI" : "OSI ⇄ TCP/IP") +
      "</button> &nbsp; " +
      f.info +
      details(f)
    : "Gere tráfego para examinar as camadas.";
  if (f)
    on("model", () => {
      model = 1 - model;
      renderLayers(f);
    });
}
function showTables(frame) {
  $("tables").innerHTML =
    "<b>Cache DNS do servidor · estado atual</b><pre>" +
    (Object.entries(lab.dnsCache)
      .map(([name, address]) => name + "   A   " + address)
      .join("\n") || "Vazio") +
    "</pre><b>Cache ARP da estação</b><pre>" +
    Object.entries(
      frame?.cache ?? (lab.frames.length ? beforeCache : lab.cache),
    )
      .map(([k, v]) => k + "   " + mac[v])
      .join("\n") +
    "</pre><b>Tabela MAC do switch</b><pre>" +
    Object.entries(
      frame?.table ?? (lab.frames.length ? beforeTable : lab.table),
    )
      .map(([k, v]) => k + "   " + labels[v])
      .join("\n") +
    "</pre>";
}
function feedback(msg, error = false) {
  $("status").textContent = msg;
  $("status").style.color = error ? "var(--warn)" : "var(--lime)";
}
function setView(sequence) {
  sequenceMode = sequence;
  $("network").setAttribute("aria-pressed", !sequence);
  $("sequence").setAttribute("aria-pressed", sequence);
  $("flow").hidden = !sequence;
  $("scene").style.visibility = sequence ? "hidden" : "visible";
  drawFlow(lab.frames[pos]);
}
function drawFlow(f) {
  if (!sequenceMode) return;
  const flow = $("flow");
  flow.replaceChildren();
  if (!f) {
    flow.textContent = "Execute o teste para ver a sequência de mensagens.";
    return;
  }
  const nodes = ["pc", "sw", "dns", "gw", "srv"].filter((id) =>
    lab.frames.some((frame) => frame.path.includes(id)),
  );
  const point = (id) => ((nodes.indexOf(id) + 0.5) * 100) / nodes.length;
  for (const id of nodes) {
    const label = document.createElement("b");
    label.style.left = point(id) + "%";
    label.textContent = flow.clientWidth < 430 && id === "dns" ? "DNS" : labels[id];
    flow.append(label);
  }
  const start = Math.max(0, pos - 4);
  lab.frames
    .slice(start, Math.min(highWater + 1, start + 5))
    .forEach((x, i) => {
      const a = point(x.path[0]),
        b = point(x.path.at(-1));
      const row = document.createElement("button");
      row.className =
        (i + start === pos ? "live " : "") + (a < b ? "forward" : "reverse");
      row.style.left = Math.min(a, b) + "%";
      row.style.width = Math.abs(b - a) + "%";
      row.style.top = 18 + 16 * i + "%";
      row.textContent =
        start +
        i +
        1 +
        " · " +
        x.proto +
        " " +
        x.info +
        (x.type !== undefined ? " #" + x.seq : "");
      row.title = row.textContent;
      row.setAttribute("aria-label", row.title);
      const width = (flow.clientWidth * Math.abs(b - a)) / 100;
      if (width < row.title.length * 7.5 + 20) {
        row.textContent = x.proto === "ICMP"
          ? (x.reply ? "Reply " : "Request ") + x.seq
          : x.path[0] === "pc" ? "ARP ?" : "ARP ✓";
      }
      if (i + start === pos) row.style.color = protocolColor(x);
      row.onclick = () => inspect(start + i);
      flow.append(row);
    });
}
const localReply = (f) =>
  f.proto === "ICMP" &&
  f.reply &&
  f.path.join("/") === "dns/sw/pc";
function node(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function btn(text, fn, cls) {
  const b = node("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}

const hypotheses = [
  "Servidor → switch → estação",
  "Servidor → gateway → estação",
  "Servidor → estação, sem switch",
];
function progress() {
  const n = solved ? 3 : evidence ? 2 : prediction !== null ? 1 : 0;
  $("count").textContent = n === 3 ? "✓ Prática validada" : n + " de 3 etapas";
  document.querySelector("progress").value = n;
  document.querySelectorAll("nav button").forEach((b, i) => {
    b.classList.toggle("current", i === n);
    if (i === n) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
    b.firstChild.textContent = i < n ? "✓" : "0" + (i + 1);
  });
  $("validate").disabled = !evidence;
  $("observe").disabled = prediction === null;
}
function study(title, caption) {
  modal(title, "");
  const box = node("div", null, "studyBox");
  box.append(node("small", caption));
  $("body").append(box);
  return box;
}
function predict(next) {
  const box = study("Antes do teste", "PREVISÃO · Comunicação local");
  box.append(
    node("strong", "Qual caminho a resposta de eco percorre para voltar à estação?"),
    node("p", "Escolha uma hipótese. Você pode rever sua ideia depois de observar os pacotes."),
  );
  hypotheses.forEach((text, i) => box.append(btn(text, () => {
    prediction = i;
    dlg.close();
    next();
  }, "choice")));
}
function prove() {
  if (evidence !== lab.frames || !evidence) return;
  const box = study("Comprovar resultado", "EVIDÊNCIA · Comunicação local");
  const msg = node("div", null, "studyMsg");
  msg.setAttribute("role", "status");
  const list = node("div", null, "evidenceList");
  box.append(node("p", "Sua previsão · " + hypotheses[prediction]),
    node("strong", "Marque a resposta de eco que voltou pelo switch."), msg, list);
  evidence.forEach((f, i) => {
    if (f.seq > 1) return;
    const row = btn("", () => {
      if (!localReply(f)) {
        msg.textContent = f.proto === "ARP"
          ? "O ARP descobre o endereço físico. Procure a resposta do ping entre os quadros ICMP."
          : "Esse é o pedido que saiu da estação. Qual quadro fez o caminho de volta?";
        row.classList.add("retry");
        return;
      }
      if (!solved) notify("LabConcluido");
      solved = true;
      progress();
      feedback("✓ Prática validada");
      $("proof").hidden = true;
      $("tip").textContent = "";
      box.replaceChildren(
        node("small", "PRÁTICA VALIDADA"),
        node("strong", "✓ Quadro " + (i + 1) + " · " + f.info),
        node("p", prediction === 0 ? "Sua previsão se confirmou." : "Você previu outro caminho. Veja por onde a resposta voltou."),
        node("strong", hypotheses[0]),
        node("p", "A estação e o servidor estão na mesma sub-rede. O ping voltou pelo switch. Esse teste ainda não diz se o gateway funciona."),
        node("p", "Para testar o caminho pelo gateway, envie um ping à filial e compare os quadros."),
        btn("Ver quadro " + (i + 1), () => inspect(i)),
        btn("Testar a filial", testBranch, "accent"),
        btn("Comparar trilhas →", compareCourses),
      );
      dlg.scrollTop = 0;
      box.querySelector("button").focus({preventScroll: true});
    }, "choice");
    row.append(node("b", "#" + (i + 1) + " · " + f.proto + " · " + f.info),
      node("span", f.path.map(k => labels[k]).join(" → ") + (f.proto === "ICMP" ? " · TTL " + f.ttl : "")));
    list.append(row);
  });
  if (evidence.some(f => f.seq > 1)) box.append(node("small", "A lista mostra a preparação e a primeira tentativa de ping."));
}
function clearCapture() {
  clearFrame();
  pos = 0;
  highWater = arrivedAt = -1;
  beforeCache = {...lab.cache};
  beforeTable = {...lab.table};
  evidence = pingLog = null;
  commandLine = "";
  $("filter").replaceChildren();
  $("proof").hidden = true;
  $("action").textContent = "Executar teste";
  $("tip").textContent = "";
  feedback("");
  progress();
}
function reset() {
  Object.assign(lab, new Lab());
  prediction = null;
  solved = false;
  $("log").textContent = "";
  clearCapture();
  selectPane("mission");
  setView(false);
  showTab(0);
  render();
}
// O motor calcula o comando inteiro. Um novo teste herda apenas o que já chegou.
function observedState() {
  if (!lab.frames.length || arrivedAt === lab.frames.length - 1) return {};
  const last = lab.frames[arrivedAt];
  return { cache: {...(last?.cache ?? beforeCache)}, table: {...(last?.table ?? beforeTable)} };
}
function ping(c, terminal = false) {
  const local = c.split(" ").includes(DNS);
  if (local && prediction === null) return predict(() => ping(c, terminal));
  Object.assign(lab, observedState());
  clearCapture();
  commandLine = c;
  lab.run(c);
  const series = lab.frames[0].series;
  pingLog = { series, head: $("log").textContent + "C:\\Ninja> " + c + "\nPing para " +
    series.address + " com 32 bytes de dados (tempos simulados)\n" };
  showTab(terminal ? 1 : 0);
  selectPane("live");
  render();
  play();
  if (local) notify("LabExecutado");
  const map = document.querySelector(".map");
  map.scrollIntoView({block: matchMedia("(max-width: 800px)").matches ? "start" : "nearest"});
}
function testBranch() {
  dlg.close();
  setView(false);
  ping("ping -n 1 " + REM);
}
function device(k) {
  if (k === "sw") {
    showTab(3);
    $("tables").scrollIntoView({block: "nearest"});
    return;
  }
  const descriptions = {
    pc: "A estação do escritório envia o ping.",
    dns: "O servidor local responde ao ping. Ao usar o endereço IP, você testa o alcance sem consultar um nome.",
    gw: "O gateway liga a rede do escritório à rede da filial.",
    srv: "O servidor da filial está em outra sub-rede.",
  };
  const ip = {pc: PC, dns: DNS, gw: GW, srv: REM}[k];
  const rows = [["IPv4", ip], ["Máscara", "255.255.255.0"], ["MAC", mac[k]]];
  if (k === "pc") rows.push(["Gateway", GW], ["DNS", DNS]);
  modal(labels[k], "<p>" + descriptions[k] + "</p>" + factList(rows));
  if (k !== "pc") $("body").append(btn("Ping " + ip, () => {
    dlg.close();
    ping(k === "dns" ? command : "ping -n 1 " + ip);
  }, "accent"));
}
function help() {
  const box = study("Como usar", "FUNDAMENTOS DE REDE · LAB 01");
  box.append(
    node("p", "1. Clique em Executar teste e escolha por onde a resposta deve voltar."),
    node("p", "2. Acompanhe o pacote no mapa. Pause ou use as setas para ver um quadro por vez. Clique numa linha do fluxo para inspecioná-la."),
    node("p", "3. No fim, clique em Comprovar resultado. Se errar o quadro, leia a pista e tente de novo."),
    node("p", "Repita o ping sem reiniciar. Confira em Tabelas por que o segundo teste pode ter menos quadros."),
    btn("Voltar à prática", () => dlg.close(), "accent"));
}
on("action", () => ping(command));
on("predict", () => predict(() => ping(command)));
on("observe", () => {
  if (!lab.frames.some(localReply)) return ping(command);
  jump(0);
  play();
});
on("proof", prove);
on("validate", prove);
on("config", () => device("pc"));
on("dnsLab", () => device("dns"));
on("branch", testBranch);
on("reset", reset);
on("helpOpen", help);
on("lessonHelp", help);
on("review", () => modal("Fundamentos de Rede",
  "<p><b>Módulo 1 · Redes e TCP/IP</b></p><p>Aula 01 · O que é uma rede</p><p>Repita o teste e compare a captura com o cache ARP da estação na aba Tabelas.</p>"));
on("hint", () => {
  $("tip").textContent = $("tip").textContent ? "" : evidence
    ? "Procure um Echo Reply com origem em " + DNS + " e destino em " + PC + "."
    : "Compare os endereços da estação e do servidor. Com /24, os três primeiros números identificam a rede.";
});
on("theme", () => {
  document.body.classList.toggle("light");
  const f = lab.frames[pos];
  scene();
  if (f) {
    $("scene").setCurrentTime(clock.elapsed / 1000);
    if (clock.arrived) showEcho(true);
    traceHop(f, clock.arrived ? 1 : clock.elapsed / 1020);
    drawFlow(f);
  }
  renderDashboard(f, clock.arrived);
});
on("network", () => setView(false));
on("sequence", () => setView(true));
$("seek").oninput = () => jump(Number($("seek").value));
const examples = ["ipconfig /all", "arp -a", "arp -d", "route print", command, "ping " + GW, "ping " + REM];
for (const c of [...examples, "help"]) {
  $("examples").append(btn(c, () => {
    $("cmd").value = c;
    $("cmd").focus({preventScroll: true});
  }));
}
$("shell").onsubmit = (e) => {
  e.preventDefault();
  const c = $("cmd").value.trim().toLowerCase().replace(/\s+/g, " ");
  $("cmd").value = "";
  if (!c) return;
  const match = /^ping (?:-n (?:[1-9]|10) )?([\d.]+)$/.exec(c);
  if (match && [DNS, GW, REM].includes(match[1])) return ping(c, true);
  let out = "Comando fora desta prática. Digite help para ver os comandos.";
  if (c === "help") out = examples.join("\n") + "\nUse ping -n 1 seguido do IP para enviar um único pedido de eco.";
  else if (["ipconfig", "ipconfig /all", "arp -a", "route print"].includes(c))
    out = Object.assign(new Lab(), lab, observedState()).run(c);
  else if (c === "arp -d") {
    Object.assign(lab, observedState());
    out = lab.run(c);
    clearCapture();
    showTab(1);
    selectPane("mission");
    render();
  }
  const text = "C:\\Ninja> " + c + "\n" + out + "\n";
  if (pingLog) pingLog.head += text;
  $("log").textContent += text;
  $("log").scrollTop = 1e6;
};
bindReplay();
reset();
