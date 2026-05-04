const DEFAULT_COUNTRY = "TR";
const WORLD_CODE = "WORLD";

export const COUNTRY_CODES = "AD,AE,AF,AG,AI,AL,AM,AO,AQ,AR,AS,AT,AU,AW,AX,AZ,BA,BB,BD,BE,BF,BG,BH,BI,BJ,BL,BM,BN,BO,BQ,BR,BS,BT,BV,BW,BY,BZ,CA,CC,CD,CF,CG,CH,CI,CK,CL,CM,CN,CO,CR,CU,CV,CW,CX,CY,CZ,DE,DJ,DK,DM,DO,DZ,EC,EE,EG,EH,ER,ES,ET,FI,FJ,FK,FM,FO,FR,GA,GB,GD,GE,GF,GG,GH,GI,GL,GM,GN,GP,GQ,GR,GS,GT,GU,GW,GY,HK,HM,HN,HR,HT,HU,ID,IE,IL,IM,IN,IO,IQ,IR,IS,IT,JE,JM,JO,JP,KE,KG,KH,KI,KM,KN,KP,KR,KW,KY,KZ,LA,LB,LC,LI,LK,LR,LS,LT,LU,LV,LY,MA,MC,MD,ME,MF,MG,MH,MK,ML,MM,MN,MO,MP,MQ,MR,MS,MT,MU,MV,MW,MX,MY,MZ,NA,NC,NE,NF,NG,NI,NL,NO,NP,NR,NU,NZ,OM,PA,PE,PF,PG,PH,PK,PL,PM,PN,PR,PS,PT,PW,PY,QA,RE,RO,RS,RU,RW,SA,SB,SC,SD,SE,SG,SH,SI,SJ,SK,SL,SM,SN,SO,SR,SS,ST,SV,SX,SY,SZ,TC,TD,TF,TG,TH,TJ,TK,TL,TM,TN,TO,TR,TT,TV,TW,TZ,UA,UG,UM,US,UY,UZ,VA,VC,VE,VG,VI,VN,VU,WF,WS,YE,YT,ZA,ZM,ZW".split(",");

const PINNED_COUNTRIES = ["TR", "US", "DE", "GB", "FR", "ES", "SA", "AE"];

