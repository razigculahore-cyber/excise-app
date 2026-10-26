/* Shared page behaviour: password toggles, confirm prompts, account menu, toasts and API calls. */
(function () {
  'use strict';

  const csrf = () => (document.querySelector('meta[name="csrf-token"]') || {}).content || '';

  // Show / hide password fields
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pw-toggle]');
    if (!btn) return;
    const input = btn.parentElement.querySelector('input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Hide' : 'Show';
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
  });

  // <form data-confirm="..."> asks before submitting (replaces inline onsubmit, which the CSP blocks).
  // <form data-busy> disables its submit button while the request runs, so a double click can't post twice.
  document.addEventListener('submit', (e) => {
    const form = e.target;
    const msg = form.getAttribute('data-confirm');
    if (msg && !window.confirm(msg)) { e.preventDefault(); return; }
    if (!form.hasAttribute('data-busy')) return;
    if (form.dataset.submitting) { e.preventDefault(); return; }
    form.dataset.submitting = '1';
    const btn = form.querySelector('button[type=submit]');
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-busy');
      btn.setAttribute('aria-busy', 'true');
      btn.dataset.idleText = btn.textContent;
      if (btn.dataset.busyText) btn.textContent = btn.dataset.busyText;
    }
  });
  // Coming back with the browser's Back button can restore the page from cache: re-enable its forms
  window.addEventListener('pageshow', () => {
    document.querySelectorAll('form[data-submitting]').forEach((f) => {
      delete f.dataset.submitting;
      const btn = f.querySelector('button[type=submit]');
      if (!btn) return;
      btn.disabled = false;
      btn.classList.remove('is-busy');
      btn.removeAttribute('aria-busy');
      if (btn.dataset.idleText) btn.textContent = btn.dataset.idleText;
    });
  });

  // Close the account menu when clicking elsewhere or pressing Escape
  document.addEventListener('click', (e) => {
    document.querySelectorAll('details.usermenu[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('details.usermenu[open]').forEach((d) => { d.open = false; });
  });

  let toastTimer;
  function toast(text, opts) {
    opts = opts || {};
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.classList.toggle('error', !!opts.error);
    el.textContent = text;
    if (opts.link) {
      const a = document.createElement('a');
      a.href = opts.link.href;
      a.textContent = opts.link.text;
      el.appendChild(a);
    }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, opts.ms || 3200);
  }

  async function api(method, url, body) {
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (res.status === 401) { window.location.href = '/login?next=' + encodeURIComponent(location.pathname); }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ').');
    return data;
  }

  window.ExciseUI = { toast, api };
})();
