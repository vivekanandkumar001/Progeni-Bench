/*
 * locales.config.js - Locale registry for Bench i18n
 * UMD module for Browser and Node.js environments.
 *
 * Data only: no DOM, no network, no Intl. The runtime helpers live in
 * src/core/i18n.js and consume this registry.
 *
 * phase 1 = launch set: on-device translation, LTR UI, no extra webfonts.
 * phase 2 = after launch: RTL layout, CJK/Arabic fonts, static localized
 *           pages only after human review.
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.LocalesConfig = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {

  // Site-wide default. English (India) is the only authored locale today and
  // is the x-default target for hreflang.
  const DEFAULT_LOCALE = "en-IN";

  // hreflang used for the default English content served from the root path.
  const DEFAULT_HREFLANG = "en";

  const LOCALES = [
    // Phase 1 - launch. LTR scripts, good on-device translation coverage.
    { code: "en", hreflang: "en", name: "English", nativeName: "English", dir: "ltr", phase: 1 },
    { code: "hi", hreflang: "hi", name: "Hindi", nativeName: "हिन्दी", dir: "ltr", phase: 1 },
    { code: "es", hreflang: "es", name: "Spanish", nativeName: "Español", dir: "ltr", phase: 1 },
    { code: "pt-BR", hreflang: "pt-BR", name: "Portuguese (Brazil)", nativeName: "Português (Brasil)", dir: "ltr", phase: 1 },
    { code: "id", hreflang: "id", name: "Indonesian", nativeName: "Bahasa Indonesia", dir: "ltr", phase: 1 },
    { code: "fr", hreflang: "fr", name: "French", nativeName: "Français", dir: "ltr", phase: 1 },
    { code: "de", hreflang: "de", name: "German", nativeName: "Deutsch", dir: "ltr", phase: 1 },

    // Phase 2 - after launch. RTL, CJK, Indic and Cyrillic need layout,
    // font and human-review work before static pages go live.
    { code: "ar", hreflang: "ar", name: "Arabic", nativeName: "العربية", dir: "rtl", phase: 2 },
    { code: "bn", hreflang: "bn", name: "Bengali", nativeName: "বাংলা", dir: "ltr", phase: 2 },
    { code: "ja", hreflang: "ja", name: "Japanese", nativeName: "日本語", dir: "ltr", phase: 2 },
    { code: "ko", hreflang: "ko", name: "Korean", nativeName: "한국어", dir: "ltr", phase: 2 },
    { code: "ru", hreflang: "ru", name: "Russian", nativeName: "Русский", dir: "ltr", phase: 2 },
    { code: "tr", hreflang: "tr", name: "Turkish", nativeName: "Türkçe", dir: "ltr", phase: 2 },
    { code: "ur", hreflang: "ur", name: "Urdu", nativeName: "اردو", dir: "rtl", phase: 2 },
    { code: "zh-CN", hreflang: "zh-CN", name: "Chinese (Simplified)", nativeName: "简体中文", dir: "ltr", phase: 2 }
  ];

  /**
   * Look up a locale by code or hreflang. Falls back to the base language
   * (e.g. "en-IN" -> "en") so a browser's full tag still resolves.
   */
  function getLocale(code) {
    if (!code) return null;
    const wanted = String(code).trim().toLowerCase().replace(/_/g, "-");
    for (let i = 0; i < LOCALES.length; i++) {
      const l = LOCALES[i];
      if (l.code.toLowerCase() === wanted || l.hreflang.toLowerCase() === wanted) return l;
    }
    const base = wanted.split("-")[0];
    for (let i = 0; i < LOCALES.length; i++) {
      if (LOCALES[i].code.toLowerCase().split("-")[0] === base) return LOCALES[i];
    }
    return null;
  }

  function byPhase(phase) {
    return LOCALES.filter(function (l) { return l.phase === phase; });
  }

  return {
    DEFAULT_LOCALE: DEFAULT_LOCALE,
    DEFAULT_HREFLANG: DEFAULT_HREFLANG,
    LOCALES: LOCALES,
    getLocale: getLocale,
    byPhase: byPhase,
    phase1: byPhase(1),
    phase2: byPhase(2)
  };
});
