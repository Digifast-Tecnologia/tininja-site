// Origem da venda: as utm_* da página seguem para o checkout; src leva fonte_meio (instagram_anuncio, instagram_bio) e sck (que a Hotmart mostra em
// cada venda) leva o criativo (utm_content) ou, sem ele, a fonte. O fbclid (da URL ou do cookie _fbc do pixel)
// também segue: sem ele o pixel no checkout da Hotmart registra a Compra sem saber de qual anúncio veio.
(() => {
  const q = new URLSearchParams(location.search);
  const campos = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"];
  const daUrl = (k) => (q.get(k) || "").trim().slice(0, 200);
  // Quem clica num link com UTM e volta depois sem ele mantém a origem por 30 dias.
  let salvo = {};
  try {
    salvo = JSON.parse(localStorage.getItem("tn_origem")) || {};
    if (Date.now() - (salvo.t || 0) > 30 * 864e5) salvo = {};
  } catch {}
  const veioComUtm = campos.some(daUrl);
  const v = (k) => (veioComUtm ? daUrl(k) : salvo[k] || "");
  if (veioComUtm) {
    try {
      localStorage.setItem("tn_origem", JSON.stringify(Object.fromEntries([["t", Date.now()], ...campos.map((k) => [k, daUrl(k)])])));
    } catch {}
  }
  const utm = campos.filter(v);
  const fbc = (document.cookie.match(/(?:^|;\s*)_fbc=fb\.\d+\.\d+\.([^;]+)/) || [])[1];
  const fbclid = (q.get("fbclid") || (fbc ? decodeURIComponent(fbc) : "")).trim().slice(0, 500);
  let ref = "";
  try { ref = new URL(document.referrer).hostname.replace(/^www\./, ""); } catch {}
  if (ref === location.hostname) ref = "site";
  document.querySelectorAll('a[href*="pay.hotmart.com"]').forEach((a) => {
    const u = new URL(a.href);
    utm.forEach((k) => u.searchParams.set(k, v(k)));
    // 13/11: o posicionamento (utm_term) vira o 3º pedaço do src (ex.: ig_anuncio_Instagram_Reels); os 2 primeiros não mudam.
    u.searchParams.set("src", [v("utm_source"), v("utm_medium"), v("utm_term")].filter(Boolean).join("_").slice(0, 80) || ref || "direto");
    u.searchParams.set("sck", v("utm_content") || v("utm_source") || v("utm_campaign") || v("utm_medium") || ref || "direto");
    if (fbclid) u.searchParams.set("fbclid", fbclid);
    a.href = u.toString();
  });
})();
