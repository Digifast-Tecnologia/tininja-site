#!/usr/bin/env python3
"""Menu e rodapé únicos do site.

O site não tem build: cada página carrega o próprio HTML. Este script grava o mesmo
cabeçalho e o mesmo rodapé em todas elas, entre os marcadores
<!-- nav:inicio --> ... <!-- nav:fim --> e <!-- rodape:inicio --> ... <!-- rodape:fim -->.

    python3 scripts/layout.py          # aplica
    python3 scripts/layout.py --check  # só confere (sai com 1 se alguma página divergir)

Depois de aplicar, rode também `python3 calculadora-sub-rede/src/build.py`
(a página da sub-rede é gerada a partir do template).
"""
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent

# Página → URL publicada (para marcar aria-current).
PAGINAS = {
    "lp/comece-por-aqui/index.html": None,
    "lp/trilhas/index.html": "/lp/trilhas/",
    "lp/labs/index.html": None,
    "lp/avaliacao/index.html": None,
    "lp/comunidade/index.html": None,
    "lp/fundamentos-de-rede/obrigado/index.html": None,

    "index.html": "/",
    "404.html": None,
    "minha-hora/index.html": "/minha-hora/",
    "quanto-cobrar/index.html": "/quanto-cobrar/",
    "quanto-cobrar/obrigado/index.html": None,
    "comandos/index.html": "/comandos/",
    "comandos/firewall-do-windows/index.html": None,
    "politica-de-privacidade/index.html": None,
    "ti-ninja-bot/termos/index.html": None,
    "calculadora-sub-rede/src/template.html": "/calculadora-sub-rede/",
}


# Novos artigos entram automaticamente na sincronização do layout.
for pagina in sorted((RAIZ / "artigos").rglob("index.html")):
    rel = pagina.relative_to(RAIZ).as_posix()
    PAGINAS[rel] = "/artigos/" if rel == "artigos/index.html" else None


def cabecalho(atual):
    bloco = """<!-- nav:inicio -->
<header><div class="wrap top">
<a class="brand" href="/"><img alt="" width="40" height="40" src="/assets/img/marca-clara.svg">TI Ninja</a>
<nav id="nav" aria-label="Principal">
<details class="drop"><summary>Cursos<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M5 9l7 7 7-7"/></svg></summary><div><a href="/lp/trilhas/">Comparar trilhas<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a><a href="/lp/proxmox-na-pratica/">Proxmox na Prática<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a><a href="/lp/agente-ia-fundamentos/">Assistente TI Ninja<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a></div></details>
<a href="/lp/labs/">TI Ninja Labs</a>
<details class="drop"><summary>Ferramentas<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M5 9l7 7 7-7"/></svg></summary><div><a href="/calculadora-sub-rede/">Sub-rede<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M5 19 19 5M6 5h13v13"/></svg></a><a href="/minha-hora/">Valor da hora<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M5 19 19 5M6 5h13v13"/></svg></a><a href="/comandos/">Comandos<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M5 19 19 5M6 5h13v13"/></svg></a><a href="/quanto-cobrar/">E-book de preços<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M5 19 19 5M6 5h13v13"/></svg></a></div></details>
<a href="/artigos/">Artigos</a><a href="/#eduardo">Sobre</a></nav>
<a class="login" href="https://alunos.tininja.net/">Área do aluno<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M5 19 19 5M6 5h13v13"/></svg></a>
<button type="button" class="burger" aria-controls="nav" aria-expanded="false" aria-label="Menu"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="M2 7h20M2 17h20"/></svg></button>
</div></header>
<!-- nav:fim -->"""
    if atual:
        bloco = bloco.replace(f'href="{atual}"', f'href="{atual}" aria-current="page"', 1)
    if atual in ("/", "/lp/trilhas/"):
        bloco = bloco.replace('href="/#eduardo"', 'href="#eduardo"')
    return bloco


def rodape(atual):
    # Selo da E-goi: garante os contatos extras do Plano 5001. Remover o selo pode fazer perder esses contatos.
    return """<!-- rodape:inicio -->
<footer><div class="wrap">
<div class="footrow"><span class="brand"><img alt="" width="40" height="40" src="/assets/img/marca-clara.svg">TI Ninja</span><a href="/lp/comunidade/">Comunidade</a><a href="/lp/avaliacao/">Autoavaliação</a><a href="https://www.youtube.com/@tininjaconsult">YouTube</a><a href="https://www.instagram.com/consult.tininja/">Instagram</a></div>
<div class="legal"><span>Digital Rápido Comércio e Serviços Ltda. · CNPJ 10.491.185/0001-38</span><a href="mailto:contato@tininja.net">contato@tininja.net</a><a href="/politica-de-privacidade/">Privacidade</a><a href="https://www.e-goi.com/br/email-marketing-gratis/?utm_medium=referral&utm_campaign=plano-5001&utm_content=rodape.site" target="_blank" rel="noopener"><img src="/assets/img/selo-egoi.png" alt="Recomendamos e usamos E-goi" width="240" height="75" loading="lazy"></a></div></div></footer>
<!-- rodape:fim -->"""


def trocar(html, ini, fim, bloco, legado):
    """Troca o trecho entre marcadores; na primeira vez, troca o elemento legado."""
    marcado = re.compile(re.escape(ini) + r".*?" + re.escape(fim), re.S)
    if marcado.search(html):
        return marcado.sub(lambda _: bloco, html, count=1)
    antigo = re.compile(legado, re.S)
    if not antigo.search(html):
        raise SystemExit(f"não achei {legado!r}")
    return antigo.sub(lambda _: bloco, html, count=1)


def aplicar(caminho, atual):
    html = caminho.read_text(encoding="utf-8")
    novo = trocar(html, "<!-- nav:inicio -->", "<!-- nav:fim -->", cabecalho(atual),
                  r'<header class="fascia">.*?</header>')
    novo = trocar(novo, "<!-- rodape:inicio -->", "<!-- rodape:fim -->", rodape(atual),
                  r'<footer class="rodape">.*?</footer>')
    return html, novo


def main():
    so_conferir = "--check" in sys.argv
    divergentes = []
    for rel, atual in PAGINAS.items():
        caminho = RAIZ / rel
        html, novo = aplicar(caminho, atual)
        if html != novo:
            divergentes.append(rel)
            if not so_conferir:
                caminho.write_text(novo, encoding="utf-8")
    if so_conferir and divergentes:
        print("menu/rodapé fora do padrão em:", *divergentes, sep="\n  ")
        sys.exit(1)
    print("ok" if not divergentes else "atualizado: " + ", ".join(divergentes))


if __name__ == "__main__":
    main()
