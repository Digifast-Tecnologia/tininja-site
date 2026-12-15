import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import engine from "../assets/js/labs-engine.js";

const page = (path) => readFileSync(new URL("../" + path + "index.html", import.meta.url), "utf8");
const { Lab, DNS, GW, REM } = engine;
const lp = page("lp/fundamentos-de-rede/");

test("O ping local usa o switch, sem gateway, e reaproveita o cache ARP", () => {
  const network = new Lab();
  const cmd = "ping -n 2 " + DNS;
  assert.match(network.run(cmd), /2 respostas/);
  assert.deepEqual(network.frames.map(f => f.proto), ["ARP","ARP","ICMP","ICMP","ICMP","ICMP"]);
  assert.deepEqual(network.frames.at(-1).path, ["dns","sw","pc"]);
  network.run(cmd);
  assert.deepEqual(network.frames.map(f => f.proto), ["ICMP","ICMP","ICMP","ICMP"]);
});

test("Na falha de DNS, o gateway não resolve o nome e o servidor correto leva à filial", () => {
  const network = new Lab();
  const cmd = "ping -n 2 portal.ninja.test";
  network.set({dns:"192.168.50.99"});
  assert.match(network.run(cmd), /Sem resposta ARP/);
  network.set({dns:GW});
  assert.match(network.run(cmd), /Sem serviço DNS/);
  assert.equal(network.frames.length,0);
  network.set({dns:DNS});
  assert.ok(network.run(cmd).includes("Resposta de " + REM));
  assert.ok(network.frames.some(f => f.proto === "DNS"));
  assert.ok(network.frames.some(f => f.path.join() === "gw,srv"));
});

test("Home e LP oferecem prática aberta. A confirmação leva ao acesso dos alunos sem pixel", () => {
  for (const html of [page(""), lp, page("lp/labs/"), page("lp/trilhas/")]) {
    assert.match(html, /href="#simulador"/);
    assert.match(html, /\/assets\/js\/labs\.js/);
    assert.doesNotMatch(html, /labs-engine\.js/);
  }
  const obrigado = page("lp/fundamentos-de-rede/obrigado/");
  assert.match(obrigado, /https:\/\/labs\.tininja\.net\//);
  assert.doesNotMatch(obrigado, /fbq|fbevents/);
});

test("Todos os botões de matrícula apontam para a oferta pública", () => {
  const links = [...lp.matchAll(/href="(https:\/\/pay\.hotmart\.com\/[^"]+)"/g)];
  assert.ok(links.length >= 2);
  for (const [,href] of links) {
    const url = new URL(href.replaceAll("&amp;","&"));
    assert.equal(url.pathname, "/C108187267L");
    assert.equal(url.searchParams.get("off"), "zfw2ue6n");
    assert.equal(url.searchParams.get("checkoutMode"), "10");
  }
});

test("A demonstração carrega apenas a bancada pública sob demanda", () => {
  const read = path => readFileSync(new URL("../assets/" + path, import.meta.url), "utf8");
  const demo = read("labs.html");
  assert.match(read("js/labs.js"), /frame\.src = "\/assets\/labs\.html"/);
  assert.match(demo, /labs-engine\.js[\s\S]*labs-pratica\.js/);
  assert.match(demo, /Comunicação local/);
  assert.doesNotMatch(demo, /lessons\.js|session\.js|catalogo|https?:\/\//);
  for (const [, asset] of demo.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)) {
    assert.ok(read(asset).length > 0);
  }
  assert.match(page("lp/trilhas/"), /data-trilhas="#trilhas"/);
});

test("A primeira resposta local é o quadro 4 e, com o MAC em cache, o quadro 2", () => {
  const network = new Lab();
  for (const [count, first] of [[10, 4], [8, 2]]) {
    network.run("ping " + DNS);
    assert.equal(network.frames.length, count);
    const evidence = network.frames.filter(f => f.seq === 1 && f.reply);
    assert.deepEqual(evidence, [network.frames[first - 1]]);
    assert.deepEqual(evidence[0].path, ["dns", "sw", "pc"]);
    assert.equal(evidence[0].ttl, 64);
  }
  network.run("ping -n 1 " + REM);
  const reply = network.frames.at(-1);
  assert.equal(reply.src, REM);
  assert.deepEqual(reply.path, ["gw", "sw", "pc"]);
  assert.equal(reply.ttl, 63);
});
