/*
 * PageTranslate - zero-cost, on-device page translation.
 *
 * Uses Chrome's built-in Translator API (window.Translator) so text never
 * leaves the device. Dependency-free classic script: no build step, no imports.
 *
 * ── Integration (src/core/app.js) ─────────────────────────────────────────
 * 1. Load this file before app.js (or at least before the first call):
 *      <script src="/src/core/page-translate.js"></script>
 * 2. After the page content has been rendered, call:
 *      if (window.PageTranslate) window.PageTranslate.enhance();
 *    or target a specific container:
 *      window.PageTranslate.enhance(document.getElementById("app"));
 * 3. It is idempotent: a second call on the same container returns the first
 *    controller ({ bar, root, destroy }) instead of adding another bar.
 * 4. Browsers without window.Translator render nothing and enhance() returns
 *    null, so no feature detection is needed on the caller side.
 *
 * ── Opting content out ────────────────────────────────────────────────────
 * Add [data-no-translate] or translate="no" to any element whose subtree must
 * stay untouched. The bar itself is excluded automatically.
 *
 * ── CSS class names ──────────────────────────────────────────────────────
 * .pt-bar      wrapper for label + select + buttons + status
 * .pt-select   the language <select>
 * .pt-status   live status line ("Preparing Hindi... 40%")
 *
 * Suggested minimal CSS (optional, the module works unstyled):
 *
 * .pt-bar {
 *   display: flex; flex-wrap: wrap; align-items: center; gap: .5rem;
 *   margin: .75rem 0; font-size: .9rem;
 * }
 * .pt-bar label { font-weight: 600; }
 * .pt-select {
 *   padding: .35rem .5rem; border: 1px solid #c9c9c9; border-radius: 6px;
 *   background: #fff; color: inherit; font: inherit;
 * }
 * .pt-bar button {
 *   padding: .35rem .7rem; border: 1px solid #c9c9c9; border-radius: 6px;
 *   background: #f6f6f6; color: inherit; font: inherit; cursor: pointer;
 * }
 * .pt-bar button:disabled { opacity: .55; cursor: default; }
 * .pt-status {
 *   flex-basis: 100%; min-height: 1.1em; color: #666; font-size: .85rem;
 * }
 * .pt-status[data-state="error"] { color: #b42318; }
 */
