const LAN = "192.168.50.",
  GW = LAN + "1",
  BRANCH = "192.168.60.",
  GW_REMOTE = BRANCH + "1",
  DNS = LAN + "10",
  REM = BRANCH + "10",
  PC = LAN + "130";
function valid(ip) {
  return (
    ip.split(".").length === 4 &&
    ip.split(".").every((x) => /^(0|[1-9]\d{0,2})$/.test(x) && +x < 256)
  );
}
function num(ip) {
  return ip.split(".").reduce((n, x) => n * 256 + Number(x), 0);
}
function addr(n) {
  return [24, 16, 8, 0].map((i) => (n >>> i) & 255).join(".");
}
function prefixFromMask(mask) {
  if (!valid(mask)) return null;
  const bits = num(mask).toString(2).padStart(32, "0");
  return bits.includes("01") ? null : bits.replace(/0+$/, "").length;
}
function subnet(ip, p) {
  const size = 2 ** (32 - p),
    base = Math.floor(num(ip) / size) * size;
  return {
    net: addr(base),
    mask: addr(2 ** 32 - size),
    broadcast: addr(base + size - 1),
    hosts: size > 2 ? size - 2 : size,
  };
}
const mac = {
  pc: "02:50:00:00:01:30",
  gw: "02:50:00:00:00:01",
  dns: "02:50:00:00:00:10",
  srv: "02:60:00:00:00:10",
  wan: "02:60:00:00:00:01",
  all: "ff:ff:ff:ff:ff:ff",
};
function scopeError(scope) {
  const { start, end, mask, gw, dns, minutes, excluded } = scope;
  if (
    ![start, end].every((x) => valid(x) && x.startsWith(LAN)) ||
    num(start) > num(end)
  )
    return "Use uma faixa crescente na rede 192.168.50.0/24 do escritório.";
  const p = prefixFromMask(mask);
  if (p === null || p < 1 || p > 30)
    return "Use uma máscara contínua de /1 a /30.";
  const net = subnet(DNS, p);
  if (
    [start, end].some(
      (x) =>
        subnet(x, p).net !== net.net ||
        [net.net, net.broadcast, LAN + "0", LAN + "255"].includes(x),
    )
  )
    return "A faixa deve pertencer à sub-rede do servidor .10 e não pode incluir rede ou broadcast.";
  if ((gw && !valid(gw)) || (dns && !valid(dns)))
    return "Confira os endereços do gateway e do DNS.";
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 525600)
    return "Informe uma duração de 1 a 525600 minutos inteiros.";
  if (
    excluded.some((x) => !valid(x) || num(x) < num(start) || num(x) > num(end))
  )
    return "Cada exclusão deve ser um IP dentro da faixa. Separe os endereços por vírgula.";
  return "";
}
function pool(scope) {
  const skip = new Set([GW, DNS, scope.gw, scope.dns, ...scope.excluded]);
  const available = [];
  for (let n = num(scope.start); n <= num(scope.end); n++) {
    const ip = addr(n);
    if (!skip.has(ip)) available.push(ip);
  }
  return available;
}
function duration(seconds) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
// Um salto roteado pode gerar dois quadros para o mesmo eco. Só a chegada
// do último quadro de retorno conta como resposta.
function echoSeries(frames, address, count, attempt) {
  const results = [];
  for (let seq = 1; seq <= count; seq++) {
    const start = frames.length;
    const error = attempt(seq);
    if (frames.length === start) return error;
    const group = frames.slice(start);
    const last = group.at(-1);
    for (const f of group) {
      f.seq = seq;
      if (f.info === "Echo Request" || f.info === "Echo Reply") {
        f.reply = f.info === "Echo Reply";
        f.type = f.reply ? 0 : 8;
      }
    }
    const sent = group.some((f) => f.type === 8);
    const received = !error && last.reply === true;
    // Latência didática em ms, independente da velocidade de reprodução.
    const ms = received
      ? group
          .filter((f) => f.type !== undefined)
          .reduce((sum, f) => sum + f.path.length - 1, 0)
      : null;
    last.result = {
      seq,
      received,
      ms,
      sent,
      line: received
        ? "Resposta de " +
          address +
          ": bytes=32 tempo=" +
          ms +
          "ms TTL=" +
          last.ttl
        : (sent ? "Tempo esgotado. " : "") + error,
    };
    results.push(last.result);
  }
  const times = results.filter((r) => r.received).map((r) => r.ms);
  const lost = count - times.length;
  const summary =
    count +
    (count === 1 ? " tentativa" : " tentativas") +
    " · " +
    times.length +
    (times.length === 1 ? " resposta" : " respostas") +
    " · " +
    lost +
    " sem resposta (" +
    Math.round((100 * lost) / count) +
    "%)" +
    (times.length
      ? "\nRTT médio simulado: " +
        (times.reduce((a, b) => a + b, 0) / times.length).toFixed(1) +
        " ms"
      : "");
  const series = { count, address, summary };
  for (const f of frames) f.series = series;
  return summary;
}
// A Internet deste laboratório é fechada. Os endereços de documentação
// representam servidores fictícios e não geram consultas no sistema do aluno.
const publicNames = {
  "www.example.com": "203.0.113.10",
  "www.example.org": "203.0.113.20",
  "ausente.example.com": null,
};
const wanLimit = "O laboratório simula apenas DNS na internet.";
const upstreamDNS = {
  root: "192.0.2.1",
  tld: "192.0.2.2",
  auth: "192.0.2.3",
  isp: "198.51.100.53",
};
function resolveName(lab, name, push) {
  const server = lab.dnsOrigin === "server";
  const tld = name.split(".").at(-1);
  const zone = "example." + tld;
  const question = "Consulta A · " + name;
  const localZone = name.endsWith(".ninja.test");
  const cached = !localZone && Object.hasOwn(lab.dnsCache, name);
  const address = localZone
    ? name === "portal.ninja.test"
      ? REM
      : DNS
    : cached
      ? lab.dnsCache[name]
      : publicNames[name];
  const kind = address ? "answer" : "nxdomain";
  const result = address ? "A · " + address : "NXDOMAIN";
  const answer = { value: address, ttl: address ? 300 : null };
  function message(path, info, src, dst, ports, lookup, from, to) {
    // Na LAN do DNS, a resposta vinda da WAN já cruzou o gateway.
    // O TTL do registro DNS continua independente do TTL do pacote IPv4.
    push(path, "DNS", info, src, dst, ports, from, to, from === "gw" ? 63 : 64);
    const frame = lab.frames.at(-1);
    frame.question = name;
    frame.lookup = {
      zone,
      rd: false,
      aa: false,
      ra: false,
      ttl: null,
      reply: lookup.kind !== "query",
      ...lookup,
    };
  }
  if (!server) {
    message(["pc", "sw", "dns"], question, lab.ip, DNS, "53000 → 53", {
      stage: "client",
      kind: "query",
      rd: true,
      title: "Pergunta da estação",
      why: "A estação pede uma resposta completa ao DNS local. Ele consulta primeiro as próprias zonas e o cache.",
    });
  }
  function finish(error = false) {
    // O próprio servidor não envia um pacote ao escritório quando
    // descobre a resposta. Um acesso local sem tráfego ganha um evento.
    if (!server || cached || error || localZone) {
      message(
        server ? ["dns"] : ["dns", "sw", "pc"],
        error ? "SERVFAIL" : result,
        DNS,
        server ? DNS : lab.ip,
        server ? "" : "53 → 53000",
        {
          stage: cached ? "cache" : "answer",
          kind: error ? "servfail" : kind,
          local: server,
          rd: true,
          ra: true,
          aa: localZone,
          zone: localZone ? "ninja.test" : zone,
          title: error
            ? "Falha de resolução"
            : cached
              ? "Resposta em cache"
              : localZone
                ? "Zona local"
                : "Retorno à estação",
          why: error
            ? "O DNS local não obteve uma resposta e não pode concluir a consulta. SERVFAIL não significa que o nome seja inexistente."
            : cached
              ? "A resposta A continua válida no cache do DNS local. Não é preciso sair pela WAN."
              : localZone
                ? "O DNS local hospeda a zona ninja.test e responde com os próprios registros."
                : address
                  ? "O DNS local devolve o endereço obtido. A estação pode usá-lo para iniciar outra comunicação."
                  : "O servidor devolve NXDOMAIN. A consulta terminou sem um endereço porque esse nome não existe.",
          ...(error ? {} : answer),
        },
      );
    }
    if (error)
      return (lab.reason =
        "SERVFAIL · Não foi possível concluir a resolução de " + name + ".");
    if (!address)
      return (lab.reason = "NXDOMAIN · Nome inexistente: " + name + ".");
    return (
      "Servidor " +
      DNS +
      "\n" +
      name +
      " → " +
      address +
      (cached ? " (cache)" : "")
    );
  }
  if (cached || localZone) return finish();

  // Cada mensagem WAN resume o percurso. Os MACs são os observados
  // no enlace LAN do resolvedor. O modelo não representa NAT.
  let port = 54000;
  function exchange(stage, title, why, response, reply) {
    const remote = upstreamDNS[stage];
    const path = ["dns", "sw", "gw", stage];
    const blocked = lab.fault === "bloqueio";
    const timeout = blocked || (stage === "isp" && lab.ispOffline);
    const rd = stage === "isp";
    message(
      blocked ? path.slice(0, -1) : path,
      question,
      DNS,
      remote,
      port + " → 53",
      {
        stage,
        kind: "query",
        rd,
        title,
        timeout,
        why: blocked
          ? "O gateway interrompe a mensagem antes da saída para a WAN."
          : why,
      },
      "dns",
      "gw",
    );
    if (timeout) return false;
    message(
      [...path].reverse(),
      response,
      remote,
      DNS,
      "53 → " + port,
      {
        stage,
        rd,
        ra: rd,
        aa: stage === "auth",
        ...reply,
      },
      "gw",
      "dns",
    );
    port++;
    return true;
  }
  const finalReply = {
    kind,
    ...answer,
    title: address ? "Registro A" : "Nome inexistente",
    why: address
      ? "O DNS local recebe o IPv4 " +
        address +
        " e pode guardá-lo pelo TTL do registro."
      : "NXDOMAIN é uma resposta válida. Não há outro caminho a tentar para esse nome.",
  };
  if (lab.dnsMode === "isp") {
    const received = exchange(
      "isp",
      "DNS do provedor",
      lab.ispOffline
        ? lab.dnsFallback
          ? "O provedor não responde. Após a espera simulada, o DNS local tentará a hierarquia pública."
          : "O provedor não responde e o uso alternativo dos servidores raiz está desativado."
        : "O DNS local encaminha uma consulta recursiva pela WAN. O provedor cuida das demais consultas.",
      result,
      finalReply,
    );
    if (received) return finish();
    if (!lab.dnsFallback || lab.fault === "bloqueio") return finish(true);
  }
  if (
    !exchange(
      "root",
      "Servidor raiz",
      "As dicas de raiz (root hints) fornecem endereços iniciais. O DNS local consulta um servidor raiz sem pedir recursão.",
      "NS · ." + tld,
      {
        kind: "referral",
        title: "Delegação para ." + tld,
        zone: tld,
        value: "ns." + tld,
        glue: upstreamDNS.tld,
        ttl: 3600,
        why:
          "A raiz indica quem atende ." +
          tld +
          ". O resolvedor local fará a próxima pergunta.",
      },
    )
  )
    return finish(true);
  exchange(
    "tld",
    "Domínio ." + tld,
    "O DNS local repete a pergunta ao servidor de ." +
      tld +
      " para encontrar a zona de destino.",
    "NS · " + zone,
    {
      kind: "referral",
      title: "Delegação da zona",
      zone,
      value: "ns." + zone,
      glue: upstreamDNS.auth,
      ttl: 3600,
      why:
        "A delegação identifica o servidor autoritativo de " +
        zone +
        ". Falta consultar esse servidor.",
    },
  );
  exchange(
    "auth",
    "Servidor autoritativo",
    "O DNS local consulta diretamente a autoridade de " +
      zone +
      " pelo registro A de " +
      name +
      ".",
    result,
    finalReply,
  );
  return finish();
}
class Lab {
  constructor() {
    this.dnsOrigin = "pc";
    this.dnsMode = "root";
    this.ispOffline = false;
    this.dnsFallback = true;
    this.dnsCache = {};
    this.scope = {
      start: PC,
      end: LAN + "200",
      mask: "255.255.255.0",
      gw: GW,
      dns: DNS,
      minutes: 480,
      enabled: true,
      excluded: [],
    };
    this.set({ ip: PC, p: 24, gw: GW, dns: DNS, fault: "" });
  }
  commitDNS(frame) {
    // A reprodução confirma a chegada, inclusive ao avançar direto ao fim.
    const lookup = frame?.lookup;
    if (
      lookup?.kind === "answer" &&
      ["auth", "isp", "answer"].includes(lookup.stage) &&
      Object.hasOwn(publicNames, frame.question) &&
      this.frames.includes(frame)
    ) {
      this.dnsCache[frame.question] = lookup.value;
    }
  }
  set(changes) {
    if ("ip" in changes) {
      this.lease = null;
      this.automatic = false;
    }
    Object.assign(this, changes);
    this.cache = {};
    this.frames = [];
    this.reason = "";
    this.table = {};
  }
  useDHCP() {
    this.set({ ip: "0.0.0.0", p: 0, gw: "", dns: "", automatic: true });
  }
  advanceLease() {
    if (!this.lease) return "Sem concessão ativa.";
    const l = this.lease;
    if (l.elapsed < l.t1) {
      l.elapsed = l.t1;
      return this.run("ipconfig /renew");
    }
    if (l.elapsed < l.t2) {
      l.elapsed = l.t2;
      return this.run("ipconfig /renew");
    }
    this.run("ipconfig /release");
    return (this.reason = "Concessão vencida. A estação deixou de usar o IP.");
  }
  run(command) {
    this.frames = [];
    this.reason = "";
    const [cmd, ...args] = command.trim().toLowerCase().split(/\s+/);
    let count = 4;
    if (cmd === "ping" && args.length > 1) {
      const index = args.indexOf("-n");
      if (
        args.length !== 3 ||
        (index !== 0 && index !== 1) ||
        !/^([1-9]|10)$/.test(args[index + 1])
      )
        return (this.reason = "Use ping -n 1 a 10 seguido do destino.");
      count = Number(args.splice(index, 2)[1]);
    }
    const [arg, extra] = args,
      { ip, p, gw, dns, fault } = this;
    const s = subnet(ip, p),
      local = (x) => subnet(x, p).net === s.net;
    const push = (
      path,
      proto,
      info,
      src,
      dst,
      ports = "",
      from = path[0],
      to = path.at(-1),
      ttl = 64,
    ) => {
      if (path.includes("sw")) this.table[mac[from]] = from;
      this.frames.push({
        ...(proto === "DNS" ? { question: arg } : {}),
        cache: { ...this.cache },
        table: { ...this.table },
        path,
        proto,
        info,
        src,
        dst,
        ports,
        from: mac[from],
        to: mac[to],
        ttl,
      });
    };
    const fail = (msg) => {
      this.reason = msg;
      return msg;
    };
    if (
      cmd === "ipconfig" &&
      (extra || (arg && !["/all", "/release", "/renew"].includes(arg)))
    )
      return fail(
        "Opção não simulada. Use ipconfig sozinho ou com /all, /release ou /renew.",
      );
    if (
      cmd === "ipconfig" &&
      ["/release", "/renew"].includes(arg) &&
      !this.automatic
    )
      return fail(
        "IP fixo. Selecione Obter IP automaticamente (DHCP) em Estação.",
      );
    if (cmd === "ipconfig" && arg === "/release") {
      this.useDHCP();
      return "Concessão liberada.";
    }
    if (cmd === "ipconfig" && arg === "/renew") {
      if (fault === "cabo") return fail("Mídia desconectada.");
      const b = "255.255.255.255",
        zero = "0.0.0.0",
        options = this.scope;
      const error = scopeError(options);
      if (error) return fail(error);
      const available = pool(options);
      const online = options.enabled && fault !== "dhcp";
      const client = (info, src = zero, dst = b) =>
        push(
          ["pc", "sw", "dns"],
          "DHCP",
          info,
          src,
          dst,
          "68 → 67",
          "pc",
          dst === b ? "all" : "dns",
        );
      const server = (info, dst = b) =>
        push(
          ["dns", "sw", "pc"],
          "DHCP",
          info,
          DNS,
          dst,
          "67 → 68",
          "dns",
          dst === b ? "all" : "pc",
        );
      let renew = !!this.lease;
      if (renew) {
        const rebind = this.lease.elapsed >= this.lease.t2;
        client(
          rebind ? "Request · T2 broadcast" : "Request · renovação unicast",
          ip,
          rebind ? b : DNS,
        );
        if (!online)
          return fail("Sem ACK. O IP continua válido até o vencimento.");
        if (!available.includes(ip)) {
          server("NAK · endereço fora do escopo ativo");
          Object.assign(this, {
            ip: zero,
            p: 0,
            gw: "",
            dns: "",
            lease: null,
            cache: {},
          });
          renew = false;
        }
      }
      const offered = renew ? ip : available[0];
      if (!renew) {
        client("Discover");
        if (!online) return fail("Sem oferta DHCP. Verifique o serviço.");
        if (!offered)
          return fail("Escopo esgotado. Revise a faixa e as exclusões.");
        server("Offer · " + offered + " · " + options.minutes + " min");
        client("Request · " + offered);
      }
      const total = options.minutes * 60,
        prefix = prefixFromMask(options.mask);
      server(
        "ACK · " +
          offered +
          "/" +
          prefix +
          " · gateway " +
          (options.gw || "—") +
          " · DNS " +
          (options.dns || "—") +
          " · " +
          options.minutes +
          " min",
        renew ? ip : b,
      );
      Object.assign(this, {
        ip: offered,
        p: prefix,
        gw: options.gw,
        dns: options.dns,
        cache: {},
        lease: {
          elapsed: 0,
          total,
          t1: total / 2,
          t2: Math.floor((total * 7) / 8),
        },
      });
      return (
        (renew ? "Concessão renovada" : "Nova concessão") +
        " · " +
        offered +
        "/" +
        prefix +
        " · " +
        options.minutes +
        " min"
      );
    }
    if (cmd === "ipconfig")
      return (
        "IPv4 " +
        ip +
        "   Máscara " +
        s.mask +
        "\nGateway " +
        (gw || "—") +
        "   DNS " +
        (dns || "—") +
        (arg === "/all"
          ? "\nEndereço físico · " +
            mac.pc.replaceAll(":", "-").toUpperCase() +
            "\nDHCP habilitado · " +
            (this.automatic ? "Sim" : "Não (IP fixo)")
          : "") +
        (this.lease && arg === "/all"
          ? "\nServidor DHCP " +
            DNS +
            "   Concessão " +
            this.lease.total / 60 +
            " min   Restam " +
            duration(this.lease.total - this.lease.elapsed)
          : "")
      );
    if (cmd === "arp" && arg === "-a")
      return (
        Object.entries(this.cache)
          .map(([k, v]) => k + "   " + mac[v])
          .join("\n") || "Cache ARP vazio."
      );
    if (cmd === "arp" && arg === "-d") {
      this.cache = {};
      return "Cache ARP limpo.";
    }
    if (cmd === "route" && arg === "print")
      return ip === "0.0.0.0"
        ? "Sem rota."
        : s.net +
            "/" +
            p +
            "   local\n" +
            (gw ? "0.0.0.0/0   via " + gw : "Sem rota padrão.");
    if (
      !["ping", "tracert", "nslookup", "tcp", "udp", "http"].includes(cmd) ||
      !arg
    )
      return fail("Use help para consultar os comandos.");
    const name = arg.replace(/\.$/, "");
    const external = Object.hasOwn(publicNames, name);
    if (
      cmd === "nslookup" &&
      this.dnsOrigin === "server" &&
      (!extra || extra === DNS) &&
      (external || ["portal.ninja.test", "dns.ninja.test"].includes(name))
    ) {
      return resolveName(this, name, push);
    }
    if (fault === "cabo") return fail("Mídia desconectada.");
    if (ip === "0.0.0.0") return fail("Sem endereço. Use ipconfig /renew.");
    if ([GW, DNS].includes(ip))
      return fail("Conflito de endereço na rede local.");
    if (!ip.startsWith(LAN) || [s.net, s.broadcast].includes(ip))
      return fail("Endereço incompatível com o segmento do escritório.");
    const reach = (target) => {
      const near = local(target),
        hop = near ? target : gw;
      if (!hop || !local(hop)) return fail("Sem próximo salto acessível.");
      const node = hop === GW ? "gw" : hop === DNS ? "dns" : null;
      if (!this.cache[hop]) {
        push(
          ["pc", "sw", ...(node ? [node] : [])],
          "ARP",
          "Quem tem " + hop + "?",
          ip,
          hop,
          "",
          "pc",
          "all",
        );
        if (!node) return fail("Sem resposta ARP para " + hop + ".");
        push([node, "sw", "pc"], "ARP", hop + " respondeu", hop, ip);
        this.cache[hop] = node;
        this.frames.at(-1).cache[hop] = node;
      }
      if (!near && node !== "gw")
        return fail("O próximo salto não encaminha pacotes.");
      return { node, near };
    };
    const send = (target, proto, message, answer, ports = "", back = "") => {
      const route = reach(target);
      if (typeof route === "string") return route;
      const { node, near } = route;
      push(["pc", "sw", node], proto, message, ip, target, ports);
      // O roteador responde por qualquer uma das próprias interfaces.
      // Apenas pacotes que saem pela outra interface perdem um ponto de TTL.
      const forwarded = !near && target !== GW_REMOTE;
      if (forwarded) {
        if (fault === "bloqueio")
          return fail("Pacote interrompido no gateway.");
        if (target !== REM) {
          if (target.startsWith(BRANCH))
            return fail("Sem resposta de " + target + " na rede da filial.");
          return fail("Destino fora das redes simuladas. " + wanLimit);
        }
        push(
          ["gw", "srv"],
          proto,
          message,
          ip,
          target,
          ports,
          "wan",
          "srv",
          63,
        );
        push(["srv", "gw"], proto, answer, target, ip, back, "srv", "wan");
      }
      if (proto === "ICMP" && fault === "perda" && currentEcho === 2)
        return fail("A segunda resposta foi perdida no caminho de volta.");
      push(
        [node, "sw", "pc"],
        proto,
        answer,
        target,
        ip,
        back,
        node,
        "pc",
        forwarded ? 63 : 64,
      );
      return "";
    };
    let dest = arg,
      currentEcho = 0;
    if (cmd === "nslookup" || !valid(arg)) {
      const resolver = cmd === "nslookup" && extra ? extra : dns;
      if (!valid(resolver)) return fail("DNS inválido.");
      if (resolver !== DNS) {
        if ([GW, GW_REMOTE, REM].includes(resolver))
          return fail("Sem serviço DNS nesse endereço.");
        return (
          send(resolver, "DNS", "Consulta A", "", "53000 → 53") ||
          fail("Servidor DNS indisponível.")
        );
      }
      if (external) {
        const route = reach(DNS);
        if (typeof route === "string") return route;
        if (!route.near)
          return fail("O DNS do escritório deve estar na rede local.");
        const result = resolveName(this, name, push);
        if (cmd === "nslookup" || this.reason) return result;
        return fail(result + "\n" + wanLimit);
      }
      const found =
        name === "portal.ninja.test"
          ? REM
          : name === "dns.ninja.test"
            ? DNS
            : null;
      const err = send(
        DNS,
        "DNS",
        "Consulta A · " + arg,
        found ? "A · " + found : "NXDOMAIN",
        "53000 → 53",
        "53 → 53000",
      );
      if (err) return err;
      if (!found) return fail("Nome inexistente no cenário simulado.");
      dest = found;
      if (cmd === "nslookup")
        return "Servidor " + resolver + "\n" + arg + " → " + dest;
    }
    if (dest === ip) return "Destino local · nenhum quadro enviado.";
    if (Object.values(publicNames).includes(dest)) return fail(wanLimit);
    if (cmd === "tcp" || cmd === "udp" || cmd === "http") {
      const web = cmd === "http";
      if (web && name !== "portal.ninja.test")
        return fail("Use http portal.ninja.test");
      const outgoing = web ? "51000 → 80" : "51000 → 443";
      const incoming = web ? "80 → 51000" : "443 → 51000";
      if (dest !== REM) return fail("Use o serviço de demonstração em " + REM);
      if (cmd === "udp")
        return (
          send(
            dest,
            "UDP",
            "Datagrama",
            "Eco da aplicação",
            "51000 → 7",
            "7 → 51000",
          ) || "Eco recebido. UDP não estabelece conexão."
        );
      const err = send(dest, "TCP", "SYN", "SYN, ACK", outgoing, incoming);
      if (err) return err;
      push(["pc", "sw", "gw"], "TCP", "ACK", ip, dest, outgoing);
      push(["gw", "srv"], "TCP", "ACK", ip, dest, outgoing, "wan", "srv", 63);
      if (web) {
        // Uma transação HTTP/1.1 didática, até a entrega do corpo.
        const first = this.frames.length;
        const problem = send(
          dest,
          "HTTP",
          "GET /",
          "200 OK",
          outgoing,
          incoming,
        );
        const get = "GET / HTTP/1.1\r\nHost: portal.ninja.test\r\n\r\n";
        const body = "<h1>TI Ninja Labs</h1>";
        const response =
          "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: " +
          body.length +
          "\r\n\r\n" +
          body;
        for (const frame of this.frames.slice(first)) {
          frame.payload = frame.info === "GET /" ? get : response;
          frame.ack = frame.info === "GET /" ? 1 : 1 + get.length;
        }
        return (
          problem ||
          "HTTP 200 OK · Portal entregue · " + body.length + " bytes de HTML."
        );
      }
      return "Conexão TCP estabelecida.";
    }
    if (cmd === "ping") {
      const summary = echoSeries(this.frames, dest, count, (seq) => {
        currentEcho = seq;
        return send(dest, "ICMP", "Echo Request", "Echo Reply");
      });
      const lines = this.frames
        .filter((f) => f.result)
        .map((f) => f.result.line);
      return [...lines, summary].join("\n");
    }
    const err = send(dest, "ICMP", "Echo Request", "Echo Reply");
    if (err) return err;
    return cmd === "tracert"
      ? (dest === REM ? "1   " + GW + "\n2   " : "1   ") + dest
      : "Resposta de " + dest + " · TTL=" + this.frames.at(-1).ttl;
  }
}
if (typeof module !== "undefined")
  module.exports = {
    scopeError,
    pool,
    Lab,
    subnet,
    valid,
    prefixFromMask,
    PC,
    REM,
    GW,
    GW_REMOTE,
    DNS,
  };

