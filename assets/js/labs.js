// O site cuida da navegação e da campanha. A prática só é carregada ao abrir.
(() => {
  const modal = document.createElement("dialog");
  modal.className = "lab-demo";
  modal.setAttribute("aria-label", "TI Ninja Labs · Comunicação local");
  modal.innerHTML = `
    <button type="button" data-close aria-label="Fechar simulador">×</button>
    <a hidden>Comparar trilhas</a>`;
  const link = modal.querySelector("a");
  link.href = document.currentScript.dataset.trilhas || "#oferta";
  document.body.append(modal);
  let opener;
  function openLab(from) {
    if (modal.open) return;
    opener = from;
    const frame = document.createElement("iframe");
    frame.title = "Prática 01 · Comunicação local";
    frame.src = "/assets/labs.html";
    frame.addEventListener("fechar", () => modal.close());
    frame.addEventListener("comparar", () => link.click());
    for (const name of ["LabExecutado", "LabConcluido"]) {
      frame.addEventListener(name, () => window.tnEv?.("trackCustom", name, {pratica: "ping"}));
    }
    modal.append(frame);
    modal.showModal();
    window.tnEv?.("trackCustom", "LabAberto");
  }
  modal.querySelector("[data-close]").onclick = link.onclick = () => modal.close();
  modal.onclose = () => {
    modal.querySelector("iframe")?.remove();
    if (location.hash === "#simulador") history.replaceState(history.state, "", location.pathname + location.search);
    opener?.focus({preventScroll: true});
  };
  document.querySelectorAll('a[href="#simulador"]').forEach(a => a.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openLab(a);
  }));
  window.addEventListener("hashchange", () => {
    if (location.hash === "#simulador") openLab();
  });
  if (location.hash === "#simulador") openLab();
})();
