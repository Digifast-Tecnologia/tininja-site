import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";

const page = slug => readFileSync(new URL("../lp/" + slug + "/index.html", import.meta.url), "utf8");
const sales = page("trilhas");
const students = page("comece-por-aqui");

test("a comparação leva cada aluno ao checkout da trilha escolhida", () => {
  const expected = {
    fundamentos: ["C108187267L?off=zfw2ue6n&amp;checkoutMode=10", "197", "20,37", "244,44"],
    opnsense: ["G108952452A", "297", "24,75", "297"],
    pfsense: ["M108964617S", "297", "24,75", "297"]
  };
  assert.equal(sales.match(/href="https:\/\/pay\.hotmart\.com/g)?.length, 3);
  for (const [slug, [offer, price, monthly, total]] of Object.entries(expected)) {
    const card = sales.split('<article id="' + slug + '"')[1].split("</article>")[0];
    assert.ok(card.includes("https://pay.hotmart.com/" + offer + '"'));
    assert.ok(card.includes("R$ " + price + "</strong>"));
    assert.ok(card.includes("12x de R$ " + monthly));
    assert.ok(card.includes("de R$ " + total + "</span>"));
  }
  assert.ok(sales.includes("/assets/js/vendas.js"));
  assert.ok(sales.includes("/assets/js/consentimento.js"));
});

test("todos os cenários da comparação têm um destino na página", () => {
  const ids = new Set(Array.from(sales.matchAll(/\bid="([^"]+)"/g), m => m[1]));
  for (const [, hash] of sales.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(hash), hash);
});

test("boas-vindas e grupos ficam no mesmo produto, sem expor convites", () => {
  const courses = {fundamentos:8805958, opnsense:9252920, pfsense:9261235, noc:9035318, proxmox:8978177};
  assert.ok(!students.includes("chat.whatsapp.com"));
  for (const [course, id] of Object.entries(courses)) {
    const panel = students.split('id="' + course + '"')[1].split("</details>")[0];
    const links = Array.from(panel.matchAll(/\/products\/(\d+)\/content\/([\w]+)/g));
    assert.deepEqual(links.map(m => Number(m[1])), [id, id]);
    assert.notEqual(links[0][2], links[1][2]);
    assert.equal(panel.includes("https://labs.tininja.net/"), course !== "proxmox");
    assert.equal(panel.includes("/checklist"), course === "noc");
    assert.ok(panel.includes("https://avaliacao.tininja.net/"));
  }
});

test("os portais do aluno levam ao guia", () => {
  for (const portal of ["labs", "avaliacao", "comunidade"])
    assert.ok(page(portal).includes('href="/lp/comece-por-aqui/"'));
});

test("o desafio gratuito fica visível na comparação e no caso do OPNsense", () => {
  const href = 'data-visitantes href="https://labs.tininja.net/visitantes"';
  assert.equal(sales.split(href).length - 1, 2);
  assert.ok(sales.split('id="pratica-opn"')[1].split("</article>")[0].includes(href));
  assert.ok(sales.indexOf("/assets/js/trilhas.js") < sales.indexOf("/assets/js/vendas.js"));
});

test("o simulador completo está em destaque no pacote com OPNsense", () => {
  const cards = [...sales.matchAll(/<article id="([^"]+)" class="tr-card">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 3);
  for (const [, name, content] of cards) {
    if (name === "opnsense") {
      assert.match(content, /class="tr-sim"><strong>Simulador de OPNsense incluído<\/strong> 17 práticas no TI Ninja Labs/);
    } else assert.doesNotMatch(content, /simulador de OPNsense/i);
  }
  assert.match(sales, /sem instalar máquinas virtuais/);
});

const articles = readdirSync(new URL("../artigos/", import.meta.url), { withFileTypes: true })
  .filter(item => item.isDirectory()).map(item => ["artigos/" + item.name, "artigo", item.name]);
articles.push(["artigos", "artigo", "indice"], ["comandos/firewall-do-windows", "comandos", "firewall-do-windows"]);

test("cada convite editorial identifica a origem na comparação das trilhas", () => {
  for (const [path, medium, slug] of articles) {
    const html = readFileSync(new URL("../" + path + "/index.html", import.meta.url), "utf8");
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    assert.doesNotMatch(main, /href="[^"]*\/(?:lp\/fundamentos-de-rede|fundadora)\//, path);
    assert.ok(main.includes('href="/lp/trilhas/?utm_source=site&amp;utm_medium=' + medium +
      '&amp;utm_content=' + slug + '">Comparar trilhas</a>'), path);
  }
});

const invites = [
  ["", "home", "topo"], ["", "home", "cursos"], ["", "home", "diagnostico"],
  ["calculadora-sub-rede/", "calculadora", "sub-rede"], ["quanto-cobrar/obrigado/", "quanto-cobrar", "obrigado"],
  ["", "home", "labs", true], ["calculadora-sub-rede/", "calculadora", "labs", true],
  ["lp/labs/", "labs", "simulador", true]
];

test("a home, as ferramentas e o simulador apontam para a comparação", () => {
  for (const [path, medium, content, modal] of invites) {
    const html = readFileSync(new URL("../" + path + "index.html", import.meta.url), "utf8");
    const attr = modal ? "data-trilhas" : "href";
    assert.ok(html.includes(attr + '="/lp/trilhas/?utm_source=site&amp;utm_medium=' + medium +
      '&amp;utm_content=' + content + '"'), medium + "/" + content);
    // O link do diálogo precisa existir quando infra.js propagar as UTMs da visita.
    if (modal) assert.match(html, /labs\.js"[\s\S]*infra\.js"/);
  }
  assert.match(sales, /class="tr-more" href="#simulador">Fazer a prática grátis no Labs/);
});

test("nenhuma página anuncia a LP antiga e o menu oferece uma única comparação", () => {
  const root = new URL("../", import.meta.url);
  for (const path of readdirSync(root, {recursive: true})) {
    if (!path.endsWith(".html") || path.includes("node_modules")) continue;
    const html = readFileSync(new URL(path.replaceAll("\\", "/"), root), "utf8");
    assert.doesNotMatch(html, /<a\b[^>]*\bhref=["'][^"']*\/lp\/fundamentos-de-rede\/?(?:index\.html)?[?#"']/i, path);
    const nav = html.match(/<!-- nav:inicio -->([\s\S]*?)<!-- nav:fim -->/);
    if (nav) assert.equal(nav[1].match(/href="\/lp\/trilhas\/"/g)?.length, 1, path);
  }
  const sitemap = readFileSync(new URL("sitemap.xml", root), "utf8");
  assert.doesNotMatch(sitemap, /\/lp\/fundamentos-de-rede\//);
  assert.equal(sitemap.match(/\/lp\/trilhas\//g)?.length, 1);
});

test("endereços antigos levam às trilhas e preservam o pós-compra e os materiais da aula", () => {
  const rules = readFileSync(new URL("../.htaccess", import.meta.url), "utf8");
  const routes = [...rules.matchAll(/RewriteRule (\S+) https:\/\/tininja\.net\/lp\/trilhas\/ \[R=302,L\]/g)]
    .map(([, pattern]) => new RegExp(pattern));
  const redirects = path => routes.some(rule => rule.test(path));
  for (const name of ["fundadora", "aula", "lp/fundamentos-de-rede"]) {
    for (const suffix of ["", "/", "/index.html"]) assert.ok(redirects(name + suffix), name + suffix);
  }
  for (const path of ["aula/obrigado/", "aula/material.pdf", "noc", "noc/", "noc/index.html", "noc/alunos.json", "lp/trilhas/",
    "lp/fundamentos-de-rede/obrigado", "lp/fundamentos-de-rede/obrigado/", "lp/fundamentos-de-rede/obrigado/index.html"])
    assert.ok(!redirects(path), path);
  assert.ok(!rules.includes("https://tininja.net/lp/fundamentos-de-rede/"));
});

test("no GitHub Pages, o endereço antigo mantém os parâmetros e a âncora", () => {
  const script = page("fundamentos-de-rede").match(/<script>([\s\S]*?)<\/script>/)[1];
  const search = "?utm_source=youtube&utm_medium=video&utm_campaign=rede%20e%20infra&utm_content=a%2Bb&src=abc";
  let target;
  runInNewContext(script, {location: {search, hash: "#trilhas", replace(url) {target = url;}}});
  assert.equal(target, "/lp/trilhas/" + search + "#trilhas");
  assert.doesNotMatch(page("fundamentos-de-rede/obrigado"), /location\.replace\(/);
});

test("a apresentação do Eduardo está na home, em Proxmox e na comparação", () => {
  const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const html of [home, page("proxmox-na-pratica"), sales]) {
    const sections = [...html.matchAll(/<section [^>]*id="eduardo">([\s\S]*?)<\/section>/g)];
    assert.equal(sections.length, 1);
    const bio = sections[0][1];
    assert.match(bio, /Quem ensina[\s\S]*Eduardo Honorato/);
    assert.match(bio, /30 anos de experiência em TI, 27 deles em infraestrutura e redes/);
    assert.match(bio, /certificação MCSA da Microsoft em Windows Server/);
    assert.match(bio, /Comecei no suporte/);
  }
  for (const html of [home, sales]) assert.ok(html.includes('href="#eduardo">Sobre</a>'));
});

function visit(storage, query) {
  const location = new URL("https://tininja.net/lp/trilhas/?" + query);
  let click;
  const cta = {addEventListener: (_, cb) => {click = cb;}};
  const document = {querySelectorAll: selector => selector === "[data-visitantes]" ? [cta] : []};
  const history = {replaceState: (_, __, href) => {location.href = href;}};
  const sessionStorage = {
    getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k)
  };
  runInNewContext(readFileSync(new URL("../assets/js/trilhas.js", import.meta.url), "utf8"), {
    URL, URLSearchParams, document, location, history, sessionStorage,
    localStorage: {getItem: () => null}, window: {addEventListener() {}}
  });
  return {click, query: location.search.slice(1)};
}
test("a volta do desafio preserva a origem do site ou vídeo uma única vez na mesma aba", () => {
  const back = "utm_source=labs&utm_medium=demonstracao&utm_content=visitantes";
  const origins = [...articles, ...invites].map(([, m, s]) => "utm_source=site&utm_medium=" + m + "&utm_content=" + s);
  origins.push("utm_source=youtube&utm_medium=video&utm_content=abc&utm_campaign=trilhas1412");
  for (const source of origins) {
    const storage = new Map();
    visit(storage, source).click();
    assert.equal(visit(storage, back).query, source);
    assert.equal(visit(storage, back).query, back);
  }
  const storage = new Map();
  visit(storage, "utm_source=site&utm_medium=home&utm_content=teste").click();
  assert.equal(visit(storage, back).query, back);
});

test("a ementa lista todas as aulas de cada trilha", () => {
  const programa = slug => sales.split('id="ementa-' + slug + '"')[1].split(/class="tr-programa"|<\/section>/)[0];
  const contar = html => html.match(/<li><span>\d\d/g).length;
  const base = contar(programa("fundamentos"));
  assert.equal(base, 31);
  for (const [slug, total] of [["fundamentos", 31], ["opnsense", 45], ["pfsense", 43]]) {
    const html = programa(slug);
    assert.equal(slug === "fundamentos" ? base : base + contar(html), total);
    assert.ok(html.includes("<strong>" + total + " aulas em vídeo</strong>"));
    assert.ok(sales.includes('href="#ementa-' + slug + '">Ver a ementa das ' + total + " aulas</a>"));
    for (const [, corpo, n] of html.matchAll(/<details>([\s\S]*?<em>(\d+) aulas[\s\S]*?)<\/details>/g))
      assert.equal(contar(corpo), Number(n));
  }
});