// A bancada usa caminhos de camada 2 e, entre segmentos, um roteador de duas portas.
class Bench {
  constructor(l) {
    this.nodes = [
      {
        id: "pc",
        type: "pc",
        name: "Estação",
        ip: l.ip,
        automatic: l.automatic,
        p: l.p || 24,
        gw: l.gw,
        dns: l.dns,
        x: 108,
        y: 268,
      },
      { id: "sw", type: "sw", name: "Switch", ip: "", x: 315, y: 176 },
      {
        id: "dns",
        type: "dns",
        name: "DNS / DHCP",
        ip: DNS,
        p: 24,
        gw: GW,
        x: 508,
        y: 85,
      },
      {
        id: "gw",
        type: "gw",
        name: "Gateway",
        ip: GW,
        p: 24,
        other: GW_REMOTE,
        p2: 24,
        x: 534,
        y: 280,
      },
      {
        id: "srv",
        type: "srv",
        name: "Filial",
        ip: REM,
        p: 24,
        gw: GW_REMOTE,
        x: 750,
        y: 172,
      },
    ];
    this.links = [
      ["pc", "sw"],
      ["sw", "dns"],
      ["sw", "gw"],
      ["gw", "srv"],
    ];
    this.interfaces = { gw: ["sw", "srv"] };
    this.serial = 0;
    this.source = "pc";
    this.scope = structuredClone(l.scope);
  }
  get(id) {
    return this.nodes.find((n) => n.id === id);
  }
  neighbors(id) {
    return this.links
      .filter((e) => e.includes(id))
      .map((e) => e.find((v) => v !== id));
  }
  path(a, b) {
    const queue = [[a]],
      seen = new Set([a]);
    while (queue.length) {
      const route = queue.shift(),
        id = route.at(-1);
      if (id === b) return route;
      if (id !== a && this.get(id).type !== "sw") continue;
      for (const k of this.neighbors(id))
        if (!seen.has(k)) {
          seen.add(k);
          queue.push([...route, k]);
        }
    }
    return null;
  }
  toggle(a, b) {
    if (a === b) return "Selecione outro equipamento.";
    const edge = this.links.find((e) => e.includes(a) && e.includes(b));
    if (edge) {
      for (const id of [a, b]) {
        const ports = this.interfaces[id];
        if (ports) ports[ports.indexOf(id === a ? b : a)] = null;
      }
      this.links.splice(this.links.indexOf(edge), 1);
      return "";
    }
    for (const id of [a, b]) {
      const type = this.get(id).type;
      if (this.neighbors(id).length >= ({ gw: 2, sw: 8 }[type] || 1))
        return this.get(id).name + " sem porta livre. Desconecte o cabo atual.";
    }
    if (
      this.get(a).type === "sw" &&
      this.get(b).type === "sw" &&
      this.path(a, b)
    )
      return "Já existe um caminho entre os switches.";
    for (const id of [a, b])
      if (this.get(id).type === "gw") {
        const ports = (this.interfaces[id] ??= [null, null]);
        ports[ports.indexOf(null)] = id === a ? b : a;
      }
    this.links.push([a, b]);
    for (const host of this.nodes)
      if (host.automatic && host.ip === "0.0.0.0") this.assign(host.id);
    return "";
  }
  assign(id) {
    const host = this.get(id),
      server = this.nodes.find((n) => n.type === "dns" && this.path(id, n.id));
    if (!server || !this.scope.enabled)
      return "Nenhuma oferta. Verifique o cabo e o serviço DHCP.";
    const ip = pool(this.scope).find(
      (x) =>
        !this.nodes.some(
          (n) =>
            n.id !== id && [n.ip, n.other].includes(x) && this.path(id, n.id),
        ),
    );
    if (!ip) return "Escopo esgotado.";
    Object.assign(host, {
      automatic: true,
      ip,
      p: prefixFromMask(this.scope.mask),
      gw: this.scope.gw,
      dns: this.scope.dns,
    });
    return "";
  }
  route(a, b) {
    const src = this.get(a),
      dest = this.get(b);
    const local = (n, ip) => subnet(n.ip, n.p).net === subnet(ip, n.p).net;
    if (
      !src ||
      !dest ||
      !src.ip ||
      !dest.ip ||
      [src.ip, dest.ip].includes("0.0.0.0")
    )
      return null;
    if (local(src, dest.ip)) return this.path(a, b);
    if (!src.gw || !local(src, src.gw)) return null;
    for (const r of this.nodes.filter((n) => n.type === "gw")) {
      const enter = this.path(a, r.id),
        exit = this.path(r.id, b);
      if (!enter || !exit) continue;
      const ports = this.interfaces[r.id] || [],
        i = ports.indexOf(enter.at(-2)),
        j = ports.indexOf(exit[1]);
      if (i === j || i < 0 || j < 0) continue;
      const itf = [r, { ip: r.other, p: r.p2 }];
      if (
        itf[i].ip === src.gw &&
        local(itf[i], src.ip) &&
        local(itf[j], dest.ip)
      )
        return enter.concat(exit.slice(1));
    }
    return null;
  }
  ping(a, address) {
    const first = this.pingOnce(a, address);
    if (!first.frames.length) return first;
    const frames = [];
    const summary = echoSeries(frames, address, 4, (seq) => {
      const result = seq === 1 ? first : this.pingOnce(a, address);
      for (const f of result.frames) {
        if (
          seq > 1 &&
          first.frames.some((x) => x.info === "Echo Request") &&
          f.info.startsWith("ARP")
        )
          continue;
        f.ttl = 64 - f.path.filter((id) => this.get(id).type === "gw").length;
        frames.push(f);
      }
      return result.ok ? "" : result.msg;
    });
    return { ...first, frames, summary };
  }
  pingOnce(a, address) {
    const frames = [];
    const fail = (msg) => ({ frames, msg, ok: false });
    const src = this.get(a);
    if (!src || !src.ip || src.ip === "0.0.0.0")
      return fail("Configure a origem.");
    if (!valid(address)) return fail("Informe um IPv4 válido.");
    if (!this.neighbors(a).length) return fail("Cabo da origem desconectado.");
    for (const node of this.nodes) {
      if (node.id !== a && node.ip === src.ip && this.path(a, node.id))
        return fail("IP duplicado na origem.");
    }
    if (src.ip === address)
      return fail("Escolha outro destino para testar a rede.");
    const targets = this.nodes.filter(
      (n) => n.ip === address || n.other === address,
    );
    if (targets.length > 1)
      return fail("IP duplicado no destino. Confira os equipamentos.");
    const dest = targets[0];
    const near = subnet(address, src.p).net === subnet(src.ip, src.p).net;
    const hop = near ? address : src.gw;
    if (!hop)
      return fail("Nenhum gateway configurado para alcançar outra rede.");
    const responder = this.nodes.find(
      (n) => [n.ip, n.other].includes(hop) && this.path(a, n.id),
    );
    const arp = responder
      ? this.path(a, responder.id)
      : [a, ...this.neighbors(a)];
    frames.push({ path: arp, info: "ARP · Quem tem " + hop + "?" });
    if (!responder)
      return fail(
        "Sem resposta ARP. Verifique cabos, máscara e próximo salto.",
      );
    frames.push({
      path: [...arp].reverse(),
      info: "ARP · " + responder.name + " respondeu.",
    });
    const route = dest && this.route(a, dest.id);
    if (!route) return fail("Sem rota de ida para " + address + ".");
    frames.push({ path: route, info: "Echo Request" });
    const back = this.route(dest.id, a);
    if (!back)
      return fail(
        "A solicitação chegou, mas falta o caminho de volta. Confira a máscara e o gateway do destino.",
      );
    frames.push({ path: back, info: "Echo Reply" });
    return {
      ok: true,
      frames,
      msg:
        "Resposta de " +
        address +
        " · TTL=" +
        (64 - back.filter((id) => this.get(id).type === "gw").length),
    };
  }
}
if (typeof module !== "undefined") module.exports.Bench = Bench;
