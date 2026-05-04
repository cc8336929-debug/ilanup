// Client-side internationalization with full Google Translate fallback.

const DEFAULT_LANG = "tr";
const RTL_LANGS = ["ar", "dv", "fa", "he", "iw", "ps", "sd", "ug", "ur", "yi"];

const PINNED_LANGS = ["tr", "en", "de", "fr", "es", "ar", "bn", "ru", "zh-CN", "hi", "pt", "it"];

const FALLBACK_TRANSLATE_LANGUAGES = [
  { code: "tr", name: "Turkce", flag: "🇹🇷" },
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "fr", name: "Francais", flag: "🇫🇷" },
  { code: "es", name: "Espanol", flag: "🇪🇸" },
  { code: "ar", name: "Arabic", flag: "🇸🇦" },
  { code: "af", name: "Afrikaans", flag: "🇿🇦" },
  { code: "sq", name: "Albanian", flag: "🇦🇱" },
  { code: "am", name: "Amharic", flag: "🇪🇹" },
  { code: "hy", name: "Armenian", flag: "🇦🇲" },
  { code: "as", name: "Assamese", flag: "🇮🇳" },
  { code: "ay", name: "Aymara", flag: "🇧🇴" },
  { code: "az", name: "Azerbaijani", flag: "🇦🇿" },
  { code: "bm", name: "Bambara", flag: "🇲🇱" },
  { code: "eu", name: "Basque", flag: "🇪🇸" },
  { code: "be", name: "Belarusian", flag: "🇧🇾" },
  { code: "bn", name: "Bengali", flag: "🇧🇩" },
  { code: "bho", name: "Bhojpuri", flag: "🇮🇳" },
  { code: "bs", name: "Bosnian", flag: "🇧🇦" },
  { code: "bg", name: "Bulgarian", flag: "🇧🇬" },
  { code: "ca", name: "Catalan", flag: "🇪🇸" },
  { code: "ceb", name: "Cebuano", flag: "🇵🇭" },
  { code: "ny", name: "Chichewa", flag: "🇲🇼" },
  { code: "zh-CN", name: "Chinese Simplified", flag: "🇨🇳" },
  { code: "zh-TW", name: "Chinese Traditional", flag: "🇹🇼" },
  { code: "co", name: "Corsican", flag: "🇫🇷" },
  { code: "hr", name: "Croatian", flag: "🇭🇷" },
  { code: "cs", name: "Czech", flag: "🇨🇿" },
  { code: "da", name: "Danish", flag: "🇩🇰" },
  { code: "dv", name: "Dhivehi", flag: "🇲🇻" },
  { code: "doi", name: "Dogri", flag: "🇮🇳" },
  { code: "nl", name: "Dutch", flag: "🇳🇱" },
  { code: "eo", name: "Esperanto", flag: "🌐" },
  { code: "et", name: "Estonian", flag: "🇪🇪" },
  { code: "ee", name: "Ewe", flag: "🇬🇭" },
  { code: "tl", name: "Filipino", flag: "🇵🇭" },
  { code: "fi", name: "Finnish", flag: "🇫🇮" },
  { code: "fy", name: "Frisian", flag: "🇳🇱" },
  { code: "gl", name: "Galician", flag: "🇪🇸" },
  { code: "ka", name: "Georgian", flag: "🇬🇪" },
  { code: "el", name: "Greek", flag: "🇬🇷" },
  { code: "gn", name: "Guarani", flag: "🇵🇾" },
  { code: "gu", name: "Gujarati", flag: "🇮🇳" },
  { code: "ht", name: "Haitian Creole", flag: "🇭🇹" },
  { code: "ha", name: "Hausa", flag: "🇳🇬" },
  { code: "haw", name: "Hawaiian", flag: "🇺🇸" },
  { code: "iw", name: "Hebrew", flag: "🇮🇱" },
  { code: "hi", name: "Hindi", flag: "🇮🇳" },
  { code: "hmn", name: "Hmong", flag: "🌐" },
  { code: "hu", name: "Hungarian", flag: "🇭🇺" },
  { code: "is", name: "Icelandic", flag: "🇮🇸" },
  { code: "ig", name: "Igbo", flag: "🇳🇬" },
  { code: "ilo", name: "Ilocano", flag: "🇵🇭" },
  { code: "id", name: "Indonesian", flag: "🇮🇩" },
  { code: "ga", name: "Irish", flag: "🇮🇪" },
  { code: "it", name: "Italiano", flag: "🇮🇹" },
  { code: "ja", name: "Japanese", flag: "🇯🇵" },
  { code: "jw", name: "Javanese", flag: "🇮🇩" },
  { code: "kn", name: "Kannada", flag: "🇮🇳" },
  { code: "kk", name: "Kazakh", flag: "🇰🇿" },
  { code: "km", name: "Khmer", flag: "🇰🇭" },
  { code: "rw", name: "Kinyarwanda", flag: "🇷🇼" },
  { code: "gom", name: "Konkani", flag: "🇮🇳" },
  { code: "ko", name: "Korean", flag: "🇰🇷" },
  { code: "kri", name: "Krio", flag: "🇸🇱" },
  { code: "ku", name: "Kurdish Kurmanji", flag: "🌐" },
  { code: "ckb", name: "Kurdish Sorani", flag: "🌐" },
  { code: "ky", name: "Kyrgyz", flag: "🇰🇬" },
  { code: "lo", name: "Lao", flag: "🇱🇦" },
  { code: "la", name: "Latin", flag: "🇻🇦" },
  { code: "lv", name: "Latvian", flag: "🇱🇻" },
  { code: "ln", name: "Lingala", flag: "🇨🇩" },
  { code: "lt", name: "Lithuanian", flag: "🇱🇹" },
  { code: "lg", name: "Luganda", flag: "🇺🇬" },
  { code: "lb", name: "Luxembourgish", flag: "🇱🇺" },
  { code: "mk", name: "Macedonian", flag: "🇲🇰" },
  { code: "mai", name: "Maithili", flag: "🇮🇳" },
  { code: "mg", name: "Malagasy", flag: "🇲🇬" },
  { code: "ms", name: "Malay", flag: "🇲🇾" },
  { code: "ml", name: "Malayalam", flag: "🇮🇳" },
  { code: "mt", name: "Maltese", flag: "🇲🇹" },
  { code: "mi", name: "Maori", flag: "🇳🇿" },
  { code: "mr", name: "Marathi", flag: "🇮🇳" },
  { code: "mni-Mtei", name: "Meiteilon", flag: "🇮🇳" },
  { code: "lus", name: "Mizo", flag: "🇮🇳" },
  { code: "mn", name: "Mongolian", flag: "🇲🇳" },
  { code: "my", name: "Myanmar", flag: "🇲🇲" },
  { code: "ne", name: "Nepali", flag: "🇳🇵" },
  { code: "no", name: "Norwegian", flag: "🇳🇴" },
  { code: "or", name: "Odia", flag: "🇮🇳" },
  { code: "om", name: "Oromo", flag: "🇪🇹" },
  { code: "ps", name: "Pashto", flag: "🇦🇫" },
  { code: "fa", name: "Persian", flag: "🇮🇷" },
  { code: "pl", name: "Polish", flag: "🇵🇱" },
  { code: "pt", name: "Portugues", flag: "🇵🇹" },
  { code: "pa", name: "Punjabi", flag: "🇮🇳" },
  { code: "qu", name: "Quechua", flag: "🇵🇪" },
  { code: "ro", name: "Romanian", flag: "🇷🇴" },
  { code: "ru", name: "Russian", flag: "🇷🇺" },
  { code: "sm", name: "Samoan", flag: "🇼🇸" },
  { code: "sa", name: "Sanskrit", flag: "🇮🇳" },
  { code: "gd", name: "Scots Gaelic", flag: "🏴" },
  { code: "nso", name: "Sepedi", flag: "🇿🇦" },
  { code: "sr", name: "Serbian", flag: "🇷🇸" },
  { code: "st", name: "Sesotho", flag: "🇱🇸" },
  { code: "sn", name: "Shona", flag: "🇿🇼" },
  { code: "sd", name: "Sindhi", flag: "🇵🇰" },
  { code: "si", name: "Sinhala", flag: "🇱🇰" },
  { code: "sk", name: "Slovak", flag: "🇸🇰" },
  { code: "sl", name: "Slovenian", flag: "🇸🇮" },
  { code: "so", name: "Somali", flag: "🇸🇴" },
  { code: "su", name: "Sundanese", flag: "🇮🇩" },
  { code: "sw", name: "Swahili", flag: "🇹🇿" },
  { code: "sv", name: "Swedish", flag: "🇸🇪" },
  { code: "tg", name: "Tajik", flag: "🇹🇯" },
  { code: "ta", name: "Tamil", flag: "🇮🇳" },
  { code: "tt", name: "Tatar", flag: "🇷🇺" },
  { code: "te", name: "Telugu", flag: "🇮🇳" },
  { code: "th", name: "Thai", flag: "🇹🇭" },
  { code: "ti", name: "Tigrinya", flag: "🇪🇷" },
  { code: "ts", name: "Tsonga", flag: "🇿🇦" },
  { code: "tk", name: "Turkmen", flag: "🇹🇲" },
  { code: "ak", name: "Twi", flag: "🇬🇭" },
  { code: "uk", name: "Ukrainian", flag: "🇺🇦" },
  { code: "ur", name: "Urdu", flag: "🇵🇰" },
  { code: "ug", name: "Uyghur", flag: "🌐" },
  { code: "uz", name: "Uzbek", flag: "🇺🇿" },
  { code: "vi", name: "Vietnamese", flag: "🇻🇳" },
  { code: "cy", name: "Welsh", flag: "🏴" },
  { code: "xh", name: "Xhosa", flag: "🇿🇦" },
  { code: "yi", name: "Yiddish", flag: "🌐" },
  { code: "yo", name: "Yoruba", flag: "🇳🇬" },
  { code: "zu", name: "Zulu", flag: "🇿🇦" }
];

