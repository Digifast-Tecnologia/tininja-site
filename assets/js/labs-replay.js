// Um relógio para o SVG, o terminal e a validação. Tempo visual e RTT são independentes.
const clock = {
  running: false,
  arrived: false,
  elapsed: 0,
  tick: 0,
  frame: null,
};
function clearFrame() {
  stop();
  clock.frame = null;
  clock.arrived = false;
}
function stop() {
  cancelAnimationFrame(clock.tick);
  clock.tick = 0;
  clock.running = false;
  document.getElementById("play").textContent = "▶ Reproduzir";
}
function startFrame(f) {
  cancelAnimationFrame(clock.tick);
  Object.assign(clock, { elapsed: 0, frame: f, arrived: false, tick: 0 });
  if (f) animateFrame();
}
function animateFrame() {
  let last = performance.now();
  const f = clock.frame;
  const travel = f.proto === "DHCP" ? 3420 : f.series ? 1020 : 1510;
  const duration = travel + (f.proto === "DHCP" ? 1250 : f.series ? 650 : 850);
  function step(now) {
    clock.elapsed += Math.max(0, Math.min(150, now - last)) * speed;
    last = now;
    const t = clock.elapsed;
    $("scene").setCurrentTime(reduced.matches ? travel / 1000 : t / 1000);
    traceHop(f, t / travel);
    $("signal").style.setProperty(
      "--travel",
      Math.min(1, t / travel) * 100 + "%",
    );
    if (!clock.arrived && t >= travel) {
      clock.arrived = true;
      arrive(f);
    }
    if (t >= duration || (!clock.running && clock.arrived)) {
      if (!clock.running || pos === lab.frames.length - 1) return stop();
      pos++;
      return render();
    }
    clock.tick = requestAnimationFrame(step);
  }
  clock.tick = requestAnimationFrame(step);
}
function play() {
  if (clock.running) return stop();
  if (!lab.frames.length) return $("action").click();
  if (!$("mission").hidden) selectPane("live");
  clock.running = true;
  $("play").textContent = "Ⅱ Pausar";
  if (
    clock.frame !== lab.frames[pos] ||
    (clock.arrived && pos === lab.frames.length - 1)
  ) {
    pos = 0;
    render();
  } else if (!clock.tick) animateFrame();
}
function jump(i) {
  stop();
  pos = i;
  selectPane("live");
  render();
}
function bindReplay() {
  on("play", play);
  for (const [id, n] of [
    ["prev", -1],
    ["next", 1],
  ])
    on(id, () => jump(Math.max(0, Math.min(lab.frames.length - 1, pos + n))));
  $("speed").oninput = () => {
    speed = Number($("speed").value);
    $("rate").textContent = speed.toLocaleString("pt-BR") + "×";
    $("speed").setAttribute("aria-valuetext", $("rate").textContent);
  };
  $("filter").onchange = renderCapture;
  document
    .querySelectorAll("[data-pane]")
    .forEach((b) => (b.onclick = () => selectPane(b.dataset.pane)));
  document.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      dlg.open ||
      document.body.classList.contains("editing") ||
      e.target.closest("button,input,select,textarea,[contenteditable]")
    )
      return;
    const key = { " ": "play", ArrowLeft: "prev", ArrowRight: "next" }[e.key];
    if (key) {
      e.preventDefault();
      $(key).click();
    }
  });
}
function protocolColor(f) {
  const light = document.body.classList.contains("light");
  if (f.real?.reply)
    return f.real.result.status === "NOERROR"
      ? light
        ? "#007c68"
        : "#62e0b1"
      : light
        ? "#b53527"
        : "#ff917e";
  if (f.lookup) {
    const d = f.lookup;
    if (d.timeout || ["servfail", "nxdomain"].includes(d.kind))
      return light ? "#b53527" : "#ff917e";
    if (d.kind === "referral") return light ? "#6941c9" : "#c49aff";
    if (d.reply) return light ? "#007c68" : "#62e0b1";
  }
  return ({
    ARP: ["#ac5708", "#ffc16c"],
    ICMP:
      f.info === "Echo Reply" ? ["#7441c9", "#c49aff"] : ["#007c68", "#62e0b1"],
    DNS: ["#1764bf", "#76beff"],
    DHCP: ["#ad357d", "#ff98d2"],
    HTTP: ["#be3d31", "#ff9c80"],
    TCP: ["#4b4bcc", "#99aaff"],
    UDP: ["#087695", "#70d5ed"],
  }[f.proto] || ["#52628c", "#c6caee"])[light ? 0 : 1];
}
function selectPane(id) {
  for (const b of document.querySelectorAll("[data-pane]")) {
    const selected = b.dataset.pane === id;
    b.setAttribute("aria-pressed", selected);
    $(b.dataset.pane).hidden = !selected;
  }
  $("guideBody").scrollTop = 0;
}
const concepts = {
  ARP: [
    "Endereço físico",
    "O ARP procura o MAC do próximo salto na rede local. A pergunta vai a todos. A resposta normalmente volta só para quem perguntou.",
    "Enlace",
    "EtherType 0x0806",
  ],
  DNS: [
    "Resolução de nome",
    "A consulta do tipo A solicita um IPv4. O cliente precisa da resposta antes de enviar o ping por nome.",
    "Aplicação",
    "UDP · porta 53",
  ],
  ICMP: [
    "Teste de alcance",
    "Cada requisição de eco espera uma resposta com a mesma sequência. Um ping bem-sucedido comprova o retorno do eco, mas o serviço ainda pode estar indisponível.",
    "Rede",
    "IPv4 · protocolo 1",
  ],
  HTTP: [
    "Portal da filial",
    "O navegador pede a página pelo caminho /. O servidor devolve o HTML em texto aberto neste exemplo de HTTP/1.1.",
    "Aplicação",
    "TCP · porta 80",
  ],
  TCP: [
    "Abertura da conexão",
    "SYN, SYN + ACK e ACK sincronizam a comunicação. A porta identifica o serviço. A negociação TLS fica fora deste teste.",
    "Transporte",
    "IPv4 · protocolo 6",
  ],
  UDP: [
    "Datagrama",
    "A aplicação envia dados sem abrir conexão. Neste teste, o serviço de eco na porta 7 devolve a mensagem.",
    "Transporte",
    "IPv4 · protocolo 17",
  ],
  DHCP: [
    "Configuração automática",
    "O cliente procura servidores, recebe uma oferta, pede o endereço e aguarda a confirmação para aplicar as opções.",
    "Aplicação",
    "UDP · portas 67 e 68",
  ],
};
function gatewayEcho(f) {
  return (
    f.proto === "ICMP" &&
    [GW, GW_REMOTE].some((ip) => ip === f.src || ip === f.dst)
  );
}
function explainFrame(f) {
  if (gatewayEcho(f))
    return f.reply
      ? "O próprio gateway responde com um novo pacote de TTL 64."
      : "O destino é uma interface do próprio gateway. O pacote não precisa ser encaminhado.";
  if (f.lookup) return f.lookup.why;
  if (f.proto === "DNS")
    return f.info === "NXDOMAIN"
      ? "O servidor respondeu que o nome consultado não existe."
      : "Consulta" === f.info.slice(0, 8)
        ? "A estação pergunta ao resolvedor qual IPv4 corresponde a " +
          f.question +
          "."
        : "O registro A informa o IPv4 de " + f.question + ".";
  if (f.proto === "ARP")
    return f.to === mac.all
      ? "O endereço procurado é o do próximo salto. O switch distribui a pergunta pelas demais portas do segmento."
      : "A estação registra a associação entre IP e MAC quando recebe esta resposta.";
  if (f.path[0] === "gw")
    return "O roteador monta outro quadro. Os endereços IP continuam iguais e o TTL cai de 64 para 63.";
  if (f.proto === "HTTP")
    return f.info === "GET /"
      ? "O navegador envia GET / e identifica portal.ninja.test no cabeçalho Host."
      : "O servidor envia 200 OK. Content-Length informa o tamanho do corpo HTML em bytes.";
  return concepts[f.proto][1];
}
function factList(rows) {
  return (
    '<dl class="facts">' +
    rows
      .map(
        ([key, value]) =>
          "<div><dt>" + key + "</dt><dd>" + value + "</dd></div>",
      )
      .join("") +
    "</dl>"
  );
}
function phaseName(f) {
  if (f.proto === "DHCP") return f.info.split(" ")[0];
  if (f.proto === "TCP" || f.proto === "HTTP") return f.info;
  if (f.proto === "ICMP") return f.seq ? "Ping " + f.seq : "ICMP";
  return f.proto;
}
function renderRail() {
  const rail = $("rail");
  rail.replaceChildren();
  let active;
  lab.frames.slice(0, highWater + 1).forEach((f, i) => {
    if (i === 0 || phaseName(lab.frames[i - 1]) !== phaseName(f)) {
      active = document.createElement("button");
      active.textContent = phaseName(f);
      active.title = "Rever a partir do quadro " + (i + 1);
      active.style.setProperty("--tone", protocolColor(f));
      active.onclick = () => jump(i);
      rail.append(active);
    }
    if (i === pos) active.setAttribute("aria-current", "step");
    if (i <= pos) active.classList.add("seen");
  });
  const b = rail.querySelector("[aria-current]");
  if (b)
    rail.scrollLeft = b.offsetLeft - rail.clientWidth / 2 + b.offsetWidth / 2;
}
function renderDashboard(f, arrived = false) {
  $("prev").disabled = !f || pos === 0;
  $("next").disabled = !f || pos === lab.frames.length - 1;
  $("counter").textContent = f ? pos + 1 + " / " + lab.frames.length : "—";
  $("signal").textContent = commandLine;
  $("signal").hidden = !commandLine;
  $("signal").title = commandLine;
  $("signal").style.setProperty(
    "--tone",
    f ? protocolColor(f) : "var(--primary)",
  );
  $("signal").style.setProperty("--travel", arrived ? "100%" : "0%");
  $("brief").innerHTML =
    "<small>COMANDO DA PRÁTICA</small><code>" + command + "</code>";
  $("stepLabel").textContent = f?.lookup?.local
    ? "CONSULTA LOCAL"
    : f
      ? "QUADRO " +
        (pos + 1) +
        " DE " +
        lab.frames.length +
        "   ·   " +
        (arrived ? "FIM DO TRECHO" : "EM TRÂNSITO")
      : "Sem tráfego neste comando";
  $("facts").replaceChildren();
  renderRail();
  renderCapture();
  if (!f) {
    $("summary").textContent = "Execute um teste para acompanhar as mensagens.";
    return;
  }
  const tone = protocolColor(f);
  $("live").style.setProperty("--tone", tone);
  const broadcast = f.to === mac.all;
  const rows = [
        [f.proto === "ARP" ? "IPs ARP" : "IPv4", f.src + " → " + f.dst],
        [
          f.ports ? "Portas" : broadcast ? "Difusão" : "MAC de destino",
          f.ports || f.to,
        ],
      ];
  if (!f.lookup) {
    if (f.result?.received && arrived)
      rows.push(["RTT simulado", f.result.ms + " ms"]);
    else if (f.path[0] === "gw" && f.proto !== "ARP" && !gatewayEcho(f))
      rows.push(["TTL no gateway", "64 → " + f.ttl]);
    else if (f.proto === "ICMP")
      rows.push([
        "ICMP · tipo / código",
        (f.info === "Echo Reply" ? 0 : 8) + " / 0",
      ]);
    else if (f.proto !== "ARP") rows.push(["TTL", f.ttl]);
    else rows.push(["Entrega", broadcast ? "Broadcast" : "Unicast"]);
  }
  $("facts").innerHTML =
    factList(rows) +
    (f.lookup?.local
      ? '<button id="decode">Ver resposta local'
      : '<button id="decode">Inspecionar quadro ' + (pos + 1)) +
    " ↗</button>";
  on("decode", () => inspect(pos));
  const seen = lab.frames.slice(0, pos + 1);
  const ended = seen.slice(0, pos + Number(arrived));
  const results = ended.filter((x) => x.result);
  const counts = new Map();
  seen
    .filter((x) => !x.lookup?.local)
    .forEach((x) => counts.set(x.proto, (counts.get(x.proto) || 0) + 1));
  const [title, why, layer, transport] = concepts[f.proto];
  $("summary").innerHTML =
    "<strong>" +
    title +
    "</strong><p>" +
    why +
    "</p>" +
    factList([
      ["Camada OSI", layer],
      ["Protocolo", transport],
      ["Quadros até aqui", seen.filter((x) => !x.lookup?.local).length],
      ...(f.series
        ? [
            [
              "Respostas / tentativas",
              results.filter((x) => x.result.received).length +
                " / " +
                results.length,
            ],
          ]
        : []),
    ]) +
    '<div class="counts" aria-label="Filtrar no fluxo"></div>';
  for (const [proto, n] of counts) {
    const b = document.createElement("button");
    b.title = "Filtrar " + proto + " no fluxo";
    b.textContent = proto + " · " + n;
    b.style.color = protocolColor(seen.find((x) => x.proto === proto));
    b.onclick = () => {
      showTab(0);
      $("filter").value = $("filter").value === proto ? "" : proto;
      renderCapture();
    };
    $("summary").lastChild.append(b);
  }
  if (arrived && pos === lab.frames.length - 1 && seen.length > 1) {
    const route = document.createElement("div");
    route.className = "recap";
    const heading = document.createElement("small");
    heading.textContent = "REVER POR ETAPA";
    route.append(heading);
    seen.forEach((frame, i) => {
      if (i && phaseName(seen[i - 1]) === phaseName(frame)) return;
      const b = document.createElement("button");
      const marker = document.createElement("b");
      marker.textContent =
        String(i + 1).padStart(2, "0") + " · " + phaseName(frame);
      marker.style.color = protocolColor(frame);
      const echo =
        frame.proto === "ICMP" &&
        frame.seq &&
        results.find((x) => x.result.seq === frame.seq);
      const description = echo ? echo.result.line : explainFrame(frame);
      b.append(marker, document.createTextNode(description));
      b.onclick = () => jump(i);
      route.append(b);
    });
    $("summary").append(route);
  }
}
const sizes = new WeakMap();
function sizeOf(f) {
  if (!sizes.has(f)) sizes.set(f, decodePacket(f).size);
  return sizes.get(f);
}
function timeOf(i) {
  return lab.frames.slice(0, i).reduce((ms, x) => ms + x.path.length - 1, 0);
}
function followRow() {
  const box = $("packets"),
    row = box.querySelector(".selected");
  if (!row || box.hidden) return;
  const y = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
  if (y < 32 || y + row.offsetHeight > box.clientHeight)
    box.scrollTop += y - 32;
}
function renderCapture() {
  const frames = lab.frames.slice(0, highWater + 1),
    filter = $("filter");
  const options = ["", ...new Set(frames.map((f) => f.proto))];
  if (
    filter.length !== options.length ||
    options.some((p, i) => filter.options[i]?.value !== p)
  ) {
    const previous = filter.value;
    filter.replaceChildren(
      ...options.map((p) => new Option(p || "Todos os protocolos", p)),
    );
    filter.value = options.includes(previous) ? previous : "";
  }
  const rows = frames
    .map((f, i) => {
      if (f.lookup?.local || (filter.value && f.proto !== filter.value))
        return "";
      const size = sizeOf(f);
      const label =
        f.info + (f.type == null ? "" : " · #" + f.seq + " · TTL " + f.ttl);
      return (
        '<tr tabindex="0" data-i="' +
        i +
        '" style="--tone:' +
        protocolColor(f) +
        '" class="' +
        (i === pos ? "selected" : "") +
        '"><td>' +
        (i + 1) +
        "</td><td>" +
        timeOf(i) +
        " ms</td><td>" +
        f.src +
        "</td><td>" +
        f.dst +
        "</td><td><b>" +
        f.proto +
        '</b></td><td title="' +
        label +
        '">' +
        label +
        "</td><td>" +
        (size ? size + " B" : "—") +
        "</td></tr>"
      );
    })
    .filter(Boolean);
  const total = frames.filter((f) => !f.lookup?.local).length;
  $("captureCount").textContent = rows.length + " / " + total;
  $("packets").innerHTML =
    !total && frames.length
      ? "<p>Consulta local no servidor DNS. Nenhum quadro na rede.</p>"
      : frames.length
        ? '<table><thead><tr><th>Nº</th><th title="Tempo simulado acumulado, 1 ms por enlace">TEMPO ⓘ</th><th>ORIGEM</th><th>DESTINO</th><th>PROTOCOLO</th><th>DETALHE</th><th title="Tamanho didático sem FCS">TAM. ⓘ</th></tr></thead><tbody>' +
          rows.join("") +
          "</tbody></table>"
        : "<p>Sem quadros. Execute um teste que envie tráfego pela rede.</p>";
  $("packets")
    .querySelectorAll("tr[data-i]")
    .forEach((r) => {
      r.onclick = () => inspect(Number(r.dataset.i));
      r.onkeydown = (e) => {
        if (e.key === "Enter") r.click();
      };
    });
  followRow();
}
function inspect(i) {
  const f = lab.frames[i];
  const packet = decodePacket(f);
  modal(
    f.lookup?.local
      ? "Resolução local"
      : "Quadro " + (i + 1) + " · " + f.proto + " · " + f.info,
    '<div class="inspectNav"><button id="earlier">‹ Anterior</button><button id="jumpHere">Rever no mapa</button><button id="later">Próximo ›</button></div><p>' +
      f.path.map((k) => labels[k]).join(" → ") +
      " · " +
      timeOf(i) +
      " ms</p><p>" +
      explainFrame(f) +
      "</p>" +
      (f.lookup && !f.lookup.local
        ? "<small>Trecho observado na LAN do resolvedor. Os saltos da internet e a tradução de endereços não são detalhados.</small>"
        : "") +
      compareHop(i) +
      packet.html,
  );
  $("earlier").disabled = i === 0;
  $("later").disabled = i >= highWater;
  on("earlier", () => inspect(i - 1));
  on("later", () => inspect(i + 1));
  on("jumpHere", () => {
    dlg.close();
    setView(false);
    jump(i);
  });
  dlg.scrollTop = 0;
}

