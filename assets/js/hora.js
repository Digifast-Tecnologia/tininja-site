// O motor de cálculo e a formatação continuam em site.js.
for (const form of document.querySelectorAll(".hr-form[data-calc]")) {
  const status = form.querySelector("[data-status]");
  form.addEventListener("input", () => { status.textContent = ""; });
  form.addEventListener("reset", () => {
    // O navegador deve repor os valores antes de recalcular.
    setTimeout(() => {
      form.dispatchEvent(new Event("input", { bubbles: true }));
      status.textContent = "Exemplo restaurado.";
    }, 0);
  });
}
