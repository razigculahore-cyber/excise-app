(() => {
  const drawerMedia = matchMedia("(max-width: 1023px)");
  const shell = () => document.querySelector(".workspace-shell");
  const drawer = () => shell()?.querySelector(".workspace-drawer");

  // Sidebar width: drag the handle, or focus it and use the arrow keys. Remembered in this browser.
  const WIDTH_KEY = "excise-sidebar-width";
  const WIDTH = { min: 200, max: 380, normal: 252, collapseBelow: 140 };
  const maxWidth = () => Math.min(WIDTH.max, Math.floor(innerWidth * .3));
  const currentWidth = () => shell().querySelector(".workspace-sidebar").getBoundingClientRect().width;

  function setWidth(value) {
    const width = Math.round(Math.max(WIDTH.min, Math.min(maxWidth(), value)));
    document.documentElement.style.setProperty("--sidebar-width", width + "px");
    shell()?.querySelector(".workspace-resizer")?.setAttribute("aria-valuenow", width);
    return width;
  }
  function saveWidth(width) {
    try { localStorage.setItem(WIDTH_KEY, width); } catch { /* The width still applies to this page. */ }
  }
  function setCollapsed(root, collapsed) {
    root.toggleAttribute("data-collapsed", collapsed);
    const control = root.querySelector("[data-workspace-action='collapse']");
    control.setAttribute("aria-expanded", String(!collapsed));
    control.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
  }

  try {
    const saved = Number(localStorage.getItem(WIDTH_KEY));
    // The stylesheet caps this at 30% of the window, so keep the saved value as it is.
    if (saved >= WIDTH.min && saved <= WIDTH.max) document.documentElement.style.setProperty("--sidebar-width", saved + "px");
  } catch { /* Storage is unavailable: use the normal width. */ }
  document.addEventListener("DOMContentLoaded", () => {
    const handle = shell()?.querySelector(".workspace-resizer");
    if (handle && !drawerMedia.matches) handle.setAttribute("aria-valuenow", Math.round(currentWidth()));
  });

  document.addEventListener("pointerdown", (event) => {
    const handle = event.target.closest(".workspace-resizer");
    if (!handle || event.button !== 0) return;
    event.preventDefault();
    handle.focus({ focusVisible: false });
    handle.setPointerCapture(event.pointerId);
    handle.dataset.dragging = "";
    const root = shell();
    const startWidth = currentWidth();
    const wasCollapsed = root.hasAttribute("data-collapsed");
    const offset = event.clientX - startWidth;
    let width;
    const move = (moveEvent) => {
      if (Math.abs(moveEvent.clientX - event.clientX) < 3 && width === undefined) return;
      const wanted = moveEvent.clientX - offset;
      setCollapsed(root, wanted < WIDTH.collapseBelow);
      if (wanted >= WIDTH.collapseBelow) width = setWidth(wanted);
    };
    const stop = () => {
      delete handle.dataset.dragging;
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("lostpointercapture", stop);
      if (width === undefined) return;
      // Dragged shut: reopening should bring back the width from before the drag.
      if (root.hasAttribute("data-collapsed") && !wasCollapsed) setWidth(startWidth);
      else saveWidth(width);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("lostpointercapture", stop);
  });
  document.addEventListener("dblclick", (event) => {
    if (!event.target.closest(".workspace-resizer")) return;
    setCollapsed(shell(), false);
    saveWidth(setWidth(WIDTH.normal));
  });
  document.addEventListener("keydown", (event) => {
    if (!event.target.closest?.(".workspace-resizer")) return;
    const width = { ArrowLeft: currentWidth() - 16, ArrowRight: currentWidth() + 16, Home: WIDTH.min, End: WIDTH.max }[event.key];
    if (width === undefined) return;
    event.preventDefault();
    setCollapsed(shell(), false);
    saveWidth(setWidth(width));
  });

  drawerMedia.addEventListener("change", () => {
    if (!drawerMedia.matches && drawer()?.open) drawer().close();
  });

  document.addEventListener("click", (event) => {
    const root = shell();
    if (!root) return;
    const profile = root.querySelector(".workspace-profile");
    if (profile?.open && !profile.contains(event.target)) profile.open = false;

    const control = event.target.closest("[data-workspace-action]");
    if (control && root.contains(control)) {
      const action = control.dataset.workspaceAction;
      if (action === "collapse") {
        setCollapsed(root, !root.hasAttribute("data-collapsed"));
      }
      if (action === "open" && drawerMedia.matches && !drawer().open) drawer().showModal();
      if (action === "close" && drawer().open) drawer().close();
    } else if (event.target === drawer()) {
      drawer().close();
    }
  });

  document.addEventListener("keydown", (event) => {
    const profile = shell()?.querySelector(".workspace-profile");
    if (event.key === "Escape" && profile?.open) {
      profile.open = false;
      profile.querySelector("summary").focus();
    }
  });

  document.addEventListener("close", (event) => {
    if (event.target === drawer()) shell()?.querySelector("[data-workspace-action='open']")?.focus();
  }, true);
})();
