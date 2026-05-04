import { apiRequest } from "./api.js";

export const DEFAULT_REGION = "TR";
export const WORLD_CODE = "WORLD";

const COUNTRY_CODES = "AD,AE,AF,AG,AI,AL,AM,AO,AQ,AR,AS,AT,AU,AW,AX,AZ,BA,BB,BD,BE,BF,BG,BH,BI,BJ,BL,BM,BN,BO,BQ,BR,BS,BT,BV,BW,BY,BZ,CA,CC,CD,CF,CG,CH,CI,CK,CL,CM,CN,CO,CR,CU,CV,CW,CX,CY,CZ,DE,DJ,DK,DM,DO,DZ,EC,EE,EG,EH,ER,ES,ET,FI,FJ,FK,FM,FO,FR,GA,GB,GD,GE,GF,GG,GH,GI,GL,GM,GN,GP,GQ,GR,GS,GT,GU,GW,GY,HK,HM,HN,HR,HT,HU,ID,IE,IL,IM,IN,IO,IQ,IR,IS,IT,JE,JM,JO,JP,KE,KG,KH,KI,KM,KN,KP,KR,KW,KY,KZ,LA,LB,LC,LI,LK,LR,LS,LT,LU,LV,LY,MA,MC,MD,ME,MF,MG,MH,MK,ML,MM,MN,MO,MP,MQ,MR,MS,MT,MU,MV,MW,MX,MY,MZ,NA,NC,NE,NF,NG,NI,NL,NO,NP,NR,NU,NZ,OM,PA,PE,PF,PG,PH,PK,PL,PM,PN,PR,PS,PT,PW,PY,QA,RE,RO,RS,RU,RW,SA,SB,SC,SD,SE,SG,SH,SI,SJ,SK,SL,SM,SN,SO,SR,SS,ST,SV,SX,SY,SZ,TC,TD,TF,TG,TH,TJ,TK,TL,TM,TN,TO,TR,TT,TV,TW,TZ,UA,UG,UM,US,UY,UZ,VA,VC,VE,VG,VI,VN,VU,WF,WS,YE,YT,ZA,ZM,ZW".split(",");
const PINNED_COUNTRIES = ["TR", "US", "DE", "GB", "FR", "ES", "SA", "AE"];

const COUNTRY_OVERRIDES = {
  TR: { name: "Türkiye", currency: "TRY", lang: "tr" },
  US: { name: "United States", currency: "USD", lang: "en" },
  DE: { name: "Deutschland", currency: "EUR", lang: "de" },
  GB: { name: "United Kingdom", currency: "GBP", lang: "en" },
  FR: { name: "France", currency: "EUR", lang: "fr" },
  ES: { name: "España", currency: "EUR", lang: "es" },
  SA: { name: "Saudi Arabia", currency: "SAR", lang: "ar" },
  AE: { name: "United Arab Emirates", currency: "AED", lang: "ar" }
};

const EURO_COUNTRIES = new Set([
  "AD", "AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GF", "GP", "GR",
  "IE", "IT", "LT", "LU", "LV", "MC", "ME", "MF", "MQ", "MT", "NL", "PM",
  "PT", "RE", "SI", "SK", "SM", "VA", "YT"
]);

const COUNTRY_CURRENCIES = {
  AE: "AED", AU: "USD", CA: "USD", CH: "EUR", CN: "USD", DK: "EUR",
  GB: "GBP", JP: "USD", NO: "EUR", NZ: "USD", SA: "SAR", SE: "EUR",
  TR: "TRY", US: "USD"
};

