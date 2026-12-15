// Reconstrução didática de quadros Ethernet II. null representa um octeto
// não definido pelo motor. O tamanho não inclui preâmbulo nem FCS.
function decodePacket(f) {
  const esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const blank = (n) => Array(n).fill(null);
  const word = (n) => (n == null ? blank(2) : [n >>> 8, n & 255]);
  const ip = (s) => s.split(".").map(Number);
  const macBytes = (s) => s.split(":").map((x) => parseInt(x, 16));
  const hex = (b) =>
    b == null ? "··" : b.toString(16).padStart(2, "0").toUpperCase();
  const { proto, info, from, to, src, dst, ttl } = f;
  const d = f.lookup;
  if (d?.local)
    return {
      size: null,
      html:
        "<p><b>" +
        esc(f.question) +
        "</b> · " +
        esc(f.info) +
        "</p><p>Operação dentro do servidor. Sem cabeçalhos de rede ou bytes transmitidos.</p>",
    };
  const arp = proto === "ARP",
    broadcast = to === "ff:ff:ff:ff:ff:ff";
  const layers = [];
  const add = (name, bytes, fields, note) =>
    layers.push({ name, bytes, fields, note });
  const ethernet = [
    ...macBytes(to),
    ...macBytes(from),
    ...word(arp ? 0x0806 : 0x0800),
  ];
  add(
    "Ethernet",
    ethernet,
    [
      ["MAC de destino", to],
      ["MAC de origem", from],
      ["EtherType", arp ? "0x0806 · ARP" : "0x0800 · IPv4"],
    ],
    broadcast
      ? "O switch distribui o broadcast pelas demais portas da mesma rede."
      : "O MAC de destino identifica quem recebe neste enlace. Ao rotear, o gateway monta outro quadro.",
  );

  if (arp) {
    const target = broadcast ? Array(6).fill(0) : macBytes(to);
    add(
      "ARP",
      [
        0,
        1,
        8,
        0,
        6,
        4,
        0,
        broadcast ? 1 : 2,
        ...macBytes(from),
        ...ip(src),
        ...target,
        ...ip(dst),
      ],
      [
        ["Operação", broadcast ? "1 · Solicitação" : "2 · Resposta"],
        ["IPv4 do emissor", src],
        ["MAC do emissor", from],
        ["IPv4 procurado ou destinatário", dst],
        ["MAC do alvo", broadcast ? "Ainda desconhecido" : to],
      ],
      broadcast
        ? "O pedido procura uma placa pelo IPv4. ARP viaja diretamente em Ethernet, sem cabeçalho IP."
        : "Com a resposta, a estação pode associar " +
            src +
            " ao MAC do emissor no cache ARP.",
    );
  } else {
    const number =
      proto === "ICMP" ? 1 : proto === "TCP" || proto === "HTTP" ? 6 : 17;
    const ipv4 = [
      69,
      null,
      null,
      null,
      ...blank(4),
      ttl,
      number,
      null,
      null,
      ...ip(src),
      ...ip(dst),
    ];
    const network = [
      ["Origem", src],
      ["Destino", dst],
      ["TTL", ttl],
      ["Protocolo", number + " · " + (number === 17 ? "UDP" : proto)],
    ];
    add(
      "IPv4",
      ipv4,
      network,
      ttl === 63
        ? "O gateway já encaminhou este pacote. O TTL caiu de 64 para 63 e os endereços IP foram preservados."
        : "O TTL limita quantos saltos o pacote pode percorrer. O switch não o reduz.",
    );
    if (proto === "ICMP") {
      const type = info === "Echo Reply" ? 0 : 8;
      add(
        "ICMP",
        [type, 0, ...blank(4), ...word(f.seq)],
        [
          ["Tipo", type + " · " + info],
          ["Código", 0],
          ["Sequência", f.seq ?? "Não simulada"],
        ],
        "O eco usa ICMP diretamente sobre IP, sem portas. A sequência associa a resposta ao pedido.",
      );
      add(
        "Dados",
        f.series ? blank(32) : null,
        [["Carga", f.series ? "32 B" : "Não modelada"]],
        f.series
          ? "A resposta devolve a carga do pedido. O valor bytes=32 do ping considera apenas os dados."
          : "O percurso é resumido. O simulador não representa as sondas individuais do tracert.",
      );
    } else {
      const [source, dest] = f.ports.split(" → ").map(Number);
      const ports = [
        ["Porta de origem", source],
        ["Porta de destino", dest],
      ];
      if (proto === "TCP" || proto === "HTTP") {
        const flags =
          proto === "HTTP" ? 24 : { SYN: 2, "SYN, ACK": 18, ACK: 16 }[info];
        add(
          "TCP",
          [...word(source), ...word(dest), ...blank(8), 80, flags, ...blank(6)],
          [
            ...ports,
            ["Flags", proto === "HTTP" ? "PSH, ACK" : info],
            ["Sequência relativa", proto === "HTTP" || info === "ACK" ? 1 : 0],
            ["Confirmação relativa", info === "SYN" ? "—" : (f.ack ?? 1)],
          ],
          {
            SYN: "O cliente inicia a conexão. Um SYN ocupa uma posição na sequência.",
            "SYN, ACK":
              "O servidor confirma o SYN do cliente e envia seu próprio SYN.",
            ACK: "O cliente confirma o SYN do servidor. Nenhum dado de aplicação foi enviado.",
          }[info] || "Este segmento TCP transporta a mensagem HTTP.",
        );
        if (proto === "HTTP")
          add(
            "HTTP",
            Array.from(f.payload, (c) => c.charCodeAt(0)),
            f.payload
              .split("\r\n")
              .filter(Boolean)
              .map((v, i) => [
                i === 0
                  ? "Mensagem"
                  : v.startsWith("<")
                    ? "Corpo"
                    : "Cabeçalho",
                v,
              ]),
            "HTTP/1.1 sem TLS nesta rede simulada. O corpo aparece depois de uma linha em branco.",
          );
      } else {
        const udp = [...word(source), ...word(dest), ...blank(4)];
        add(
          "UDP",
          udp,
          ports,
          "As portas identificam os serviços em cada ponta. O UDP não negocia uma conexão.",
        );
        if (proto === "DNS") {
          const query = d ? !d.reply : info.startsWith("Consulta"),
            missing = d ? d.kind === "nxdomain" : info === "NXDOMAIN";
          const name = f.question || (query ? info.split(" · ")[1] : null);
          const labels = name?.split(".");
          const fields = [
            ["Operação", query ? "Consulta" : "Resposta"],
            ["Nome", name || "Não registrado"],
            ["Tipo", "A · IPv4"],
            ["Classe", "IN · Internet"],
          ];
          if (!query) fields.push(["Resultado", info]);
          if (d) {
            fields.push(["RD · recursão pedida", d.rd ? "Sim" : "Não"]);
            if (d.reply)
              fields.push(
                ["RA · recursão disponível", d.ra ? "Sim" : "Não"],
                ["AA · autoritativa", d.aa ? "Sim" : "Não"],
                [
                  "RCODE",
                  missing
                    ? "3 · NXDOMAIN"
                    : d.kind === "servfail"
                      ? "2 · SERVFAIL"
                      : "0 · NOERROR",
                ],
              );
            if (d.kind === "referral")
              fields.push(["Autoridade (NS)", d.zone + " → " + d.value]);
            if (d.glue)
              fields.push([
                "Endereço adicional (glue)",
                d.value + " → " + d.glue,
              ]);
            if (d.ttl != null) fields.push(["TTL do registro", d.ttl + " s"]);
          }
          let bytes = null;
          if (
            name &&
            name.length <= 253 &&
            labels.every((l) => /^[a-z0-9_-]{1,63}$/i.test(l))
          ) {
            const qname = labels.flatMap((l) => [
              l.length,
              ...Array.from(l, (c) => c.charCodeAt(0)),
            ]);
            bytes = [
              null,
              null,
              null,
              null,
              0,
              1,
              0,
              query || missing ? 0 : 1,
              0,
              0,
              0,
              0,
              ...qname,
              0,
              0,
              1,
              0,
              1,
            ];
            if (d) {
              bytes[2] = (d.reply ? 128 : 0) + (d.aa ? 4 : 0) + (d.rd ? 1 : 0);
              bytes[3] = (d.ra ? 128 : 0) + (missing ? 3 : 0);
            }
            const ttlBytes =
              d?.ttl == null
                ? blank(4)
                : [...word(d.ttl >>> 16), ...word(d.ttl & 65535)];
            if (d?.kind === "referral") {
              // Uma autoridade NS e um registro A adicional sem compressão.
              bytes[7] = 0;
              bytes[9] = bytes[11] = 1;
              const encodeName = (text) => [
                ...text
                  .split(".")
                  .flatMap((label) => [
                    label.length,
                    ...Array.from(label, (c) => c.charCodeAt(0)),
                  ]),
                0,
              ];
              const ns = encodeName(d.value);
              bytes.push(
                ...encodeName(d.zone),
                0,
                2,
                0,
                1,
                ...ttlBytes,
                ...word(ns.length),
                ...ns,
                ...ns,
                0,
                1,
                0,
                1,
                ...ttlBytes,
                0,
                4,
                ...ip(d.glue),
              );
            } else if (d?.kind === "servfail") {
              bytes[3] |= 2;
              bytes[7] = 0;
            } else if (!query && !missing)
              bytes.push(
                192,
                12,
                0,
                1,
                0,
                1,
                ...ttlBytes,
                0,
                4,
                ...ip(d?.value || info.split(" · ")[1]),
              );
          }
          add(
            "DNS",
            bytes,
            fields,
            d
              ? d.why
              : query
                ? "O cliente pede o IPv4 do nome informado."
                : missing
                  ? "O servidor respondeu que o nome não existe. O tamanho considera uma resposta simples sem seção de autoridade."
                  : "O registro A contém o IPv4 do serviço. Neste modelo, um ponteiro remete ao nome da pergunta.",
          );
        } else if (proto === "DHCP") {
          const [kind, ...options] = info.split(" · ");
          const client = source === 68;
          const code = { Discover: 1, Offer: 2, Request: 3, ACK: 5, NAK: 6 }[
            kind
          ];
          const bytes = [
            client ? 1 : 2,
            1,
            6,
            0,
            ...blank(24),
            ...(client ? macBytes(from) : broadcast ? blank(6) : macBytes(to)),
            ...blank(202),
            99,
            130,
            83,
            99,
            53,
            1,
            code,
            ...blank(57),
          ];
          const fields = [
            ["Mensagem", kind],
            ["Opção 53", code],
            ["Envio", broadcast ? "Broadcast" : "Unicast"],
          ];
          options.forEach((value, i) =>
            fields.push([
              (kind === "ACK"
                ? ["IPv4 e prefixo", "Rota padrão", "Resolvedor", "Duração"]
                : kind === "Offer"
                  ? ["IPv4 oferecido", "Duração"]
                  : ["Parâmetro"])[i],
              value,
            ]),
          );
          add(
            "DHCP",
            bytes,
            fields,
            {
              Discover: "A estação procura servidores antes de ter um IPv4.",
              Offer:
                "O servidor propõe um endereço e uma duração. A estação ainda aguarda a confirmação.",
              Request:
                src === "0.0.0.0"
                  ? "A estação solicita o endereço oferecido."
                  : "A estação tenta manter a concessão atual.",
              ACK: "O servidor confirma a concessão. Ao receber o ACK, a estação pode usar os parâmetros.",
              NAK: "O servidor recusou o endereço. A estação precisa obter outra concessão.",
            }[kind] +
              " O exemplo reserva 300 B para DHCP, incluindo opções e preenchimento.",
          );
        } else {
          add(
            "Dados",
            null,
            [["Aplicação", info]],
            "O serviço de eco devolve o conteúdo. O motor não especifica a quantidade de bytes.",
          );
        }
        const payload = layers.at(-1).bytes;
        if (payload) {
          udp.splice(4, 2, ...word(8 + payload.length));
          ports.push(["Comprimento", 8 + payload.length + " B"]);
        }
      }
    }
    if (layers.every((l) => l.bytes)) {
      const length = layers.slice(1).reduce((n, l) => n + l.bytes.length, 0);
      ipv4.splice(2, 2, ...word(length));
      network.push(["Comprimento total", length + " B"]);
    }
  }

  let size = layers.every((l) => l.bytes)
    ? layers.reduce((n, l) => n + l.bytes.length, 0)
    : null;
  if (size !== null && size < 60) {
    add(
      "Ajuste",
      blank(60 - size),
      [["Preenchimento", 60 - size + " B"]],
      "O preenchimento completa o tamanho mínimo do quadro Ethernet. Não faz parte da mensagem.",
    );
    size = 60;
  }
  // A tabela de captura consulta apenas size. Monte a interface sob demanda.
  return {
    size,
    get html() {
      const amount = (l) => (l.bytes ? l.bytes.length + " B" : "—");
      const bar = layers
        .map(
          (l, i) =>
            '<button type="button" data-layer="' +
            i +
            '" style="flex-grow:' +
            (l.bytes?.length || 0) +
            '" title="' +
            l.name +
            " · " +
            amount(l) +
            '">' +
            l.name +
            "</button>",
        )
        .join("");
      const panels = layers
        .map((l, i) => {
          const fields = l.fields
            .map(
              ([key, value]) =>
                "<dt>" + esc(key) + "</dt><dd>" + esc(value) + "</dd>",
            )
            .join("");
          const dump = l.bytes
            ? "<code>" + l.bytes.map(hex).join(" ") + "</code>"
            : "";
          return (
            "<details" +
            (l.name === proto ? " open" : "") +
            "><summary>" +
            l.name +
            "<span>" +
            amount(l) +
            "</span></summary><div><dl>" +
            fields +
            "</dl>" +
            esc(l.note) +
            dump +
            "</div></details>"
          );
        })
        .join("");
      return (
        '<div class="decoder"><div class="decoder-bar">' +
        bar +
        '</div><div class="decoder-caption">' +
        (size === null ? "Tamanho parcial" : size + " B simulados") +
        " · Sem FCS ou opções IP/TCP. Os pontos indicam bytes não simulados.</div>" +
        panels +
        "</div>"
      );
    },
  };
}
if (typeof document !== "undefined")
  document.addEventListener("click", (event) => {
    const button = event.target.closest(".decoder-bar button");
    if (!button) return;
    const panel = button.closest(".decoder").querySelectorAll("details")[
      button.dataset.layer
    ];
    panel.open = true;
    panel.querySelector("summary").focus({ preventScroll: true });
    panel.scrollIntoView({ block: "nearest" });
  });
if (typeof module !== "undefined") module.exports = { decodePacket };