const LANG_ALIASES = {
  he: "iw",
  jv: "jw",
  fil: "tl",
  nb: "no",
  nn: "no",
  zh: "zh-CN",
  "zh-hans": "zh-CN",
  "zh-hant": "zh-TW"
};

let currentLang = DEFAULT_LANG;
let translations = {};
let loadedLangs = {};
let googleLanguages = null;
let googleTranslatePromise = null;
let pendingGoogleLang = "";

function getKnownLanguages() {
  return [...FALLBACK_TRANSLATE_LANGUAGES, ...(googleLanguages || [])];
}

function normalizeLanguageCode(lang) {
  const raw = String(lang || "").trim();
  if (!raw) return "";

  const lower = raw.toLowerCase();
  const alias = LANG_ALIASES[lower] || LANG_ALIASES[lower.split("-")[0]];
  if (alias) return alias;

  const exact = getKnownLanguages().find((item) => item.code.toLowerCase() === lower);
  if (exact) return exact.code;

  const base = lower.split("-")[0];
  const baseMatch = getKnownLanguages().find((item) => item.code.toLowerCase() === base);
  if (baseMatch) return baseMatch.code;

  return /^[a-z]{2,3}(-[a-z0-9]+)?$/i.test(raw) ? raw : "";
}

function detectLanguage() {
  const stored = normalizeLanguageCode(localStorage.getItem("lang"));
  if (stored) return stored;

  const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language || navigator.userLanguage || ""];
  for (const lang of browserLanguages) {
    const normalized = normalizeLanguageCode(lang);
    if (normalized) return normalized;
  }

  return DEFAULT_LANG;
}

