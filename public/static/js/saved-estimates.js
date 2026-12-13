(() => {
  const root = document.querySelector(".saved-page");
  const rows = [...root.querySelectorAll("[data-saved-estimate]")];
  if (!rows.length) return;
  const select = selector => root.querySelector(selector);
  const pageSize = 10;
  const query = select("#saved-query");
  const transaction = select("#saved-transaction");
  const vehicle = select("#saved-vehicle");
  const previous = select("#saved-prev");
  const next = select("#saved-next");
  let page = 1;

  function render() {
    const term = query.value.trim().toLowerCase();
    const matches = rows.filter(({ dataset }) =>
      (!transaction.value || dataset.transaction === transaction.value) &&
      (!vehicle.value || dataset.vehicle === vehicle.value) &&
      dataset.search.toLowerCase().includes(term));
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.min(page, pages);
    const offset = (page - 1) * pageSize;
    const visible = new Set(matches.slice(offset, offset + pageSize));
    rows.forEach(row => { row.hidden = !visible.has(row); });
    select(".saved-table").hidden = !matches.length;
    select("#saved-no-matches").hidden = !!matches.length;
    select(".saved-pagination").hidden = !matches.length;
    select("#saved-count").textContent = `Showing ${offset + 1}–${Math.min(offset + pageSize, matches.length)} of ${matches.length}`;
    select("#saved-page-number").textContent = `Page ${page} of ${pages}`;
    previous.parentElement.hidden = pages <= 1;
    previous.disabled = page === 1;
    next.disabled = page === pages;
  }

  function resetPage() { page = 1; render(); }
  query.addEventListener("input", resetPage);
  transaction.addEventListener("change", resetPage);
  vehicle.addEventListener("change", resetPage);
  previous.addEventListener("click", () => { if (page > 1) page--; render(); });
  next.addEventListener("click", () => { page++; render(); });
  select("#saved-clear").addEventListener("click", () => {
    query.value = transaction.value = vehicle.value = "";
    resetPage();
  });
  select(".saved-filters").hidden = false;
  render();

  const dialog = select(".saved-dialog");
  let target;
  root.addEventListener("submit", event => {
    if (!event.target.matches("[data-saved-delete]")) return;
    event.preventDefault();
    target = event.target;
    select("#saved-delete-description").textContent = `“${target.closest("tr").dataset.title}” will be permanently deleted.`;
    dialog.returnValue = "cancel";
    dialog.showModal();
  });
  dialog.addEventListener("close", () => {
    const form = target;
    target = undefined;
    if (dialog.returnValue !== "delete" || !form) return;
    form.querySelector("button").disabled = true;
    form.submit();
  });

  const money = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
  rows.forEach(row => {
    const button = row.querySelector("[data-saved-print]");
    button.hidden = false;
    button.addEventListener("click", () => {
      const { title, summary, reference, date, total, lines } = row.dataset;
      select("[data-print-title]").textContent = title;
      select("[data-print-meta]").textContent = `Reference ${reference} · Saved ${date}`;
      select("[data-print-summary]").textContent = summary;
      select("[data-print-total]").textContent = "PKR " + total;
      const body = select("[data-print-lines]");
      body.replaceChildren();
      for (const { label, amount } of JSON.parse(lines)) {
        const tr = body.insertRow();
        tr.insertCell().textContent = label;
        tr.insertCell().textContent = money.format(amount);
      }
      root.setAttribute("data-printing", "");
      window.print();
    });
  });
  window.addEventListener("afterprint", () => root.removeAttribute("data-printing"));
})();
