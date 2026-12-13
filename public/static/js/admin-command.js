(() => {
  "use strict";
  const root = document.querySelector(".admin-command");
  if (!root) return;

  const directory = root.querySelector("[data-command-directory]");
  if (directory) {
    const controls = directory.querySelector(".command-filter");
    const search = controls.querySelector("[data-command-search]");
    const role = controls.querySelector("[data-command-role]");
    const status = controls.querySelector("[data-command-status]");
    const rows = Array.from(directory.querySelectorAll("[data-command-row]"));
    const count = directory.querySelector(".command-count");
    const empty = directory.querySelector("[data-command-empty]");
    const pages = directory.querySelector(".command-pages");
    const previous = pages.querySelector("[data-command-prev]");
    const next = pages.querySelector("[data-command-next]");
    const pageSize = 15;
    let page = 1;

    function render() {
      const query = search.value.trim().toLowerCase();
      const matches = rows.filter(row => row.dataset.name.toLowerCase().includes(query) &&
        (!role.value || row.dataset.role === role.value) && (!status.value || row.dataset.status === status.value));
      const last = Math.max(1, Math.ceil(matches.length / pageSize));
      page = Math.min(page, last);
      const visible = new Set(matches.slice((page - 1) * pageSize, page * pageSize));
      rows.forEach(row => { row.hidden = !visible.has(row); });
      count.textContent = matches.length === 1 ? "1 account" : matches.length + " accounts";
      empty.hidden = matches.length > 0;
      pages.hidden = last === 1;
      previous.disabled = page === 1;
      next.disabled = page === last;
      pages.querySelector("span").textContent = "Page " + page + " of " + last;
    }

    search.addEventListener("input", () => { page = 1; render(); });
    controls.addEventListener("change", () => { page = 1; render(); });
    controls.querySelector("[data-command-clear]").addEventListener("click", () => {
      search.value = role.value = status.value = "";
      page = 1;
      render();
      search.focus();
    });
    previous.addEventListener("click", () => { page -= 1; render(); });
    next.addEventListener("click", () => { page += 1; render(); });
    const registrations = root.querySelector("[data-command-registrations]");
    const byMonth = new Map();
    for (const row of rows) {
      const month = row.querySelector("[data-command-registered]").textContent.trim().slice(0, 7);
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) continue;
      byMonth.set(month, (byMonth.get(month) || 0) + 1);
    }
    const months = Array.from(byMonth).sort(([a], [b]) => a.localeCompare(b)).slice(-6);
    if (months.length) {
      const scale = Math.max(...months.map(([, value]) => value));
      const date = new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" });
      const container = registrations.querySelector(".command-months");
      for (const [month, value] of months) {
        const item = document.createElement("div");
        item.className = "command-meter";
        const label = document.createElement("span");
        label.textContent = date.format(new Date(month + "-01T00:00:00Z"));
        const meter = document.createElement("meter");
        meter.max = scale;
        meter.value = value;
        meter.setAttribute("aria-label", label.textContent + " registrations");
        meter.setAttribute("aria-valuetext", String(value));
        const count = document.createElement("strong");
        count.textContent = value;
        item.append(label, meter, count);
        container.appendChild(item);
      }
      registrations.hidden = false;
    }
    controls.hidden = false;
    render();
  }

  for (const audit of root.querySelectorAll("[data-command-audit]")) {
    const label = audit.querySelector(".command-audit-search");
    const input = label.querySelector("input");
    const rows = Array.from(audit.querySelectorAll("[data-command-event]"));
    const empty = audit.querySelector(".command-empty");
    const count = audit.querySelector(".command-count");
    label.hidden = count.hidden = false;
    count.textContent = rows.length + " displayed events";
    input.addEventListener("input", () => {
      const query = input.value.trim().toLowerCase();
      let matches = 0;
      rows.forEach(row => {
        row.hidden = !row.textContent.toLowerCase().includes(query);
        if (!row.hidden) matches += 1;
      });
      count.textContent = matches + (matches === 1 ? " displayed event" : " displayed events");
      empty.hidden = matches > 0;
    });
  }

  const dialog = root.querySelector(".command-dialog");
  if (typeof dialog.showModal !== "function") return;
  let pending;
  root.addEventListener("submit", event => {
    const form = event.target;
    const message = form.getAttribute("data-confirm");
    if (!message || form.dataset.submitting) return;
    event.preventDefault();
    event.stopPropagation();
    if (dialog.open) return;
    pending = { form, message, submitter: event.submitter };
    dialog.querySelector("p").textContent = message;
    dialog.returnValue = "";
    dialog.showModal();
  });
  dialog.addEventListener("close", () => {
    if (!pending) return;
    const { form, message, submitter } = pending;
    pending = undefined;
    if (dialog.returnValue !== "confirm") return;
    form.removeAttribute("data-confirm");
    try { form.requestSubmit(submitter || undefined); }
    finally { form.setAttribute("data-confirm", message); }
  });
})();