function getLocalesPath() {
  const inPagesDir = window.location.pathname.includes("/pages/");
  return inPagesDir ? "../locales" : "./locales";
}

async function loadLanguage(lang) {
  const normalized = normalizeLanguageCode(lang) || DEFAULT_LANG;
  const fileLang = normalized === DEFAULT_LANG ? DEFAULT_LANG : DEFAULT_LANG;

  if (loadedLangs[fileLang]) {
    translations = loadedLangs[fileLang];
    currentLang = normalized;
    return;
  }

  try {
    const path = `${getLocalesPath()}/${fileLang}.json`;
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Failed to load ${fileLang}`);
    const data = await res.json();
    loadedLangs[fileLang] = data;
    translations = data;
    currentLang = normalized;
  } catch (e) {
    console.warn(`i18n: Could not load ${fileLang}`);
    translations = {};
    currentLang = normalized;
  }
}

export function t(key, params = {}) {
  let text = translations[key] || key;
  Object.entries(params).forEach(([k, v]) => {
    text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), v);
  });
  return text;
}

export function translatePage() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    const translated = t(key);
    if (translated !== key) {
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        el.placeholder = translated;
      } else {
        el.textContent = translated;
      }
    }
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    const translated = t(key);
    if (translated !== key) el.placeholder = translated;
  });

  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    const key = el.getAttribute("data-i18n-title");
    const translated = t(key);
    if (translated !== key) el.title = translated;
  });

  queueGoogleTranslation(currentLang);
}

function setDirection(lang) {
  const base = String(lang || "").split("-")[0].toLowerCase();
  const isRTL = RTL_LANGS.includes(lang) || RTL_LANGS.includes(base);
  document.documentElement.dir = isRTL ? "rtl" : "ltr";
  document.documentElement.lang = lang;
}

function getIntlLocale(lang = currentLang) {
  const localeMap = { iw: "he", jw: "jv", tl: "fil", zh: "zh-CN" };
  return localeMap[lang] || lang || "tr-TR";
}

export function formatCurrency(amount, currency = "TRY") {
  try {
    return new Intl.NumberFormat(getIntlLocale(), {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  } catch {
    return new Intl.NumberFormat("tr-TR").format(amount) + " " + currency;
  }
}

export function formatDate(dateStr, options = {}) {
  const defaults = { year: "numeric", month: "long", day: "numeric" };
  try {
    return new Date(dateStr).toLocaleDateString(getIntlLocale(), { ...defaults, ...options });
  } catch {
    return new Date(dateStr).toLocaleDateString("tr-TR", { ...defaults, ...options });
  }
}

export function formatTimeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);

  if (m < 1) return t("time_just_now");
  if (m < 60) return t("time_minutes_ago", { count: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t("time_hours_ago", { count: h });
  const d = Math.floor(h / 24);
  if (d < 30) return t("time_days_ago", { count: d });
  return formatDate(dateStr);
}

export function formatNumber(n) {
  try {
    return new Intl.NumberFormat(getIntlLocale()).format(n);
  } catch {
    return new Intl.NumberFormat("tr-TR").format(n);
  }
}

export async function initI18n() {
  currentLang = detectLanguage();
  await loadLanguage(currentLang);
  setDirection(currentLang);
  translatePage();
  ensureGoogleTranslate();
  return currentLang;
}

export async function setLanguage(lang) {
  const normalized = normalizeLanguageCode(lang);
  if (!normalized) return;

  localStorage.setItem("lang", normalized);
  await loadLanguage(normalized);
  setDirection(normalized);
  translatePage();
  currentLang = normalized;
  queueGoogleTranslation(normalized, true);
}

export function getCurrentLang() {
  return currentLang;
}

export function getLanguageInfo(lang) {
  const normalized = normalizeLanguageCode(lang) || DEFAULT_LANG;
  const known = getSupportedLanguages().find((item) => item.code.toLowerCase() === normalized.toLowerCase());
  return known || { code: normalized, name: normalized.toUpperCase(), flag: "🌐" };
}

export function getSupportedLanguages() {
  const map = new Map();
  FALLBACK_TRANSLATE_LANGUAGES.forEach((item) => map.set(item.code.toLowerCase(), item));
  (googleLanguages || []).forEach((item) => {
    const key = item.code.toLowerCase();
    map.set(key, { ...map.get(key), ...item, flag: map.get(key)?.flag || item.flag || "🌐" });
  });

  return [...map.values()].sort((a, b) => {
    const aPinned = PINNED_LANGS.indexOf(a.code);
    const bPinned = PINNED_LANGS.indexOf(b.code);
    if (aPinned !== -1 || bPinned !== -1) {
      if (aPinned === -1) return 1;
      if (bPinned === -1) return -1;
      return aPinned - bPinned;
    }
    return a.name.localeCompare(b.name, "tr");
  });
}

function ensureTranslateContainer() {
  if (document.getElementById("google_translate_element")) return;
  const div = document.createElement("div");
  div.id = "google_translate_element";
  div.setAttribute("aria-hidden", "true");
  document.body.appendChild(div);
}

function updateGoogleLanguages(combo) {
  const fallbackByCode = new Map(FALLBACK_TRANSLATE_LANGUAGES.map((item) => [item.code.toLowerCase(), item]));
  const options = [...combo.options]
    .filter((option) => option.value)
    .map((option) => {
      const fallback = fallbackByCode.get(option.value.toLowerCase()) || {};
      return {
        code: option.value,
        name: option.textContent.trim() || fallback.name || option.value.toUpperCase(),
        flag: fallback.flag || "🌐"
      };
    });

  if (options.length) {
    googleLanguages = options;
    document.dispatchEvent(new CustomEvent("i18n:languages-updated", { detail: { languages: getSupportedLanguages() } }));
  }
}

function waitForTranslateCombo() {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const tick = () => {
      const combo = document.querySelector(".goog-te-combo");
      if (combo && combo.options.length > 1) {
        updateGoogleLanguages(combo);
        resolve(combo);
        return;
      }
      if (Date.now() - startedAt > 8000) {
        reject(new Error("Google Translate widget did not initialize"));
        return;
      }
      setTimeout(tick, 120);
    };
    tick();
  });
}

function ensureGoogleTranslate() {
  if (typeof window === "undefined" || typeof document === "undefined") return Promise.resolve(null);
  if (googleTranslatePromise) return googleTranslatePromise;

  googleTranslatePromise = new Promise((resolve, reject) => {
    ensureTranslateContainer();

    window.googleTranslateElementInit = () => {
      try {
        new window.google.translate.TranslateElement({
          pageLanguage: DEFAULT_LANG,
          autoDisplay: false
        }, "google_translate_element");
        waitForTranslateCombo().then(resolve).catch(reject);
      } catch (err) {
        reject(err);
      }
    };

    if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
      return;
    }

    const existingScript = document.querySelector('script[src*="translate_a/element.js"]');
    if (existingScript) return;

    const script = document.createElement("script");
    script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    script.onerror = () => reject(new Error("Google Translate script failed to load"));
    document.head.appendChild(script);
  }).catch((err) => {
    console.warn("i18n: automatic translation is unavailable", err);
    googleTranslatePromise = null;
    return null;
  });

  return googleTranslatePromise;
}

function setGoogleCookie(lang) {
  const value = lang ? `/tr/${lang}` : "";
  const maxAge = lang ? 31536000 : 0;
  document.cookie = `googtrans=${value};path=/;max-age=${maxAge};SameSite=Lax`;
}

function queueGoogleTranslation(lang, force = false) {
  const normalized = normalizeLanguageCode(lang) || DEFAULT_LANG;
  pendingGoogleLang = normalized;

  if (normalized === DEFAULT_LANG) {
    setGoogleCookie("");
    const combo = document.querySelector(".goog-te-combo");
    if (combo && combo.value) {
      combo.value = "";
      combo.dispatchEvent(new Event("change"));
    }
    if (document.documentElement.className.includes("translated-")) {
      setTimeout(() => window.location.reload(), 0);
    }
    return;
  }

  setGoogleCookie(normalized);
  ensureGoogleTranslate().then((combo) => {
    if (!combo || pendingGoogleLang !== normalized) return;
    const supportsLanguage = [...combo.options].some((option) => option.value === normalized);
    if (!supportsLanguage) return;
    if (force || combo.value !== normalized) {
      combo.value = normalized;
      combo.dispatchEvent(new Event("change"));
    }
  });
}
