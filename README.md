# TI Ninja

O código de [tininja.net](https://tininja.net/) fica em [Digifast-Tecnologia/tininja-site](https://github.com/Digifast-Tecnologia/tininja-site). O site é estático, com HTML, CSS e JavaScript na raiz.

Para atualizar um clone existente, execute na pasta do site

```bash
git remote set-url origin https://github.com/Digifast-Tecnologia/tininja-site.git
git fetch origin
```

## Como publicar

Cada push na `main` inicia dois workflows. Acompanhe as execuções em [Actions](https://github.com/Digifast-Tecnologia/tininja-site/actions).

- **Produção** — [Locaweb](.github/workflows/locaweb.yml) verifica o menu e o rodapé, monta `_site/` com o `.htaccess`, versiona os links de CSS e JavaScript e envia os arquivos por FTP para `/public_html/`. As credenciais ficam no ambiente `locaweb`. O Cloudflare encaminha o tráfego de `tininja.net` e `www.tininja.net` para a Locaweb.
- **Publicação paralela** — [GitHub Pages](.github/workflows/pages.yml) usa o ambiente `github-pages` e inclui o arquivo `CNAME` com `tininja.net`. Esse fluxo não controla o DNS de produção.

Os dois workflows também aceitam execução manual. Antes de enviar mudanças, rode `python3 scripts/layout.py --check`. Depois da publicação, confira a página alterada em [tininja.net](https://tininja.net/).

Para ver localmente, na raiz:

```bash
python3 -m http.server 4173
```

Abra `http://127.0.0.1:4173/`.

## Páginas

| Caminho | O que é |
| --- | --- |
| `/` | Home |
| `/minha-hora/` | Calculadora “Quanto vale a sua hora” |
| `/calculadora-sub-rede/` | Calculadora de sub-rede (IPv4, CIDR e VLSM). A página publicada é `calculadora-sub-rede/index.html` |
| `/quanto-cobrar/` | Captura do guia gratuito “Quanto cobrar em TI em 2026” |
| `/quanto-cobrar/obrigado/` | Download do PDF, calculadora e canais. `noindex`, fora do sitemap |
| `/artigos/` | Hub de redes e infraestrutura; [como adicionar artigos](artigos/README.md) |
| `/artigos/<slug>/` | Artigos com fontes oficiais, FAQ e dados estruturados |
| `/comandos/` | Índice dos comandos mostrados nos vídeos |
| `/comandos/<tema>/` | Comandos de um vídeo, com botão de copiar (`assets/js/comandos.js`) e fontes oficiais |
| `/lp/trilhas/` | Comparação de Fundamentos de Rede e dos pacotes com OPNsense ou pfSense. Destino dos convites comerciais de redes em todo o site |
| `/lp/fundamentos-de-rede/` | O endereço antigo, com ou sem barra e com `/index.html`, redireciona para `/lp/trilhas/` com a consulta original. O Apache responde com 302 e o GitHub Pages usa JavaScript. A confirmação `/lp/fundamentos-de-rede/obrigado/` continua disponível. |
| `/fundadora/`, `/aula/` e `/noc/` | Campanhas encerradas. O `.htaccess` redireciona para `/lp/trilhas/` mantendo as UTMs, os materiais da aula e `/aula/obrigado/` |
| `/ti-ninja-bot/termos/` | Termos de uso do TI Ninja Bot, o assistente do Telegram. Os dados do bot ficam na política de privacidade, em `#ti-ninja-bot` |
| `/politica-de-privacidade/` | Política de privacidade. O controlador é a DIGITAL RAPIDO COMERCIO E SERVICOS LTDA; o contato é contato@tininja.net |
| `/404.html` | Página não encontrada |
| `/lp/<nome>/` | Landing pages novas |

A calculadora de hora roda no navegador.

A calculadora de sub-rede também roda no navegador. O código-fonte (`template.html`, `core.js`, `build.py`, `test.js`, `oracle.py`) fica em `calculadora-sub-rede/src/` e não entra no site publicado. Para gerar de novo a página:

```bash
python3 calculadora-sub-rede/src/build.py
node test.js   # dentro de calculadora-sub-rede/src/
```

O `build.py` lê o template e o núcleo e grava `calculadora-sub-rede/index.html`. Os placeholders `VIDEO_ID` (“Vídeo em breve”) e `OG_IMAGE` ficam como estão até o vídeo e a imagem existirem.

- Custo da hora = (custos fixos + retirada) / horas faturáveis
- Preço mínimo = custo / (1 − impostos − margem), com os percentuais somados abaixo de 100% e horas maiores que zero

Conferência, o exemplo fictício do guia: custos fixos R$ 1.000, retirada R$ 5.000, 80 horas faturáveis, imposto 10% e margem 10% → custo R$ 75,00 e preço mínimo R$ 93,75. O teste está em `tests/hora.test.mjs` (`node --test tests/hora.test.mjs`).

O formulário de `/quanto-cobrar/` posta na URL de `LEAD_ENDPOINT` em `assets/js/site.js` (o `/exec` do Google Apps Script). O POST usa `URLSearchParams` (pedido CORS simples, sem header customizado), `mode: "cors"` e `credentials: "omit"`. O script responde HTTP 200 com `{ok:true}` ou `{ok:false,error}`. A página só abre `/quanto-cobrar/obrigado/` se `response.ok` e o JSON tem `ok === true`. Caso contrário, mostra o erro e fica na página. Se a constante ficar vazia, o envio é bloqueado e não há redirecionamento.

Campos: `nome`, `email`, `whatsapp` (opcional), `optin` (opcional, não é condição para o guia), `optin_whatsapp` (opcional) e os ocultos `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, lidos da URL, além do honeypot `website` (fora da tela). Sem `optin`, a página abre o obrigado e não envia nada. O número de WhatsApp só entra no POST se `optin` e `optin_whatsapp` estiverem marcados. O teste em `tests/hora.test.mjs` confere a URL `/exec` e essa regra.


Abaixo do formulário, a aula “Quanto cobrar em TI: a conta que ninguém te ensinou” fica numa capa clicável. O iframe do `youtube-nocookie` só entra depois do clique. A mesma aula está em `/quanto-cobrar/obrigado/`, abaixo do download.

O PDF público é `assets/ebook/quanto-cobrar-ti-2026.pdf`. Desde 18/10/2026 ele tem capa, sumário e uma ilustração por capítulo: as artes ficam em `ebook-src/arte/*.jpg`, geradas pelo Codex (`ebook-src/arte/_gerar.sh` com o estilo em `_estilo.txt` e as cenas em `_pedidos.tsv`; o PNG original fica fora do Git) a partir das imagens do site como referência. O texto-fonte, com as notas que não entram no PDF, está em `ebook-src/quanto-cobrar-ti-2026.md`. O script troca apenas `[LINK DA PLANILHA]` pelo link da calculadora e pela cópia da planilha. Para gerar de novo:

```bash
npm install --prefix /tmp/ebook-tools marked
node scripts/build-ebook.mjs
```

## Landing page nova

Crie a pasta e um `index.html`:

```bash
mkdir -p lp/nome-da-campanha
```

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Nome da campanha — TI Ninja</title>
  <meta name="description" content="Uma frase verdadeira sobre esta página.">
  <link rel="canonical" href="https://tininja.net/lp/nome-da-campanha/">
  <link rel="stylesheet" href="/assets/css/site.css">
</head>
<body>
  <header class="fascia">
    <div class="tubo" aria-hidden="true"></div>
    <a class="marca" href="/"><img src="/assets/img/logo-nav.webp" alt="TI Ninja" width="480" height="154"></a>
  </header>
  <main id="conteudo" class="aviso">
    <h1>Título da campanha</h1>
    <p>Texto em português do Brasil. Sem número, depoimento ou preço inventado.</p>
    <a class="placa placa-lima" href="/minha-hora/">Calcular minha hora</a>
  </main>
</body>
</html>
```

O endereço público fica `/lp/nome-da-campanha/`. Inclua a URL no `sitemap.xml`. Reaproveite `assets/css/site.css` e, se a página tiver a calculadora, `assets/js/site.js` com um `<form data-calc>`.

## Imagens

As fotos de pessoa são ilustrações enviadas para o site, não banco de imagens. Cada uma sai em WebP (640, 960 e 1280) e um JPG de reserva em 1280. O hero não usa lazy-load. As outras usam.

| Slot | Arquivos |
| --- | --- |
| Hero da home | `assets/img/hero-640.webp`, `hero-960.webp`, `hero-1280.webp`, `hero-1280.jpg` |
| Seção de redes | `assets/img/rede-*` |
| Seção de MSP | `assets/img/msp-*` |
| Calculadora e Open Graph dela | `assets/img/calculadora-*` |

Para trocar uma foto, gere de novo esses quatro arquivos com o mesmo nome (largura máxima 1280, que é a resolução original). Logos mestres ficam em `brand/` (cor para fundo escuro, versão clara para fundo claro). O favicon sai do logo colorido.

## Marca

Cores amostradas do logo: verde-limão `#92C417`, roxo `#44335C`, sobre o escuro `#100E12`.

Fontes auto-hospedadas, licença OFL: Darker Grotesque e Atkinson Hyperlegible (`assets/fonts/`).

## O que não entra no site

Não publicar número de aluno, faturamento, depoimento, nome de cliente, empresa ou fabricante, preço de curso ou garantia sem fonte. Se uma seção depender disso, deixe um comentário HTML `TODO` em vez de inventar o dado.
