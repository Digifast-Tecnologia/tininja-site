import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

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
