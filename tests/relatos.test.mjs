import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("relatos das aulas abertas têm contexto e não identificam o autor", () => {
  const trechos = new Set();
  for (const [path, total] of [["", 6], ["lp/fundamentos-de-rede/", 6], ["lp/proxmox-na-pratica/", 4], ["lp/trilhas/", 3]]) {
    const html = read(path + "index.html");
    const relatos = [...html.matchAll(/<figure class="relato">([\s\S]*?)<\/figure>/g)];
    assert.equal(relatos.length, total, path);
    if (path !== "lp/trilhas/") assert.match(html, /Comentários sobre aulas gratuitas/);
    for (const [, trecho] of relatos) {
      assert.doesNotMatch(trecho, /@|href=|<img|instagram|tiktok|youtube/i);
      if (path === "lp/trilhas/") assert.match(trecho, /Aula gratuita · /);
      const texto = trecho.match(/<blockquote>“(.+?)”<\/blockquote>/)[1];
      assert.ok(!trechos.has(texto));
      trechos.add(texto);
    }
  }
});
