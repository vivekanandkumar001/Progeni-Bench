/*
 * workbench.js — Shared Pro Workbench shell & accessible custom dropdowns
 * Used across all 122 tools (Core 32, Image 42 + Studio, Audio 48 + Studio)
 * to deliver the unified /tools/labels/ desktop studio experience.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ProWorkbench = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CHEVRON_SVG = '<svg class="st-select-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  const openSelectControls = new Set();
  let selectDocBound = false;
  let activeObserver = null;
  let workspaceObservers = [];

  function closeAllSelects(except) {
    openSelectControls.forEach(c => { if (c !== except) c.close(); });
  }

  function bindGlobalSelectEvents() {
    if (selectDocBound || typeof document === "undefined") return;
    selectDocBound = true;
    document.addEventListener("pointerdown", e => {
      openSelectControls.forEach(c => { if (!c.wrap.contains(e.target)) c.close(); });
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") closeAllSelects();
    });
    window.addEventListener("scroll", () => closeAllSelects(), true);
  }

  function enhanceSelects(scope) {
    if (typeof document === "undefined") return;
    bindGlobalSelectEvents();
    const container = scope || document;
    const selects = Array.from(container.querySelectorAll("select"));
    selects.forEach(native => {
      if (!native || native.classList.contains("st-select-native") || native.dataset.selectSkip === "1") return;
      if ((native.closest(".lbl-studio") && !native.closest(".cmp-studio")) || native.closest(".sticker-studio")) return;

      const wrap = document.createElement("span");
      const isCompact = native.dataset.selectSize === "sm" || !!native.closest(".controls, .pg-field, .pdfpm-insert-bar, .sub-controls");
      wrap.className = "st-select" + (isCompact ? " st-select--sm" : "") + (native.dataset.selectGrow === "1" ? " st-select--grow" : "");
      if (native.disabled) wrap.classList.add("st-select-disabled");
      native.classList.add("st-select-native");
      native.tabIndex = -1;
      native.setAttribute("aria-hidden", "true");
      native.parentNode.insertBefore(wrap, native);
      wrap.appendChild(native);

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "st-select-trigger";
      trigger.setAttribute("aria-haspopup", "listbox");
      trigger.setAttribute("aria-expanded", "false");
      if (native.getAttribute("aria-label")) trigger.setAttribute("aria-label", native.getAttribute("aria-label"));
      const valueSpan = document.createElement("span");
      valueSpan.className = "st-select-value";
      trigger.appendChild(valueSpan);
      trigger.insertAdjacentHTML("beforeend", CHEVRON_SVG);

      const panel = document.createElement("div");
      panel.className = "st-select-panel";
      panel.setAttribute("role", "listbox");
      panel.hidden = true;

      wrap.appendChild(trigger);
      wrap.appendChild(panel);

      let activeIndex = 0;

      const buildOptions = () => {
        panel.innerHTML = "";
        const opts = Array.from(native.options);
        opts.forEach((opt, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "st-select-option" + (opt.value === native.value ? " is-selected" : "");
          btn.setAttribute("role", "option");
          btn.setAttribute("aria-selected", String(opt.value === native.value));
          btn.dataset.val = opt.value;
          btn.dataset.idx = String(i);
          if (opt.disabled) btn.disabled = true;

          const textWrap = document.createElement("span");
          textWrap.className = "st-select-option-body";
          const main = document.createElement("span");
          main.className = "st-select-option-title";
          main.textContent = opt.textContent;
          textWrap.appendChild(main);
          btn.appendChild(textWrap);

          btn.addEventListener("click", () => {
            if (opt.disabled) return;
            const changed = native.value !== opt.value;
            native.value = opt.value;
            sync();
            close();
            trigger.focus();
            if (changed) {
              native.dispatchEvent(new Event("input", { bubbles: true }));
              native.dispatchEvent(new Event("change", { bubbles: true }));
            }
          });
          panel.appendChild(btn);
        });
      };

      const sync = () => {
        const opts = Array.from(native.options);
        const sel = opts.find(o => o.value === native.value) || opts[native.selectedIndex] || opts[0];
        valueSpan.textContent = sel ? sel.textContent : "";
        wrap.classList.toggle("st-select-disabled", !!native.disabled);
        trigger.disabled = !!native.disabled;
        buildOptions();
      };

      const optionButtons = () => Array.from(panel.querySelectorAll(".st-select-option:not(:disabled)"));

      const setActive = idx => {
        const buttons = optionButtons();
        if (!buttons.length) return;
        activeIndex = (idx + buttons.length) % buttons.length;
        buttons.forEach((b, i) => b.classList.toggle("is-active", i === activeIndex));
        buttons[activeIndex].scrollIntoView({ block: "nearest" });
      };

      const open = () => {
        if (native.disabled) return;
        closeAllSelects(ctrl);
        buildOptions();
        panel.hidden = false;
        wrap.classList.add("open");
        const rect = trigger.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        wrap.classList.toggle("open-up", spaceBelow < 220 && spaceAbove > spaceBelow);
        panel.classList.toggle("st-select-panel--right", isCompact && rect.left + 210 > window.innerWidth - 16);
        trigger.setAttribute("aria-expanded", "true");
        openSelectControls.add(ctrl);
        const buttons = optionButtons();
        const selectedIdx = Math.max(0, buttons.findIndex(b => b.classList.contains("is-selected")));
        setActive(selectedIdx);
      };

      const close = () => {
        if (panel.hidden) return;
        panel.hidden = true;
        wrap.classList.remove("open", "open-up");
        trigger.setAttribute("aria-expanded", "false");
        openSelectControls.delete(ctrl);
      };

      const ctrl = { wrap, close };

      trigger.addEventListener("click", () => (panel.hidden ? open() : close()));
      trigger.addEventListener("keydown", e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (panel.hidden) open();
          setActive(activeIndex + (e.key === "ArrowDown" ? 1 : -1));
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (panel.hidden) { open(); return; }
          const btn = optionButtons()[activeIndex];
          if (btn) btn.click();
        } else if (e.key === "Escape") {
          if (!panel.hidden) { e.preventDefault(); close(); }
        } else if (e.key === "Tab") {
          close();
        }
      });
      panel.addEventListener("keydown", e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setActive(activeIndex + (e.key === "ArrowDown" ? 1 : -1)); }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const btn = optionButtons()[activeIndex]; if (btn) btn.click(); }
        else if (e.key === "Escape") { e.preventDefault(); close(); trigger.focus(); }
        else if (e.key === "Tab") { close(); }
      });

      native.addEventListener("change", sync);
      native.addEventListener("st-sync", sync);
      new MutationObserver(sync).observe(native, { childList: true, subtree: true, attributes: true, attributeFilter: ["selected", "disabled"] });
      sync();
    });
  }

  function ensureCss() {
    if (typeof document === "undefined") return;
    if (!document.querySelector('link[href^="/tool-page-pro.css"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "/tool-page-pro.css";
      document.head.appendChild(link);
    }
  }

  function cleanupObservers() {
    if (activeObserver) { activeObserver.disconnect(); activeObserver = null; }
    workspaceObservers.forEach(o => o.disconnect());
    workspaceObservers = [];
  }

  function clearShellDom() {
    if (typeof document === "undefined") return;
    document.querySelectorAll("#wb-topbar, #wb-guide-drawer, #wb-retention").forEach(el => el.remove());
  }

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ------------------------------------------------------------------
   * Privacy-first retention: recent tools + next-action links.
   * All state lives in localStorage under one versioned key. Nothing is
   * sent over the network, and only public tool metadata is stored:
   * { slug, name, href, ts } - never file names, contents or user data.
   * ------------------------------------------------------------------ */
  const RECENT_TOOLS_KEY = "bench:recent-tools:v1";
  const RECENT_TOOLS_MAX = 8;
  const NEXT_ACTIONS_MAX = 2;

  // localStorage throws in some privacy modes; a null store disables the
  // module silently instead of surfacing an error to the visitor.
  function toolStorage() {
    try {
      if (typeof localStorage === "undefined" || !localStorage) return null;
      return localStorage;
    } catch (e) {
      return null;
    }
  }

  function isToolPath(href) {
    return typeof href === "string" && /^\/(tools|image|audio)\/[a-z0-9][a-z0-9-]*\/$/.test(href);
  }

  function readRecentTools() {
    const store = toolStorage();
    if (!store) return [];
    let raw;
    try { raw = JSON.parse(store.getItem(RECENT_TOOLS_KEY) || "[]"); } catch (e) { return []; }
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    raw.forEach(item => {
      if (out.length >= RECENT_TOOLS_MAX || !item || typeof item !== "object") return;
      const href = typeof item.href === "string" ? item.href : "";
      const slug = typeof item.slug === "string" ? item.slug.slice(0, 80) : "";
      const name = typeof item.name === "string" ? item.name.slice(0, 80) : "";
      if (!slug || !name || !isToolPath(href) || seen.has(href)) return;
      seen.add(href);
      out.push({ slug, name, href, ts: Number(item.ts) || 0 });
    });
    return out;
  }

  function writeRecentTools(list) {
    const store = toolStorage();
    if (!store) return false;
    try {
      store.setItem(RECENT_TOOLS_KEY, JSON.stringify(list.slice(0, RECENT_TOOLS_MAX)));
      return true;
    } catch (e) {
      return false;
    }
  }

  function rememberRecentTool(tool) {
    if (!tool || !tool.slug || !tool.name || !isToolPath(tool.href)) return;
    const next = readRecentTools().filter(item => item.href !== tool.href);
    next.unshift({ slug: tool.slug, name: tool.name, href: tool.href, ts: Date.now() });
    writeRecentTools(next);
  }

  // Registry lookup: core tools from SiteConfig, image/audio tools from their
  // own configs. Toolkit entries are limited to implemented/experimental so
  // deferred or unavailable pages are never tracked or suggested.
  function toolCatalog(kind) {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (kind === "tools") {
      const cfg = g.SiteConfig;
      const list = cfg && Array.isArray(cfg.TOOLS) ? cfg.TOOLS : [];
      return list
        .filter(t => t && t.id && t.name)
        .map(t => ({ slug: t.id, name: t.name, href: "/tools/" + t.id + "/", category: t.cat || "", categoryName: t.cat || "" }));
    }
    const cfg = kind === "image" ? g.ImageToolConfig : kind === "audio" ? g.AudioToolConfig : null;
    if (!cfg) return [];
    const list = Array.isArray(cfg.TOOLS) ? cfg.TOOLS : [];
    const cats = Array.isArray(cfg.CATEGORIES) ? cfg.CATEGORIES : [];
    const catName = id => {
      const cat = cats.find(c => c && c.id === id);
      return cat && cat.name ? cat.name : (id || "");
    };
    return list
      .filter(t => t && (t.status === "implemented" || t.status === "experimental"))
      .map(t => ({
        slug: t.slug || t.id,
        name: t.name,
        href: "/" + kind + "/" + (t.slug || t.id) + "/",
        category: t.category || "",
        categoryName: catName(t.category)
      }))
      .filter(t => t.slug && t.name);
  }

  function currentTool() {
    if (typeof location === "undefined" || !location) return null;
    const match = String(location.pathname || "").match(/^\/(tools|image|audio)\/([^/]+)\/?$/);
    if (!match) return null;
    const kind = match[1];
    const slug = match[2];
    const entry = toolCatalog(kind).find(t => t.slug === slug);
    if (!entry) return null;
    return {
      slug: entry.slug,
      name: entry.name,
      href: "/" + kind + "/" + entry.slug + "/",
      kind,
      category: entry.category,
      categoryName: entry.categoryName
    };
  }

  function nextActionTools(tool) {
    if (!tool) return [];
    const catalog = toolCatalog(tool.kind);
    const picked = [];
    const seen = new Set([tool.href]);
    const push = entry => {
      if (!entry || picked.length >= NEXT_ACTIONS_MAX || seen.has(entry.href)) return;
      seen.add(entry.href);
      picked.push(entry);
    };
    catalog.filter(entry => entry.category === tool.category).forEach(push);
    // Fill up to 2 from the same toolkit when the category is very small.
    catalog.forEach(push);
    return picked;
  }

  function renderRetention(app) {
    if (!app) return;
    const tool = currentTool();
    if (!tool) return; // only implemented tool pages are tracked
    const toolBox = app.querySelector(".toolbox, #itk-form, #atk-form, .atk-studio, .itk-grid, .tk-studio-shell");
    if (!toolBox || !toolBox.children.length) return;
    rememberRecentTool(tool);

    const next = nextActionTools(tool);
    const nextHrefs = new Set(next.map(t => t.href));
    const recent = readRecentTools().filter(t => t.href !== tool.href && !nextHrefs.has(t.href));
    if (!recent.length && !next.length) return;

    const nav = document.createElement("nav");
    nav.className = "wb-retention";
    nav.id = "wb-retention";
    nav.setAttribute("aria-label", tool.categoryName ? "Tool shortcuts for " + tool.categoryName : "Tool shortcuts");
    nav.innerHTML =
      '<div class="wb-retention-group"' + (recent.length ? "" : " hidden") + ">" +
        '<span class="wb-retention-label" id="wb-recent-label">Recent tools</span>' +
        '<ul class="wb-retention-list" aria-labelledby="wb-recent-label">' +
          recent.map(t => '<li><a class="wb-retention-chip" href="' + escHtml(t.href) + '">' + escHtml(t.name) + "</a></li>").join("") +
        "</ul>" +
      "</div>" +
      '<div class="wb-retention-group wb-retention-group--next"' + (next.length ? "" : " hidden") + ">" +
        '<span class="wb-retention-label" id="wb-next-label">Next action</span>' +
        '<ul class="wb-retention-list" aria-labelledby="wb-next-label">' +
          next.map(t => '<li><a class="wb-retention-chip wb-retention-chip--next" href="' + escHtml(t.href) + '">' + escHtml(t.name) + '<span class="wb-retention-arrow" aria-hidden="true">&rarr;</span></a></li>').join("") +
        "</ul>" +
      "</div>";

    const topbar = app.querySelector("#wb-topbar");
    if (topbar && topbar.parentNode === app) app.insertBefore(nav, topbar.nextSibling);
    else app.insertBefore(nav, app.firstChild);
  }

  function arrangeWorkspace(app) {
    if (!app) return;

    // 1. Standard core non-studio workspaces (csv-date, csv-splitter, bookmark, vcard, etc.)
    const ws = app.querySelector(
      ".chap-workspace, .cd-workspace, .tt-workspace, .cal-workspace, .sv-workspace, " +
      ".bm-workspace, .vc-workspace, .cs-workspace, .pg-workspace, .vz-workspace"
    );
    if (ws && !ws.classList.contains("wb-workspace")) {
      ws.classList.add("wb-workspace");
      const grid = ws.querySelector(".chap-grid, .cd-grid, .tt-grid, .cal-grid, .sv-setup-grid, .bm-grid, .vc-grid, .cs-grid, .pg-grid, .vz-grid");
      const leftPanel = ws.querySelector(".chap-input, .cd-input, .tt-input, .cal-input, .sv-input, .bm-input, .vc-input, .cs-input, .pg-input, .vz-setup");
      if (leftPanel) leftPanel.classList.add("wb-ws-left");

      const stage = document.createElement("div");
      stage.className = "wb-ws-right";

      const moveToStage = el => {
        if (!el || el === leftPanel || stage.contains(el)) return;
        stage.appendChild(el);
      };

      if (grid) {
        Array.from(grid.children).forEach(ch => { if (ch !== leftPanel) moveToStage(ch); });
      }
      Array.from(ws.children).forEach(ch => {
        if (ch !== grid && ch !== leftPanel && ch !== stage) moveToStage(ch);
      });
      if (leftPanel && leftPanel.parentNode !== ws) ws.insertBefore(leftPanel, ws.firstChild);
      if (grid) grid.remove();
      ws.appendChild(stage);

      const mo = new MutationObserver(() => {
        Array.from(ws.children).forEach(ch => {
          if (ch !== leftPanel && ch !== stage) {
            if (ch.id === "result" || ch.classList.contains("notice") || ch.classList.contains("warn")) {
              stage.insertBefore(ch, stage.firstChild);
            } else {
              stage.appendChild(ch);
            }
          }
        });
        enhanceSelects(app);
      });
      mo.observe(ws, { childList: true });
      workspaceObservers.push(mo);
    }

    // 2. Studio-backed tools inside #tool (e.g. sticker-sheet, pattern, sheet, image, photobatch, album, media)
    const studioEl = app.querySelector("#studio, #patternstudio, #sheetstudio, #imagestudio, #photobatch, #albumstudio, #mediastudio, #subtitleapp");
    if (studioEl) {
      const box = studioEl.closest(".toolbox");
      if (box) box.classList.add("wb-studio-toolbox");
      const drop = app.querySelector("#drop");
      const controls = studioEl.querySelector(".studio-controls");
      if (drop && controls && !controls.contains(drop) && !drop.dataset.wbDocked) {
        drop.dataset.wbDocked = "1";
        controls.insertBefore(drop, controls.firstChild);
      }
      // Subtle studio-side wrap for sticker-sheet / pattern / sheet studios
      const canvasGrid = studioEl.querySelector(".studio-preview");
      if (canvasGrid && !studioEl.classList.contains("wb-three-col")) {
        studioEl.classList.add("wb-three-col");
      }
    }

    enhanceSelects(app);
  }

  function mount(opts) {
    if (typeof document === "undefined") return;
    opts = opts || {};
    const app = document.getElementById("app");
    if (!app) return;

    // LabelStudio owns its bespoke workbench shell. Other studios also carry
    // the generic .lbl-studio layout class, so scope this to the labels route.
    if (/^\/tools\/labels\/?$/.test(location.pathname) && app.querySelector(".lbl-studio")) {
      document.body.classList.add("pro-tool-page", "pro-workbench");
      ensureCss();
      return;
    }

    cleanupObservers();
    clearShellDom();
    document.body.classList.add("pro-tool-page", "pro-workbench", "pro-workbench-tool");
    ensureCss();

    const title = opts.title || "Bench Tool";
    const badge = opts.badge || "Zero uploads";
    const chipText = opts.chipText || "";
    const backHref = opts.backHref || "/";
    const backLabel = opts.backLabel || "All tools";

    const guideNodes = [];
    ["#quick-answer", ".quick-answer", "#tool-details", ".related-tools", ".itk-seo", ".tk-seo", ".seo-section"].forEach(sel => {
      app.querySelectorAll(sel).forEach(node => {
        if (!guideNodes.includes(node)) guideNodes.push(node);
      });
    });

    const hasFile = !!app.querySelector('input[type="file"]');

    const topbar = document.createElement("div");
    topbar.className = "lbl-topbar wb-topbar";
    topbar.id = "wb-topbar";
    topbar.innerHTML =
      '<div class="lbl-topbar-left">' +
        '<div class="lbl-brand-pill">' +
          '<span class="lbl-brand-title">' + escHtml(title) + "</span>" +
          '<span class="lbl-brand-badge">' + escHtml(badge) + "</span>" +
        "</div>" +
        (hasFile
          ? '<button type="button" class="btn secondary btn-sm lbl-import-btn" id="wb-import-btn">' +
              '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>' +
              "<span>Import File</span></button>"
          : "") +
      "</div>" +
      '<div class="lbl-topbar-center">' +
        (chipText ? '<span class="lbl-sheet-pill">' + escHtml(chipText) + "</span>" : "") +
      "</div>" +
      '<div class="lbl-topbar-right">' +
        '<a class="btn secondary btn-sm wb-back-link" href="' + escHtml(backHref) + '">' + escHtml(backLabel) + "</a>" +
        (guideNodes.length
          ? '<button type="button" class="btn secondary btn-sm" id="wb-guide-btn" aria-expanded="false" aria-controls="wb-guide-drawer">? Guide</button>'
          : "") +
      "</div>";

    app.insertBefore(topbar, app.firstChild);

    if (hasFile) {
      const imp = topbar.querySelector("#wb-import-btn");
      if (imp) {
        imp.addEventListener("click", () => {
          const inp = app.querySelector("#file, #itk-file, #atk-file, #studio-file, #pdfpm-file, #pat-file, #shs-file, #ims-file, input[type='file']");
          if (inp) inp.click();
        });
      }
    }

    renderRetention(app);

    if (guideNodes.length) {
      const drawer = document.createElement("div");
      drawer.className = "wb-guide-drawer";
      drawer.id = "wb-guide-drawer";
      drawer.setAttribute("role", "dialog");
      drawer.setAttribute("aria-label", title + " guide and FAQ");
      drawer.setAttribute("aria-hidden", "true");
      drawer.innerHTML =
        '<div class="lbl-guide-panel wb-guide-panel">' +
          '<div class="lbl-guide-head">' +
            "<strong>" + escHtml(title) + " — Guide &amp; FAQ</strong>" +
            '<button type="button" class="st-icon-btn" id="wb-guide-close" aria-label="Close guide">✕</button>' +
          "</div>" +
          '<div class="lbl-guide-body" id="wb-guide-body"></div>' +
        "</div>";
      const body = drawer.querySelector("#wb-guide-body");
      guideNodes.forEach(n => body.appendChild(n));
      app.appendChild(drawer);

      const guideBtn = topbar.querySelector("#wb-guide-btn");
      const closeBtn = drawer.querySelector("#wb-guide-close");
      const setOpen = open => {
        drawer.classList.toggle("is-open", open);
        drawer.setAttribute("aria-hidden", String(!open));
        if (guideBtn) guideBtn.setAttribute("aria-expanded", String(open));
      };
      if (guideBtn) guideBtn.addEventListener("click", () => setOpen(!drawer.classList.contains("is-open")));
      if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
      drawer.addEventListener("click", e => { if (e.target === drawer) setOpen(false); });
    }

    arrangeWorkspace(app);

    let pending = false;
    activeObserver = new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        arrangeWorkspace(app);
      });
    });
    activeObserver.observe(app, { childList: true, subtree: true });
  }

  function unmount() {
    cleanupObservers();
    clearShellDom();
    closeAllSelects();
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.remove("pro-tool-page", "pro-workbench", "pro-workbench-tool");
    }
  }

  // Safety net: on tool pages the shell must mount even if the app router
  // skipped it (it did for pre-rendered core tool pages). Guarded against
  // double-mounting and against the labels page, which has its own shell.
  let autoMountAttempts = 0;
  function autoMount() {
    if (typeof document === "undefined" || typeof location === "undefined") return;
    if (document.getElementById("wb-topbar")) return;
    if (!/^\/(tools|image|audio)\/[^/]+\/?$/.test(location.pathname)) return;
    if (/^\/tools\/labels\/?$/.test(location.pathname)) return;
    const appEl = document.getElementById("app");
    if (!appEl || !appEl.querySelector(".toolbox, #itk-form, #atk, #atk-form, .tk-studio-shell")) {
      // Lazy image/audio toolkits build their workspace after this script runs.
      if (autoMountAttempts++ < 100) setTimeout(autoMount, 400);
      return;
    }
    const match = location.pathname.match(/^\/(tools|image|audio)\/([^/]+)\/?$/);
    const kind = match[1], slug = match[2];
    let name = slug, cat = "";
    try {
      if (kind === "tools" && typeof SiteConfig !== "undefined") {
        const entry = SiteConfig.TOOLS.find(x => x.id === slug);
        if (entry) { name = entry.name; cat = entry.cat || ""; }
      } else {
        const cfg = kind === "image"
          ? (typeof ImageToolConfig !== "undefined" ? ImageToolConfig : null)
          : (typeof AudioToolConfig !== "undefined" ? AudioToolConfig : null);
        const entry = cfg && cfg.TOOLS.find(x => (x.slug || x.id) === slug);
        if (entry) { name = entry.name; cat = entry.category || ""; }
      }
    } catch (e) {}
    try {
      mount({ title: name, badge: "Zero uploads", chipText: cat, backHref: "/", backLabel: "All tools" });
    } catch (e) {
      if (autoMountAttempts++ < 100) setTimeout(autoMount, 500);
      else { try { document.documentElement.setAttribute("data-wb-mount-error", String(e && e.message || e)); } catch (_) {} }
    }
  }
  let shellWatchTimer = 0;
  function watchShell() {
    if (typeof MutationObserver === "undefined") return;
    const appEl = document.getElementById("app");
    if (!appEl) return;
    const observer = new MutationObserver(() => {
      if (shellWatchTimer) return;
      shellWatchTimer = setTimeout(() => {
        shellWatchTimer = 0;
        if (!document.getElementById("wb-topbar")) {
          autoMountAttempts = 0;
          autoMount();
        }
      }, 600);
    });
    observer.observe(appEl, { childList: true, subtree: true });
  }
  if (typeof document !== "undefined") {
    // Run immediately: scripts load at the end of <body>, so #app already
    // exists. autoMount retries itself while lazy toolkits build their DOM.
    autoMount();
    // Lazy toolkits re-render #app after mounting, which can wipe the shell.
    // Watch for that and mount again instead of losing it silently.
    watchShell();
  }

  return { mount, unmount, enhanceSelects };
});