(function () {
  "use strict";

  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.PageTranslate && typeof window.PageTranslate.enhance === "function") return;

  var MAX_NODES = 2000;
  var MAX_CHUNK = 3000;
  var YIELD_EVERY = 8;
  var CTRL_PROP = "__pageTranslateController";
  var HTML_NS = "http://www.w3.org/1999/xhtml";

  var RTL_LANGS = { ar: 1, he: 1, ur: 1, fa: 1 };

  var SKIP_TAGS = {
    SCRIPT: 1,
    STYLE: 1,
    CODE: 1,
    PRE: 1,
    TEXTAREA: 1,
    INPUT: 1,
    SELECT: 1,
    OPTION: 1,
    NOSCRIPT: 1,
    TEMPLATE: 1
  };
  var SKIP_SELECTOR = "[data-no-translate],[translate='no'],[contenteditable]:not([contenteditable='false'])";

  var LANGS = [
    { code: "en", name: "English", native: "English" },
    { code: "hi", name: "Hindi", native: "हिन्दी" },
    { code: "mr", name: "Marathi", native: "मराठी" },
    { code: "bn", name: "Bengali", native: "বাংলা" },
    { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
    { code: "ta", name: "Tamil", native: "தமிழ்" },
    { code: "te", name: "Telugu", native: "తెలుగు" },
    { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
    { code: "ml", name: "Malayalam", native: "മലയാളം" },
    { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
    { code: "ur", name: "Urdu", native: "اردو" },
    { code: "ne", name: "Nepali", native: "नेपाली" },
    { code: "si", name: "Sinhala", native: "සිංහල" },
    { code: "es", name: "Spanish", native: "Español" },
    { code: "fr", name: "French", native: "Français" },
    { code: "de", name: "German", native: "Deutsch" },
    { code: "it", name: "Italian", native: "Italiano" },
    { code: "pt", name: "Portuguese", native: "Português" },
    { code: "nl", name: "Dutch", native: "Nederlands" },
    { code: "ru", name: "Russian", native: "Русский" },
    { code: "uk", name: "Ukrainian", native: "Українська" },
    { code: "pl", name: "Polish", native: "Polski" },
    { code: "cs", name: "Czech", native: "Čeština" },
    { code: "sk", name: "Slovak", native: "Slovenčina" },
    { code: "hu", name: "Hungarian", native: "Magyar" },
    { code: "ro", name: "Romanian", native: "Română" },
    { code: "bg", name: "Bulgarian", native: "Български" },
    { code: "el", name: "Greek", native: "Ελληνικά" },
    { code: "tr", name: "Turkish", native: "Türkçe" },
    { code: "ar", name: "Arabic", native: "العربية" },
    { code: "he", name: "Hebrew", native: "עברית" },
    { code: "fa", name: "Persian", native: "فارسی" },
    { code: "ja", name: "Japanese", native: "日本語" },
    { code: "ko", name: "Korean", native: "한국어" },
    { code: "zh", name: "Chinese (Simplified)", native: "简体中文" },
    { code: "zh-Hant", name: "Chinese (Traditional)", native: "繁體中文" },
    { code: "vi", name: "Vietnamese", native: "Tiếng Việt" },
    { code: "th", name: "Thai", native: "ไทย" },
    { code: "id", name: "Indonesian", native: "Bahasa Indonesia" },
    { code: "ms", name: "Malay", native: "Bahasa Melayu" },
    { code: "fil", name: "Filipino", native: "Filipino" },
    { code: "sw", name: "Swahili", native: "Kiswahili" },
    { code: "da", name: "Danish", native: "Dansk" },
    { code: "sv", name: "Swedish", native: "Svenska" },
    { code: "nb", name: "Norwegian", native: "Norsk" },
    { code: "fi", name: "Finnish", native: "Suomi" },
    { code: "ca", name: "Catalan", native: "Català" },
    { code: "hr", name: "Croatian", native: "Hrvatski" },
    { code: "af", name: "Afrikaans", native: "Afrikaans" }
  ];

  var translatorCache = { key: "", translator: null };
  var uid = 0;

  function baseLang(code) {
    return String(code || "").split("-")[0].toLowerCase();
  }

  function langInfo(code) {
    var wanted = String(code || "").toLowerCase();
    if (!wanted) return null;
    var i;
    for (i = 0; i < LANGS.length; i++) {
      if (LANGS[i].code.toLowerCase() === wanted) return LANGS[i];
    }
    var base = baseLang(wanted);
    for (i = 0; i < LANGS.length; i++) {
      if (baseLang(LANGS[i].code) === base) return LANGS[i];
    }
    return null;
  }

  function langName(code) {
    var info = langInfo(code);
    return info ? info.name : String(code || "");
  }

  function chooseDefaultTarget() {
    var page = baseLang(document.documentElement.getAttribute("lang") || "en");
    var browser = baseLang(navigator.language || "");
    if (browser && browser !== page && langInfo(browser)) return browser;
    if (page !== "hi" && langInfo("hi")) return "hi";
    return page === "en" ? "es" : "en";
  }

  function setStatus(state, text, isError) {
    if (!state || !state.status) return;
    state.status.textContent = text || "";
    if (isError) state.status.setAttribute("data-state", "error");
    else state.status.removeAttribute("data-state");
  }

  function syncButtons(state) {
    if (!state || !state.bar) return;
    var canAct = !state.busy && !state.translated;
    state.select.disabled = !canAct;
    state.translateBtn.disabled = !canAct;
    state.restoreBtn.hidden = !(state.busy || state.translated);
    state.restoreBtn.disabled = !(state.busy || state.translated);
    state.bar.setAttribute("aria-busy", state.busy ? "true" : "false");
  }

  function yieldToUi() {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, 0);
    });
  }

  // Split long text on sentence/space boundaries so every Translator call stays
  // under MAX_CHUNK. Delimiters stay at the end of each chunk, so join("").
  function splitChunks(text, max) {
    var chunks = [];
    var rest = text;
    while (rest.length > max) {
      var slice = rest.slice(0, max);
      var cut = Math.max(
        slice.lastIndexOf(". "),
        slice.lastIndexOf("! "),
        slice.lastIndexOf("? "),
        slice.lastIndexOf("\n")
      );
      if (cut < max * 0.5) cut = slice.lastIndexOf(" ");
      if (cut < max * 0.3) cut = max;
      chunks.push(rest.slice(0, cut + 1));
      rest = rest.slice(cut + 1);
    }
    if (rest) chunks.push(rest);
    return chunks;
  }

  async function translateText(translator, text) {
    if (text.length <= MAX_CHUNK) return translator.translate(text);
    var chunks = splitChunks(text, MAX_CHUNK);
    var out = [];
    for (var i = 0; i < chunks.length; i++) {
      out.push(await translator.translate(chunks[i]));
    }
    return out.join("");
  }

  function collectTextNodes(root, bar) {
    var nodes = [];
    var showText = typeof NodeFilter !== "undefined" ? NodeFilter.SHOW_TEXT : 4;
    var walker;
    try {
      walker = document.createTreeWalker(root, showText, null, false);
    } catch (error) {
      return nodes;
    }

    // Cache visibility per element so a page with thousands of text nodes does
    // not recompute getComputedStyle for the same ancestors over and over.
    var styleCache = new Map();
    function visible(el) {
      var chain = [];
      var cur = el;
      var result = true;
      while (cur && cur.nodeType === 1) {
        if (styleCache.has(cur)) {
          result = styleCache.get(cur);
          break;
        }
        chain.push(cur);
        if (cur.hidden) {
          result = false;
          break;
        }
        var style = window.getComputedStyle(cur);
        if (!style || style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") {
          result = false;
          break;
        }
        cur = cur.parentElement;
      }
      for (var i = 0; i < chain.length; i++) styleCache.set(chain[i], result);
      return result;
    }

    var node;
    while ((node = walker.nextNode()) && nodes.length < MAX_NODES) {
      var parent = node.parentElement;
      if (!parent) continue;
      if (bar && bar.contains(parent)) continue;
      if (parent.namespaceURI && parent.namespaceURI !== HTML_NS) continue;
      var tag = parent.tagName ? parent.tagName.toUpperCase() : "";
      if (SKIP_TAGS[tag]) continue;
      if (parent.closest && parent.closest(SKIP_SELECTOR)) continue;
      var text = node.nodeValue || "";
      if (text.trim().length < 2) continue;
      if (!/[0-9A-Za-z\u00C0-\uFFFF]/.test(text)) continue;
      if (!visible(parent)) continue;
      nodes.push(node);
    }
    return nodes;
  }

  function applyDirection(state, lang) {
    if (!RTL_LANGS[baseLang(lang)]) return;
    state.dirBefore = state.root.getAttribute("dir");
    state.dirApplied = true;
    state.root.setAttribute("dir", "rtl");
  }

  function restoreDirection(state) {
    if (!state.dirApplied) return;
    if (state.dirBefore === null) state.root.removeAttribute("dir");
    else state.root.setAttribute("dir", state.dirBefore);
    state.dirApplied = false;
    state.dirBefore = null;
  }

  function restoreAll(state) {
    for (var i = 0; i < state.entries.length; i++) {
      try {
        state.entries[i].node.nodeValue = state.entries[i].text;
      } catch (error) {
        /* node may have been removed by the app; ignore */
      }
    }
    state.entries = [];
    state.translated = false;
    restoreDirection(state);
  }

  async function createTranslator(T, opts, targetLang, state) {
    var name = langName(targetLang);
    setStatus(state, "Preparing " + name + "…");

    var createOpts = {};
    for (var key in opts) {
      if (Object.prototype.hasOwnProperty.call(opts, key)) createOpts[key] = opts[key];
    }
    createOpts.monitor = function (monitor) {
      if (!monitor || typeof monitor.addEventListener !== "function") return;
      monitor.addEventListener("downloadprogress", function (event) {
        var loaded = typeof event.loaded === "number" ? event.loaded : 0;
        var pct = Math.max(0, Math.min(100, Math.round(loaded * 100)));
        setStatus(state, "Preparing " + name + "… " + pct + "%");
      });
    };

    try {
      return await T.create(createOpts);
    } catch (error) {
      if (typeof console !== "undefined" && console.warn) {
        console.warn("PageTranslate: could not create translator for", opts, error);
      }
      return null;
    }
  }

  async function getTranslator(state, targetLang) {
    var T = window.Translator;
    if (!T || typeof T.create !== "function") return null;

    if (translatorCache.translator && translatorCache.key === targetLang) {
      return translatorCache.translator;
    }
    if (translatorCache.translator && translatorCache.key !== targetLang) {
      try {
        if (typeof translatorCache.translator.destroy === "function") translatorCache.translator.destroy();
      } catch (error) {
        /* ignore cleanup errors */
      }
      translatorCache = { key: "", translator: null };
    }

    var pageLang = baseLang(document.documentElement.getAttribute("lang") || "");
    var candidates = [{ targetLanguage: targetLang }];
    if (pageLang && pageLang !== targetLang) {
      candidates.push({ sourceLanguage: pageLang, targetLanguage: targetLang });
    }
    if (pageLang !== "en" && targetLang !== "en") {
      candidates.push({ sourceLanguage: "en", targetLanguage: targetLang });
    }

    for (var i = 0; i < candidates.length; i++) {
      var opts = candidates[i];
      var availability = "available";
      if (typeof T.availability === "function") {
        try {
          availability = await T.availability(opts);
        } catch (error) {
          availability = "unavailable";
        }
      }
      // Older Chrome builds used "no"/"readily"/"after-download"; accept both.
      if (availability === "unavailable" || availability === "no") continue;

      var translator = await createTranslator(T, opts, targetLang, state);
      if (translator) {
        translatorCache = { key: targetLang, translator: translator };
        return translator;
      }
    }
    return null;
  }

  async function runTranslate(state) {
    if (state.busy) return;
    var target = state.select.value;
    state.busy = true;
    state.cancelRequested = false;
    syncButtons(state);
    setStatus(state, "Checking " + langName(target) + "…");

    try {
      var nodes = collectTextNodes(state.root, state.bar);
      if (!nodes.length) {
        setStatus(state, "Nothing to translate on this page.");
        return;
      }

      var translator = await getTranslator(state, target);
      if (state.cancelRequested) {
        setStatus(state, "Translation cancelled.");
        return;
      }
      if (!translator) {
        setStatus(state, "On-device translation to " + langName(target) + " is not available here.", true);
        return;
      }

      applyDirection(state, target);
      var cache = new Map();
      var total = nodes.length;

      for (var i = 0; i < total; i++) {
        if (state.cancelRequested) break;

        var node = nodes[i];
        var original = node.nodeValue || "";
        var lead = original.match(/^\s*/)[0];
        var trail = original.match(/\s*$/)[0];
        var core = original.slice(lead.length, original.length - trail.length);
        if (!core) continue;

        // Store the original before translating so restore works even after a
        // partial failure or a cancel mid-way.
        state.entries.push({ node: node, text: original });

        var translated;
        if (cache.has(core)) {
          translated = cache.get(core);
        } else {
          translated = await translateText(translator, core);
          cache.set(core, translated);
        }

        if (state.cancelRequested) break;
        if (translated && translated.trim()) {
          node.nodeValue = lead + translated + trail;
        }

        if ((i + 1) % 5 === 0 || i === total - 1) {
          setStatus(state, "Translating… " + (i + 1) + "/" + total);
        }
        if (i % YIELD_EVERY === 0) await yieldToUi();
      }

      if (state.cancelRequested) {
        restoreAll(state);
        setStatus(state, "Translation cancelled.");
      } else {
        state.translated = state.entries.length > 0;
        setStatus(state, state.translated
          ? "Translated to " + langName(target) + "."
          : "Nothing to translate on this page.");
      }
    } catch (error) {
      if (typeof console !== "undefined" && console.warn) {
        console.warn("PageTranslate: translation failed", error);
      }
      restoreAll(state);
      setStatus(state, "Translation failed. Please try again.", true);
    } finally {
      state.busy = false;
      state.cancelRequested = false;
      syncButtons(state);
    }
  }

  function enhance(container) {
    try {
      if (!window.Translator) return null;

      var target = container;
      if (!target) target = document.getElementById("app") || document.body;
      if (target === document) target = document.body;
      if (!target || target.nodeType !== 1) return null;
      if (target[CTRL_PROP]) return target[CTRL_PROP];

      var bar = document.createElement("div");
      bar.className = "pt-bar";
      bar.setAttribute("data-no-translate", "");

      var selectId = "pt-select-" + (++uid);

      var label = document.createElement("label");
      label.className = "pt-label";
      label.setAttribute("for", selectId);
      label.textContent = "Translate page";

      var select = document.createElement("select");
      select.className = "pt-select";
      select.id = selectId;
      for (var i = 0; i < LANGS.length; i++) {
        var lang = LANGS[i];
        var option = document.createElement("option");
        option.value = lang.code;
        option.textContent = lang.native && lang.native !== lang.name
          ? lang.name + " (" + lang.native + ")"
          : lang.name;
        select.appendChild(option);
      }
      select.value = chooseDefaultTarget();

      var translateBtn = document.createElement("button");
      translateBtn.type = "button";
      translateBtn.className = "pt-btn pt-translate";
      translateBtn.textContent = "Translate";

      var restoreBtn = document.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "pt-btn pt-restore";
      restoreBtn.textContent = "Show original";
      restoreBtn.hidden = true;

      var status = document.createElement("div");
      status.className = "pt-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");

      bar.appendChild(label);
      bar.appendChild(select);
      bar.appendChild(translateBtn);
      bar.appendChild(restoreBtn);
      bar.appendChild(status);

      var state = {
        root: target,
        bar: bar,
        select: select,
        translateBtn: translateBtn,
        restoreBtn: restoreBtn,
        status: status,
        entries: [],
        busy: false,
        translated: false,
        cancelRequested: false,
        dirApplied: false,
        dirBefore: null
      };

      translateBtn.addEventListener("click", function () {
        runTranslate(state).catch(function () {
          /* runTranslate handles its own errors; this is only a safety net */
        });
      });

      restoreBtn.addEventListener("click", function () {
        if (state.busy) {
          state.cancelRequested = true;
          restoreBtn.disabled = true;
          setStatus(state, "Stopping…");
          return;
        }
        restoreAll(state);
        setStatus(state, "");
        syncButtons(state);
      });

      select.addEventListener("change", function () {
        if (!state.busy && !state.translated) setStatus(state, "");
      });

      if (target === document.body) target.appendChild(bar);
      else target.insertBefore(bar, target.firstChild);

      var controller = {
        bar: bar,
        root: target,
        destroy: function () {
          if (state.busy) state.cancelRequested = true;
          else restoreAll(state);
          if (bar.parentNode) bar.parentNode.removeChild(bar);
          try {
            delete target[CTRL_PROP];
          } catch (error) {
            target[CTRL_PROP] = null;
          }
        }
      };

      target[CTRL_PROP] = controller;
      syncButtons(state);
      return controller;
    } catch (error) {
      if (typeof console !== "undefined" && console.warn) {
        console.warn("PageTranslate: enhance failed", error);
      }
      return null;
    }
  }

  window.PageTranslate = { enhance: enhance };
})();