const LOCAL_CITIES_BY_COUNTRY = {
  TR: [
    "Adana", "Adiyaman", "Afyonkarahisar", "Agri", "Aksaray", "Amasya",
    "Ankara", "Antalya", "Ardahan", "Artvin", "Aydin", "Balikesir",
    "Bartin", "Batman", "Bayburt", "Bilecik", "Bingol", "Bitlis",
    "Bolu", "Burdur", "Bursa", "Canakkale", "Cankiri", "Corum",
    "Denizli", "Diyarbakir", "Duzce", "Edirne", "Elazig", "Erzincan",
    "Erzurum", "Eskisehir", "Gaziantep", "Giresun", "Gumushane", "Hakkari",
    "Hatay", "Igdir", "Isparta", "Istanbul", "Izmir", "Kahramanmaras",
    "Karabuk", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kilis",
    "Kirikkale", "Kirklareli", "Kirsehir", "Kocaeli", "Konya", "Kutahya",
    "Malatya", "Manisa", "Mardin", "Mersin", "Mugla", "Mus",
    "Nevsehir", "Nigde", "Ordu", "Osmaniye", "Rize", "Sakarya",
    "Samsun", "Sanliurfa", "Siirt", "Sinop", "Sirnak", "Sivas",
    "Tekirdag", "Tokat", "Trabzon", "Tunceli", "Usak", "Van",
    "Yalova", "Yozgat", "Zonguldak"
  ],
  US: ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose", "Austin", "Boston", "Seattle", "Denver", "Miami", "Atlanta"],
  DE: ["Berlin", "Hamburg", "Munich", "Cologne", "Frankfurt am Main", "Stuttgart", "Dusseldorf", "Leipzig", "Dortmund", "Essen", "Bremen", "Dresden"],
  GB: ["London", "Birmingham", "Manchester", "Glasgow", "Leeds", "Liverpool", "Newcastle", "Sheffield", "Bristol", "Edinburgh", "Cardiff", "Belfast"],
  FR: ["Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Montpellier", "Strasbourg", "Bordeaux", "Lille"],
  ES: ["Madrid", "Barcelona", "Valencia", "Sevilla", "Zaragoza", "Malaga", "Murcia", "Bilbao", "Alicante", "Granada"],
  SA: ["Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Khobar", "Tabuk", "Abha"],
  AE: ["Dubai", "Abu Dhabi", "Sharjah", "Al Ain", "Ajman", "Ras Al Khaimah"]
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[ch]));
}

export function normalizeSearch(value) {
  return String(value || "")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
}

function displayCountryName(code) {
  const override = COUNTRY_OVERRIDES[code]?.name;
  if (override) return override;
  try {
    return new Intl.DisplayNames(["tr", "en"], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}

function flagForCountry(code) {
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((char) => 127397 + char.charCodeAt(0)));
}

export function isWorldRegion(code) {
  return String(code || "").trim().toUpperCase() === WORLD_CODE;
}

export function isKnownRegion(code, options = {}) {
  const { allowWorld = true } = options;
  const normalized = String(code || "").trim().toUpperCase();
  return (allowWorld && normalized === WORLD_CODE) || COUNTRY_CODES.includes(normalized);
}

export function normalizeRegionCode(code, options = {}) {
  const { allowWorld = true, fallback = DEFAULT_REGION } = options;
  const normalized = String(code || "").trim().toUpperCase();
  if (allowWorld && normalized === WORLD_CODE) return WORLD_CODE;
  if (COUNTRY_CODES.includes(normalized)) return normalized;
  return fallback;
}

export function getRegionCurrency(code) {
  const normalized = normalizeRegionCode(code, { allowWorld: true });
  if (normalized === WORLD_CODE) return "TRY";
  if (COUNTRY_OVERRIDES[normalized]?.currency) return COUNTRY_OVERRIDES[normalized].currency;
  if (COUNTRY_CURRENCIES[normalized]) return COUNTRY_CURRENCIES[normalized];
  if (EURO_COUNTRIES.has(normalized)) return "EUR";
  return "USD";
}

export function getRegionLang(code) {
  const normalized = normalizeRegionCode(code, { allowWorld: true });
  if (normalized === WORLD_CODE) return "tr";
  return COUNTRY_OVERRIDES[normalized]?.lang || "en";
}

const sortedCountries = COUNTRY_CODES
  .filter((code) => !PINNED_COUNTRIES.includes(code))
  .sort((a, b) => displayCountryName(a).localeCompare(displayCountryName(b), "tr"));

const REGIONS = [
  { code: WORLD_CODE, name: "Tüm Dünya", flag: "🌐", currency: "TRY", lang: "tr", isWorld: true },
  ...PINNED_COUNTRIES.map((code) => ({
    code,
    name: displayCountryName(code),
    flag: flagForCountry(code),
    currency: getRegionCurrency(code),
    lang: getRegionLang(code)
  })),
  ...sortedCountries.map((code) => ({
    code,
    name: displayCountryName(code),
    flag: flagForCountry(code),
    currency: getRegionCurrency(code),
    lang: getRegionLang(code)
  }))
];

function getStoredUserCountry() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return normalizeRegionCode(user?.country, { allowWorld: false, fallback: "" });
  } catch {
    return "";
  }
}