const COUNTRY_OVERRIDES = {
  TR: { name: "Turkiye", currency: "TRY", lang: "tr" },
  US: { name: "United States", currency: "USD", lang: "en" },
  DE: { name: "Deutschland", currency: "EUR", lang: "de" },
  GB: { name: "United Kingdom", currency: "GBP", lang: "en" },
  FR: { name: "France", currency: "EUR", lang: "fr" },
  ES: { name: "Espana", currency: "EUR", lang: "es" },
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

export const CITIES_BY_COUNTRY = {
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
  US: [
    "New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia",
    "San Antonio", "San Diego", "Dallas", "San Jose", "Austin", "Jacksonville",
    "Fort Worth", "Columbus", "Charlotte", "San Francisco", "Indianapolis",
    "Seattle", "Denver", "Washington DC", "Nashville", "Oklahoma City",
    "El Paso", "Boston", "Portland", "Las Vegas", "Memphis", "Louisville",
    "Baltimore", "Milwaukee", "Albuquerque", "Tucson", "Fresno", "Sacramento",
    "Mesa", "Kansas City", "Atlanta", "Omaha", "Colorado Springs", "Raleigh",
    "Long Beach", "Virginia Beach", "Miami", "Oakland", "Minneapolis", "Tampa"
  ],
  DE: [
    "Berlin", "Hamburg", "Munich", "Cologne", "Frankfurt am Main", "Stuttgart",
    "Dusseldorf", "Leipzig", "Dortmund", "Essen", "Bremen", "Dresden",
    "Hannover", "Nuremberg", "Duisburg", "Bochum", "Wuppertal", "Bielefeld",
    "Bonn", "Munster", "Mannheim", "Karlsruhe", "Augsburg", "Wiesbaden"
  ],
  GB: [
    "London", "Birmingham", "Manchester", "Glasgow", "Leeds", "Liverpool",
    "Newcastle", "Sheffield", "Bristol", "Edinburgh", "Leicester", "Coventry",
    "Bradford", "Cardiff", "Belfast", "Nottingham", "Kingston upon Hull",
    "Stoke-on-Trent", "Wolverhampton", "Plymouth", "Southampton", "Reading"
  ],
  FR: [
    "Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Montpellier",
    "Strasbourg", "Bordeaux", "Lille", "Rennes", "Reims", "Saint-Etienne",
    "Le Havre", "Toulon", "Grenoble", "Dijon", "Angers", "Nimes", "Tours"
  ],
  ES: [
    "Madrid", "Barcelona", "Valencia", "Sevilla", "Zaragoza", "Malaga",
    "Murcia", "Palma de Mallorca", "Las Palmas", "Bilbao", "Alicante",
    "Cordoba", "Valladolid", "Vigo", "Gijon", "Granada", "Pamplona"
  ],
  SA: [
    "Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Khobar", "Tabuk",
    "Buraidah", "Khamis Mushait", "Abha", "Taif", "Hail", "Hofuf",
    "Jubail", "Yanbu", "Najran", "Al Qatif", "Sakaka", "Arar"
  ],
  AE: [
    "Dubai", "Abu Dhabi", "Sharjah", "Al Ain", "Ajman", "Ras Al Khaimah",
    "Fujairah", "Umm Al Quwain", "Khor Fakkan"
  ]
};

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

export function isKnownCountryCode(code) {
  return COUNTRY_CODES.includes(String(code || "").trim().toUpperCase());
}

export function normalizeCountryCode(value, options = {}) {
  const { allowWorld = false, fallback = DEFAULT_COUNTRY } = options;
  const code = String(value || "").trim().toUpperCase();
  if (allowWorld && code === WORLD_CODE) return WORLD_CODE;
  if (isKnownCountryCode(code)) return code;
  return fallback;
}

export function getRegionCurrency(code) {
  const normalized = normalizeCountryCode(code, { allowWorld: true });
  if (normalized === WORLD_CODE) return "TRY";
  if (COUNTRY_OVERRIDES[normalized]?.currency) return COUNTRY_OVERRIDES[normalized].currency;
  if (COUNTRY_CURRENCIES[normalized]) return COUNTRY_CURRENCIES[normalized];
  if (EURO_COUNTRIES.has(normalized)) return "EUR";
  return "USD";
}

export function getRegionLang(code) {
  const normalized = normalizeCountryCode(code, { allowWorld: true });
  if (normalized === WORLD_CODE) return "tr";
  return COUNTRY_OVERRIDES[normalized]?.lang || "en";
}

const sortedCountries = COUNTRY_CODES
  .filter((code) => !PINNED_COUNTRIES.includes(code))
  .sort((a, b) => displayCountryName(a).localeCompare(displayCountryName(b), "tr"));

export const REGIONS = [
  WORLD_CODE,
  ...PINNED_COUNTRIES,
  ...sortedCountries
].map((code) => {
  if (code === WORLD_CODE) {
    return { code: WORLD_CODE, name: "Tüm Dünya", flag: "🌐", currency: "TRY", lang: "tr", isWorld: true };
  }
  return {
    code,
    name: displayCountryName(code),
    flag: flagForCountry(code),
    currency: getRegionCurrency(code),
    lang: getRegionLang(code)
  };
});

export function getCitiesForCountry(countryCode) {
  const code = String(countryCode || "").trim().toUpperCase();
  if (code === WORLD_CODE) {
    return [...new Set(Object.values(CITIES_BY_COUNTRY).flat())].sort((a, b) => a.localeCompare(b, "tr"));
  }
  if (!isKnownCountryCode(code)) return [];
  return CITIES_BY_COUNTRY[code] || [];
}

export { DEFAULT_COUNTRY, WORLD_CODE };
