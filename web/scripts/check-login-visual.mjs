import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const origin = process.env.LOGIN_ORIGIN ?? "http://127.0.0.1:3000";
const debug = process.env.CHROME_DEBUG_ORIGIN ?? "http://127.0.0.1:9388";
const dimensions = [[1920, 1080], [1648, 928], [1534, 960], [1440, 900], [1366, 768],
  [1024, 768], [768, 1024], [390, 844], [360, 800]];
const portals = [["user", "/login", "Welcome back"], ["admin", "/admin/login", "Admin Login"]];
const capture = [1648, 1534, 390];
const designReference = new URL("../../design-reference/", import.meta.url);
const registrationSizes = [[1920, 1080], [1534, 960], [1440, 900], [1366, 768], [768, 1024], [390, 844]];
const update = process.argv.includes("--update");
const visual = update || process.argv.includes("--visual");
if (visual) {
  const root = new URL("../../", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("design-reference/login/protected-files.json", root), "utf8"));
  for (const [path, expected] of Object.entries(manifest)) {
    const value = await readFile(new URL(path, root));
    const bytes = /\.(png|ico)$/i.test(path) ? value : value.toString("utf8").replace(/\r\n/g, "\n");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), expected, path + " is protected");
  }
}
const tabs = await (await fetch(debug + "/json")).json();
const blankTab = tabs.find(tab => tab.type === "page" && tab.url === "about:blank");
assert(blankTab, "Launch a blank tab in an isolated Chromium profile with remote debugging enabled.");
const socket = new WebSocket(blankTab.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let sequence = 0;
const commands = new Map();
socket.addEventListener("message", event => {
  const reply = JSON.parse(event.data);
  const pending = commands.get(reply.id);
  if (!pending) return;
  commands.delete(reply.id);
  if (reply.error) pending.reject(Error(reply.error.message));
  else pending.resolve(reply.result);
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    commands.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const response = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text);
  return response.result.value;
}

async function waitFor(expression) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate(expression)) return;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  throw Error("Timed out waiting for " + expression);
}

async function checkScreenshot(relativePath, width) {
  const { cssContentSize } = await send("Page.getLayoutMetrics");
  const { data } = await send("Page.captureScreenshot", {
    format: "png", captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height: Math.ceil(cssContentSize.height), scale: 1 },
  });
  const png = Buffer.from(data, "base64");
  const path = fileURLToPath(new URL(relativePath, designReference));
  if (update) await writeFile(path, png);
  else assert(png.equals(await readFile(path)), relativePath + " screenshot changed");
}

async function checkRegistration() {
  for (const [width, height] of registrationSizes) {
    const label = "signup-" + width + "x" + height;
    const url = origin + "/signup?visual=" + label;
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url });
    await waitFor(`location.href === ${JSON.stringify(url)} &&
      performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd > 0 &&
      !!document.querySelector(".register-page [data-register-form]")`);
    if (width >= 1000) await waitFor('document.querySelector(".register-sedan").naturalWidth > 0');
    const metrics = await evaluate(`(() => {
      const form = document.querySelector("[data-register-form]");
      const card = document.querySelector(".register-card");
      const blank = [...form.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"])')].every(field => !field.value);
      return {
        fits: document.documentElement.scrollWidth <= innerWidth && card.getBoundingClientRect().right <= innerWidth,
        noDesktopScroll: innerWidth < 1000 || document.documentElement.scrollHeight <= innerHeight + 1,
        isolated: !document.querySelector(".workspace-shell, .workspace-header, .workspace-sidebar, link[href*='workspace-shell.css']"),
        blank,
        unchecked: !form.elements.terms.checked,
        unmet: form.querySelectorAll("[data-met]").length === 0,
        csrf: !!form.elements.csrf.value,
        stacked: form.elements.password.getBoundingClientRect().top < form.elements.confirm.getBoundingClientRect().top,
      };
    })()`);
    assert.deepEqual(metrics, {
      fits: true, noDesktopScroll: true, isolated: true, blank: true, unchecked: true, unmet: true, csrf: true,
      stacked: width <= 768,
    }, label);
    if (visual) await checkScreenshot("register/" + label + ".png", width);
    console.log("Passed", label);
  }
}
try {
  for (const [name, route, title] of portals) {
    for (const [width, height] of dimensions) {
      const label = name + "-" + width + "x" + height;
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
      const url = origin + route + "?visual=" + label;
      await send("Page.navigate", { url });
      await waitFor(`location.href === ${JSON.stringify(url)} && document.readyState === "complete" &&
        document.querySelector(".login-card h1")?.textContent.trim() === ${JSON.stringify(title)} &&
        !!document.querySelector(".login-card form [name=csrf]")`);
      const metrics = await evaluate(`(async () => {
        await document.fonts.ready;
        const root = document.querySelector(".login-shell");
        const card = document.querySelector(".login-card");
        const form = card.querySelector("form");
        const image = document.querySelector(".hero-sedan");
        const visible = element => {
          const bounds = element.getBoundingClientRect();
          return bounds.top >= 0 && bounds.left >= 0 && bounds.right <= innerWidth && bounds.width > 0;
        };
        return {
          fits: document.documentElement.scrollWidth <= innerWidth && root.scrollWidth <= root.clientWidth,
          navigationFits: visible(root.querySelector(".brand")) && visible(root.querySelector(".auth-corner-btn, .login-secondary")),
          cardFits: card.getBoundingClientRect().right <= innerWidth && form.scrollWidth <= form.clientWidth,
          artwork: ["", "::after"].some(pseudo => getComputedStyle(document.querySelector(".executive-artwork"), pseudo || null).backgroundImage.includes("auth-")),
          sedan: !image || innerWidth < 900 || (image.complete && image.naturalWidth > 0),
          isolated: !document.querySelector(".workspace-shell, .workspace-header, .workspace-sidebar") &&
            !document.querySelector('link[href*="workspace-shell.css"]'),
          blank: !form.elements.identifier.value && !form.elements.password.value,
          csrf: !!form.elements.csrf.value,
          remember: !!form.elements.remember,
        };
      })()`);
      assert.deepEqual(metrics, { fits: true, navigationFits: true, cardFits: true, artwork: true, sedan: true, isolated: true, blank: true, csrf: true, remember: name === "user" }, label);
      if (visual && capture.includes(width)) await checkScreenshot("login/baselines/" + label + ".png", width);
      const toggle = 'document.querySelector(".pw-toggle")';
      await evaluate(toggle + ".click()");
      await waitFor('document.querySelector("[name=password]").type === "text"');
      await evaluate(toggle + ".click()");
      await waitFor('document.querySelector("[name=password]").type === "password"');
      console.log("Passed", label);
    }
  }
  await checkRegistration();
} finally {
  socket.close();
}