function detectRegion() {
  const stored = localStorage.getItem("region");
  if (isKnownRegion(stored, { allowWorld: true })) return normalizeRegionCode(stored, { allowWorld: true });

  const userCountry = getStoredUserCountry();
  if (userCountry) return userCountry;

  const langToRegion = { tr: "TR", en: "US", de: "DE", fr: "FR", es: "ES", ar: "SA" };
  const nav = (navigator.language || "").split("-");
  if (nav[1] && isKnownRegion(nav[1], { allowWorld: false })) return nav[1].toUpperCase();
  return langToRegion[(nav[0] || "").toLowerCase()] || DEFAULT_REGION;
}

export function getCurrentRegion() {
  return detectRegion();
}

export function getPreferredCountry() {
  const current = getCurrentRegion();
  if (!isWorldRegion(current)) return current;
  return getStoredUserCountry() || DEFAULT_REGION;
}

export function setRegion(code) {
  const normalized = normalizeRegionCode(code, { allowWorld: true, fallback: "" });
  const region = getRegionInfo(normalized);
  if (!region) return null;
  localStorage.setItem("region", normalized);
  localStorage.setItem("regionManual", "1");
  return region;
}

export function getRegions(options = {}) {
  const { includeWorld = true } = options;
  return includeWorld ? REGIONS : REGIONS.filter((region) => !region.isWorld);
}

export function getRegionInfo(code) {
  const normalized = normalizeRegionCode(code, { allowWorld: true, fallback: DEFAULT_REGION });
  return REGIONS.find((region) => region.code === normalized) || REGIONS.find((region) => region.code === DEFAULT_REGION);
}

export async function getRegionCities(countryCode) {
  const code = normalizeRegionCode(countryCode || getCurrentRegion(), { allowWorld: true });
  try {
    const cities = await apiRequest(`/cities/${encodeURIComponent(code)}`);
    if (Array.isArray(cities)) return cities;
  } catch {}

  if (code === WORLD_CODE) {
    return [...new Set(Object.values(LOCAL_CITIES_BY_COUNTRY).flat())].sort((a, b) => a.localeCompare(b, "tr"));
  }
  return LOCAL_CITIES_BY_COUNTRY[code] || [];
}

export function buildCountryOptions(selectedCode, options = {}) {
  const { includeWorld = false, query = "" } = options;
  const normalizedSelected = normalizeRegionCode(selectedCode, { allowWorld: includeWorld, fallback: DEFAULT_REGION });
  const needle = normalizeSearch(query);
  const regions = getRegions({ includeWorld }).filter((region) => {
    if (!needle) return true;
    return normalizeSearch(`${region.code} ${region.name} ${region.currency}`).includes(needle);
  });
  if (!regions.some((region) => region.code === normalizedSelected)) {
    const selected = getRegionInfo(normalizedSelected);
    if (selected && (includeWorld || !selected.isWorld)) regions.unshift(selected);
  }

  return regions.map((region) => `
    <option value="${escapeHtml(region.code)}" ${region.code === normalizedSelected ? "selected" : ""}>
      ${escapeHtml(`${region.flag} ${region.name} (${region.code})`)}
    </option>
  `).join("");
}

