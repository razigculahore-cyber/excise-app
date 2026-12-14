/* Light/dark choice for signed-in pages. Loaded in <head> so the saved theme applies before first paint. */
(() => {
  const root = document.documentElement;
  const KEY = "excise-theme";
  const read = () => {
    try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch { return "light"; }
  };
  let theme = read();

  function apply() {
    root.dataset.theme = theme;
    const next = theme === "dark" ? "light" : "dark";
    for (const button of document.querySelectorAll("[data-theme-toggle]")) {
      button.setAttribute("aria-label", `Switch to ${next} mode`);
      button.title = `Switch to ${next} mode`;
      button.querySelector("[data-theme-label]").textContent = next === "dark" ? "Dark mode" : "Light mode";
    }
  }

  apply();
  document.addEventListener("DOMContentLoaded", apply);
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-theme-toggle]")) return;
    theme = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, theme); } catch { /* The choice still applies to this page. */ }
    apply();
  });
  // Keep other open tabs in step.
  addEventListener("storage", (event) => {
    if (event.key === KEY || event.key === null) { theme = read(); apply(); }
  });
  // Estimates and invoices always print on white.
  addEventListener("beforeprint", () => { root.dataset.theme = "light"; });
  addEventListener("afterprint", apply);
})();
