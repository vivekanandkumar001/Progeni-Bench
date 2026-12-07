/*
 * i18n.js - Dependency-free internationalization helpers
 * UMD module for Browser and Node.js environments.
 *
 * No network, no DOM access at load time. Everything reads from the
 * arguments you pass in, so the same code runs in the browser, in Node
 * tests and in build scripts.
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ProgeniI18n = factory();
    root.I18n = root.ProgeniI18n;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {

  // Base language subtags written right-to-left. Region variants inherit.
  const RTL_LANGUAGES = [
    "ar", "arc", "ckb", "dv", "fa", "he", "khw", "ks", "nqo",
    "ps", "sd", "syr", "ug", "ur", "yi"
  ];

  /** Canonical BCP 47-ish casing: "pt_br" -> "pt-BR", "zh-cn" -> "zh-CN". */
  function normalizeCode(code) {
    return String(code == null ? "" : code)
      .trim()
      .replace(/_/g, "-")
      .split("-")
      .filter(Boolean)
      .map(function (part, i) {
        if (i === 0) return part.toLowerCase();
        if (part.length === 2) return part.toUpperCase();
        if (part.length === 4) return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        return part;
      })
      .join("-");
  }

  function baseLang(code) {
    return normalizeCode(code).split("-")[0];
  }

  /** Read ?lang=hi from a query string, URLSearchParams or location.search. */
  function queryLang(search) {
    if (!search) return "";
    if (typeof search.get === "function") {
      try { return search.get("lang") || ""; } catch (e) { return ""; }
    }
    const m = String(search).match(/(?:^|[?&])lang=([^&#]*)/i);
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }

  function toCodeList(available) {
    return (available || []).map(function (a) {
      return typeof a === "string" ? a : (a && (a.code || a.hreflang)) || "";
    }).filter(Boolean);
  }

  /**
   * Match a requested tag against the available locales.
   * Exact tag first, then the base language ("en-IN" -> "en").
   * Returns "" when nothing matches.
   */
  function matchLocale(code, available) {
    const wanted = normalizeCode(code);
    if (!wanted) return "";
    const list = toCodeList(available);
    if (!list.length) return wanted;

    const exact = list.find(function (c) { return normalizeCode(c) === wanted; });
    if (exact) return exact;

    const wantedBase = wanted.split("-")[0];
    const sameBase = list.filter(function (c) { return baseLang(c) === wantedBase; });
    if (!sameBase.length) return "";
    if (sameBase.length === 1) return sameBase[0];

    const wantedRegion = wanted.split("-")[1];
    if (wantedRegion) {
      const regionMatch = sameBase.find(function (c) { return normalizeCode(c).split("-")[1] === wantedRegion; });
      if (regionMatch) return regionMatch;
    }
    return sameBase[0];
  }

  /**
   * Current locale: ?lang wins over <html lang>, which wins over fallback.
   * In the browser the document and location are read automatically when
   * search/htmlLang are not supplied; in Node pass them explicitly.
   */
  function currentLocale(options) {
    options = options || {};
    const available = options.available || [];
    const fallback = options.fallback || "en";
    let search = options.search;
    let htmlLang = options.htmlLang;

    if (search == null && typeof location !== "undefined") search = location.search;
    if (htmlLang == null && typeof document !== "undefined" && document.documentElement) {
      htmlLang = document.documentElement.lang;
    }

    const candidates = [queryLang(search), htmlLang, fallback];
    for (let i = 0; i < candidates.length; i++) {
      const matched = matchLocale(candidates[i], available);
      if (matched) return matched;
    }
    return normalizeCode(fallback) || "en";
  }

  function isRtl(code) {
    return RTL_LANGUAGES.indexOf(baseLang(code)) !== -1;
  }

  function dirFor(code) {
    return isRtl(code) ? "rtl" : "ltr";
  }

  /**
   * Dictionary lookup with a fallback. Supports flat keys and dot paths:
   * t(dict, "tool.upload", "Upload") -> dict.tool.upload
   */
  function t(dictionary, key, fallback) {
    const miss = fallback == null ? "" : fallback;
    if (!dictionary || key == null) return miss;
    const k = String(key);

    if (Object.prototype.hasOwnProperty.call(dictionary, k)) {
      const flat = dictionary[k];
      return flat == null || typeof flat === "object" ? miss : String(flat);
    }

    let node = dictionary;
    const parts = k.split(".");
    for (let i = 0; i < parts.length; i++) {
      if (node == null || typeof node !== "object") return miss;
      node = node[parts[i]];
    }
    return node == null || typeof node === "object" ? miss : String(node);
  }

  function formatNumber(value, locale, options) {
    try {
      if (typeof Intl !== "undefined" && Intl.NumberFormat) {
        return new Intl.NumberFormat(locale || undefined, options || undefined).format(value);
      }
    } catch (e) {
      // Invalid locale or value: fall back to plain text.
    }
    return String(value);
  }

  function formatDate(value, locale, options) {
    const date = value instanceof Date ? value : new Date(value);
    if (!date || isNaN(date.getTime())) return String(value);
    try {
      if (typeof Intl !== "undefined" && Intl.DateTimeFormat) {
        return new Intl.DateTimeFormat(
          locale || undefined,
          options || { year: "numeric", month: "short", day: "numeric" }
        ).format(date);
      }
    } catch (e) {
      // Invalid locale or value: fall back to ISO text.
    }
    return date.toISOString();
  }

  function normalizePath(path) {
    let p = String(path == null || path === "" ? "/" : path).trim();
    if (!p.startsWith("/")) p = "/" + p;
    return p;
  }

  /**
   * URL for a locale. The default language stays at the root; every other
   * locale gets a lowercase subpath: /hi/tools/sticker-sheet/
   */
  function urlForLocale(baseUrl, path, code, options) {
    options = options || {};
    const base = String(baseUrl || "").replace(/\/+$/, "");
    const p = normalizePath(path);
    const locale = normalizeCode(code);
    const defaultLang = baseLang(options.defaultLocale || "en");
    if (!locale || baseLang(locale) === defaultLang) return base + p;
    return base + "/" + locale.toLowerCase() + p;
  }

  function escAttr(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /**
   * Build <link rel="alternate" hreflang> tags for one path.
   * Every locale is listed (self-referencing included) and x-default points
   * at the default English URL. Pass locale objects from locales.config.js
   * or plain codes.
   */
  function hreflangTags(baseUrl, path, locales, options) {
    options = options || {};
    const tags = [];
    const seen = {};

    (locales || []).forEach(function (entry) {
      const locale = typeof entry === "string" ? { code: entry, hreflang: entry } : (entry || {});
      const code = locale.code || locale.hreflang;
      const hreflang = locale.hreflang || locale.code;
      if (!code || !hreflang || seen[hreflang]) return;
      seen[hreflang] = true;
      tags.push(
        '<link rel="alternate" hreflang="' + escAttr(hreflang) +
        '" href="' + escAttr(urlForLocale(baseUrl, path, code, options)) + '">'
      );
    });

    if (options.xDefault !== false) {
      tags.push(
        '<link rel="alternate" hreflang="x-default" href="' +
        escAttr(urlForLocale(baseUrl, path, options.defaultLocale || "en", options)) + '">'
      );
    }
    return tags;
  }

  return {
    RTL_LANGUAGES: RTL_LANGUAGES,
    normalizeCode: normalizeCode,
    queryLang: queryLang,
    matchLocale: matchLocale,
    currentLocale: currentLocale,
    isRtl: isRtl,
    dirFor: dirFor,
    t: t,
    formatNumber: formatNumber,
    formatDate: formatDate,
    urlForLocale: urlForLocale,
    hreflangTags: hreflangTags
  };
});