export function buildRegionSelector(currentCode) {
  const current = getRegionInfo(currentCode);
  return `
    <div class="region-selector" id="regionSelector">
      <button class="region-selector-btn" onclick="toggleRegionDropdown()">
        <span>${escapeHtml(current.flag)}</span>
        <span>${escapeHtml(current.code)}</span>
        <span>▾</span>
      </button>
      <div class="region-dropdown hidden" id="regionDropdown">
        <input class="region-search" id="regionSearch" type="search" placeholder="Ülke ara..." oninput="filterRegionOptions(this.value)" onclick="event.stopPropagation()"/>
        <div class="region-options-scroll">
          ${REGIONS.map((region) => `
            <button class="region-option ${region.code === current.code ? "active" : ""}"
                    data-region-search="${escapeHtml(`${region.code} ${region.name} ${region.currency}`)}"
                    onclick="selectRegion('${escapeHtml(region.code)}')">
              <span>${escapeHtml(region.flag)}</span>
              <span>${escapeHtml(region.name)}</span>
              <span style="color:var(--text3);font-size:12px">${escapeHtml(region.code)}</span>
            </button>
          `).join("")}
        </div>
      </div>
    </div>
  `;
}

export function initRegionSelector() {
  window.toggleRegionDropdown = function() {
    const dd = document.getElementById("regionDropdown");
    if (!dd) return;
    dd.classList.toggle("hidden");
    if (!dd.classList.contains("hidden")) {
      setTimeout(() => document.getElementById("regionSearch")?.focus(), 0);
    }
  };

  window.filterRegionOptions = function(value) {
    const needle = normalizeSearch(value);
    document.querySelectorAll("#regionDropdown .region-option").forEach((button) => {
      const haystack = normalizeSearch(button.dataset.regionSearch || "");
      button.hidden = !!needle && !haystack.includes(needle);
    });
  };

  window.selectRegion = function(code) {
    setRegion(code);
    document.getElementById("regionDropdown")?.classList.add("hidden");
    window.location.reload();
  };

  document.addEventListener("click", (event) => {
    const dropdown = document.getElementById("regionDropdown");
    if (dropdown && !dropdown.classList.contains("hidden") && !event.target.closest(".region-selector")) {
      dropdown.classList.add("hidden");
    }
  });
}

let EXCHANGE_RATES_TO_TRY = {
  TRY: 1,
  USD: 34.5,
  EUR: 37.8,
  GBP: 43.5,
  SAR: 9.2,
  AED: 9.4
};

export async function initExchangeRates() {
  try {
    const cached = localStorage.getItem("exchangeRates");
    const cacheTime = localStorage.getItem("exchangeRatesTime");
    const now = Date.now();

    if (cached && cacheTime && now - parseInt(cacheTime, 10) < 6 * 60 * 60 * 1000) {
      EXCHANGE_RATES_TO_TRY = { ...EXCHANGE_RATES_TO_TRY, ...JSON.parse(cached) };
      return;
    }

    const res = await fetch("https://api.exchangerate-api.com/v4/latest/TRY");
    if (res.ok) {
      const { rates } = await res.json();
      EXCHANGE_RATES_TO_TRY = {
        TRY: 1,
        USD: rates.USD ? 1 / rates.USD : EXCHANGE_RATES_TO_TRY.USD,
        EUR: rates.EUR ? 1 / rates.EUR : EXCHANGE_RATES_TO_TRY.EUR,
        GBP: rates.GBP ? 1 / rates.GBP : EXCHANGE_RATES_TO_TRY.GBP,
        SAR: rates.SAR ? 1 / rates.SAR : EXCHANGE_RATES_TO_TRY.SAR,
        AED: rates.AED ? 1 / rates.AED : EXCHANGE_RATES_TO_TRY.AED
      };
      localStorage.setItem("exchangeRates", JSON.stringify(EXCHANGE_RATES_TO_TRY));
      localStorage.setItem("exchangeRatesTime", now.toString());
    }
  } catch {
    console.warn("Could not fetch live exchange rates, using fallback values.");
  }
}

export function convertPrice(amount, fromCurrency, toCurrency) {
  if (!amount || fromCurrency === toCurrency) return amount;
  const fromRate = EXCHANGE_RATES_TO_TRY[fromCurrency] || 1;
  const toRate = EXCHANGE_RATES_TO_TRY[toCurrency] || 1;
  return Math.round((amount * fromRate) / toRate);
}

export function getExchangeRate(from, to) {
  if (from === to) return 1;
  const fromRate = EXCHANGE_RATES_TO_TRY[from] || 1;
  const toRate = EXCHANGE_RATES_TO_TRY[to] || 1;
  return fromRate / toRate;
}