// O encaminhamento preserva o datagrama e troca os endereços de enlace.
function compareHop(i) {
  const f = lab.frames[i],
    before = lab.frames[i - 1];
  if (
    !before ||
    f.path[0] !== "gw" ||
    f.proto === "ARP" ||
    f.src !== before.src ||
    f.dst !== before.dst
  )
    return "";
  return (
    '<div class="compare"><b>No gateway · quadros ' +
    i +
    " e " +
    (i + 1) +
    "</b>" +
    factList([
      ["MAC de origem", before.from + " → " + f.from],
      ["MAC de destino", before.to + " → " + f.to],
      ["TTL", before.ttl + " → " + f.ttl],
      ["IPv4 preservado", f.src + " → " + f.dst],
    ]) +
    "</div>"
  );
}
function traceHop(f, t) {
  const card = $("hop");
  if (!card) return;
  const a = f.path[0],
    b = f.path.at(-1);
  const switching = f.path.length === 3 && t >= 0.31 && t < 0.68;
  const node = switching ? "sw" : t >= 0.78 ? b : a;
  const finish = t >= 1;
  const key = node + finish;
  if (card.dataset.key === key) return;
  card.dataset.key = key;
  const broadcast = f.to === mac.all;
  let action;
  if (switching)
    action = broadcast ? "Difunde nas demais portas" : "Consulta a tabela MAC";
  else if (finish && f.result && !f.result.received)
    action = "Sem retorno à estação";
  else if (node === "sw") action = "Difunde a solicitação";
  else if (node === "gw" && gatewayEcho(f))
    action = f.reply ? "Devolve o eco" : "Recebe o pedido de eco";
  else if (node === "gw" && f.proto !== "ARP")
    action =
      node === a ? "Novo quadro · TTL " + f.ttl : "Consulta a rota de saída";
  else if (node === a)
    action = {
      ARP: broadcast ? "Procura o próximo salto" : "Informa o próprio MAC",
      ICMP: f.reply ? "Devolve o eco" : "Envia o pedido de eco",
      DNS: f.info.startsWith("Consulta")
        ? "Envia pergunta ao DNS"
        : "Envia a resposta DNS",
      HTTP: f.info === "GET /" ? "Pede a página inicial" : "Envia o HTML",
      TCP: "Envia " + f.info,
      UDP: "Envia o datagrama",
    }[f.proto];
  else
    action = {
      ARP: broadcast
        ? "Confere o IP procurado"
        : finish
          ? "Atualiza o cache ARP"
          : "Recebe o MAC do vizinho",
      ICMP: f.reply ? "Confere a sequência" : "Recebe o pedido de eco",
      DNS: f.info.startsWith("Consulta")
        ? "Consulta o registro A"
        : f.info === "NXDOMAIN"
          ? "Nome inexistente"
          : "Lê o IPv4 da resposta",
      HTTP: f.info === "GET /" ? "Lê o cabeçalho Host" : "Processa o HTML",
      TCP: "Recebe " + f.info,
      UDP: "Entrega à aplicação",
    }[f.proto];
  card.children[0].textContent = labels[node].toUpperCase();
  card.children[1].textContent = action;
}
