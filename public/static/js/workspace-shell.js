(() => {
  const drawerMedia = matchMedia("(max-width: 1023px)");
  const shell = () => document.querySelector(".workspace-shell");
  const drawer = () => shell()?.querySelector(".workspace-drawer");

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
        const collapsed = root.toggleAttribute("data-collapsed");
        control.setAttribute("aria-expanded", String(!collapsed));
        control.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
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
