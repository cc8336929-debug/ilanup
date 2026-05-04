/**
 * gelistirme.txt §2.3: Production/staging ortamları için API URL çözümleme
 * Öncelik sırası:
 *   1. window.ILAN_API_ORIGIN (global override)
 *   2. <meta name="api-origin"> etiketi
 *   3. Aynı host + :3000 (development fallback)
 */
export const API_ORIGIN = "";
export const API_BASE = "/api";
const API_TIMEOUT_MS = 4000;
const LOCAL_LISTINGS_KEY = "ilanup_local_listings";

const FALLBACK_CITIES = [
  "Adana", "Ankara", "Antalya", "Bursa", "Hatay", "Istanbul", "Izmir", "Kocaeli", "Konya", "Samsun", "Trabzon"
];
const DAMAGE_PART_KEYS = [
  "frontBumper",
  "frontHood",
  "roof",
  "frontRightMudguard",
  "frontRightDoor",
  "rearRightDoor",
  "rearRightMudguard",
  "frontLeftMudguard",
  "frontLeftDoor",
  "rearLeftDoor",
  "rearLeftMudguard",
  "rearHood",
  "rearBumper"
];
const DAMAGE_STATUS_VALUES = new Set(["original", "local_painted", "painted", "changed"]);

function readLocalListings() {
  try {
    const raw = localStorage.getItem(LOCAL_LISTINGS_KEY);
    const listings = raw ? JSON.parse(raw) : [];
    return Array.isArray(listings) ? listings : [];
  } catch {
    return [];
  }
}

function writeLocalListings(listings) {
  localStorage.setItem(LOCAL_LISTINGS_KEY, JSON.stringify(listings));
}

function slugifyLocal(value) {
  return String(value || "ilan")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/Ä±/g, "i")
    .replace(/ÄŸ/g, "g")
    .replace(/Ã¼/g, "u")
    .replace(/ÅŸ/g, "s")
    .replace(/Ã¶/g, "o")
    .replace(/Ã§/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "ilan";
}

function normalizeListing(listing) {
  const now = new Date().toISOString();
  const id = listing?._id || listing?.id || `local-${Date.now()}`;
  return {
    ...listing,
    _id: id,
    slug: listing?.slug || `${slugifyLocal(listing?.title)}-${id}`,
    status: listing?.status || "approved",
    featured: !!listing?.featured,
    viewCount: Number(listing?.viewCount || 0),
    images: Array.isArray(listing?.images) ? listing.images : [],
    vehicleDetails: listing?.vehicleDetails || {},
    propertyDetails: listing?.propertyDetails || {},
    country: String(listing?.country || listing?.owner?.country || "TR").toUpperCase(),
    regions: Array.isArray(listing?.regions) && listing.regions.length ? listing.regions : [String(listing?.country || "TR").toUpperCase()],
    createdAt: listing?.createdAt || now,
    updatedAt: listing?.updatedAt || now
  };
}

function saveLocalListing(listing) {
  const normalized = normalizeListing(listing);
  const listings = readLocalListings();
  const next = [normalized, ...listings.filter((item) => item._id !== normalized._id && item.slug !== normalized.slug)];
  writeLocalListings(next);
  return normalized;
}

function removeLocalListing(id) {
  writeLocalListings(readLocalListings().filter((item) => item._id !== id && item.slug !== id));
}

function localUserOwns(listing) {
  const user = getUser();
  if (!user) return false;
  const ownerId = listing.owner?._id || listing.owner?.id || listing.owner || listing.ownerId;
  return !!ownerId && (String(ownerId) === String(user.id) || String(ownerId) === String(user._id));
}

function validateLocalVehiclePayload(body) {
  if (body?.category !== "vehicle") return;
  const details = body.vehicleDetails || {};
  const damageParts = details.damageParts || {};
  const year = Number(details.year);
  const km = Number(details.km);
  const hasAllDamageParts = DAMAGE_PART_KEYS.every((key) => DAMAGE_STATUS_VALUES.has(damageParts[key]));

  if (!details.brand || !details.model || !Number.isFinite(year) || year < 1900 || !Number.isFinite(km) || km < 0) {
    throw new Error("Arac marka, model, yil ve kilometre bilgileri zorunludur");
  }
  if (!hasAllDamageParts) {
    throw new Error("Tum arac parca durumlarini secin");
  }
}

function filterLocalListings(params) {
  let listings = readLocalListings().map(normalizeListing).filter((item) => item.status === "approved");

  // ── TEMEL FİLTRELER ──
  if (params.get("category")) listings = listings.filter((item) => item.category === params.get("category"));
  if (params.get("listingType")) listings = listings.filter((item) => item.listingType === params.get("listingType"));
  if (params.get("city")) listings = listings.filter((item) => String(item.city || "").toLocaleLowerCase("tr-TR") === params.get("city").toLocaleLowerCase("tr-TR"));
  if (params.get("district")) listings = listings.filter((item) => String(item.district || "").toLocaleLowerCase("tr-TR") === params.get("district").toLocaleLowerCase("tr-TR"));
  if (params.get("condition")) listings = listings.filter((item) => item.condition === params.get("condition"));
  if (params.get("negotiable") === "true") listings = listings.filter((item) => item.negotiable === true);
  const requestedRegion = (params.get("country") || params.get("region") || "").toUpperCase();
  if (requestedRegion && requestedRegion !== "WORLD") {
    listings = listings.filter((item) => item.country === requestedRegion || item.regions?.includes(requestedRegion));
  }

  // Fiyat
  const minPrice = Number(params.get("minPrice") || 0);
  const maxPrice = Number(params.get("maxPrice") || 0);
  if (minPrice) listings = listings.filter((item) => Number(item.price || 0) >= minPrice);
  if (maxPrice) listings = listings.filter((item) => Number(item.price || 0) <= maxPrice);

  // ── ARAÇ FİLTRELERİ ──
  if (params.get("brand")) listings = listings.filter((item) => String(item.vehicleDetails?.brand || "").toLocaleLowerCase("tr-TR").includes(params.get("brand").toLocaleLowerCase("tr-TR")));
  if (params.get("model")) listings = listings.filter((item) => String(item.vehicleDetails?.model || "").toLocaleLowerCase("tr-TR").includes(params.get("model").toLocaleLowerCase("tr-TR")));
  if (params.get("plateCity")) listings = listings.filter((item) => String(item.vehicleDetails?.plateCity || "").toLocaleLowerCase("tr-TR") === params.get("plateCity").toLocaleLowerCase("tr-TR"));
  if (params.get("fuelType")) listings = listings.filter((item) => item.vehicleDetails?.fuelType === params.get("fuelType"));
  if (params.get("transmission")) listings = listings.filter((item) => item.vehicleDetails?.transmission === params.get("transmission"));
  if (params.get("color")) listings = listings.filter((item) => String(item.vehicleDetails?.color || "").toLocaleLowerCase("tr-TR") === params.get("color").toLocaleLowerCase("tr-TR"));
  if (params.get("bodyType")) listings = listings.filter((item) => item.vehicleDetails?.bodyType === params.get("bodyType"));
  if (params.get("tractionType")) listings = listings.filter((item) => item.vehicleDetails?.tractionType === params.get("tractionType") || item.vehicleDetails?.drivetrain === params.get("tractionType"));
  if (params.get("seatCount")) listings = listings.filter((item) => Number(item.vehicleDetails?.seatCount || 0) >= Number(params.get("seatCount")));
  if (params.get("warranty") === "true") listings = listings.filter((item) => item.vehicleDetails?.warranty === true);
  if (params.get("hasAccident") === "false") listings = listings.filter((item) => item.vehicleDetails?.hasAccident === false);
  if (params.get("hasPaint") === "false") listings = listings.filter((item) => item.vehicleDetails?.hasPaint === false);
  if (params.get("isTradeIn") === "true") listings = listings.filter((item) => item.vehicleDetails?.isTradeIn === true);

  const minYear = Number(params.get("minYear") || 0);
  const maxYear = Number(params.get("maxYear") || 0);
  if (minYear) listings = listings.filter((item) => Number(item.vehicleDetails?.year || 0) >= minYear);
  if (maxYear) listings = listings.filter((item) => Number(item.vehicleDetails?.year || 0) <= maxYear);
  const minKm = Number(params.get("minKm") || 0);
  if (minKm) listings = listings.filter((item) => Number(item.vehicleDetails?.km || 0) >= minKm);
  const maxKm = Number(params.get("maxKm") || 0);
  if (maxKm) listings = listings.filter((item) => Number(item.vehicleDetails?.km || 0) <= maxKm);
  const minHP = Number(params.get("minHP") || 0);
  const maxHP = Number(params.get("maxHP") || 0);
  if (minHP) listings = listings.filter((item) => Number(item.vehicleDetails?.engineHP || 0) >= minHP);
  if (maxHP) listings = listings.filter((item) => Number(item.vehicleDetails?.engineHP || 0) <= maxHP);
  const minCC = Number(params.get("minCC") || 0);
  const maxCC = Number(params.get("maxCC") || 0);
  if (minCC) listings = listings.filter((item) => Number(item.vehicleDetails?.engineCC || 0) >= minCC);
  if (maxCC) listings = listings.filter((item) => Number(item.vehicleDetails?.engineCC || 0) <= maxCC);

  // ── EMLAK FİLTRELERİ ──
  if (params.get("propertyType")) listings = listings.filter((item) => item.propertyDetails?.propertyType === params.get("propertyType"));
  if (params.get("roomCount")) listings = listings.filter((item) => item.propertyDetails?.roomCount === params.get("roomCount"));
  if (params.get("heatingType")) listings = listings.filter((item) => item.propertyDetails?.heatingType === params.get("heatingType"));
  if (params.get("deed")) listings = listings.filter((item) => item.propertyDetails?.deed === params.get("deed"));
  if (params.get("facing")) listings = listings.filter((item) => item.propertyDetails?.facing === params.get("facing"));
  if (params.get("parkingType")) listings = listings.filter((item) => item.propertyDetails?.parkingType === params.get("parkingType"));
  if (params.get("furnished") === "true") listings = listings.filter((item) => item.propertyDetails?.furnished === true);
  if (params.get("creditEligible") === "true") listings = listings.filter((item) => item.propertyDetails?.creditEligible === true);
  if (params.get("elevator") === "true") listings = listings.filter((item) => item.propertyDetails?.elevator === true);
  if (params.get("balcony") === "true") listings = listings.filter((item) => item.propertyDetails?.balcony === true);
  if (params.get("pool") === "true") listings = listings.filter((item) => item.propertyDetails?.pool === true);
  if (params.get("securitySystem") === "true") listings = listings.filter((item) => item.propertyDetails?.securitySystem === true);
  if (params.get("garden") === "true") listings = listings.filter((item) => item.propertyDetails?.garden === true);
  if (params.get("garage") === "true") listings = listings.filter((item) => item.propertyDetails?.garage === true);
  if (params.get("exchangeAccepted") === "true") listings = listings.filter((item) => item.propertyDetails?.exchangeAccepted === true);
  if (params.get("withinSite") === "true") listings = listings.filter((item) => item.propertyDetails?.withinSite === true);
  if (params.get("smartHome") === "true") listings = listings.filter((item) => item.propertyDetails?.smartHome === true);

  const minArea = Number(params.get("minArea") || 0);
  const maxArea = Number(params.get("maxArea") || 0);
  if (minArea) listings = listings.filter((item) => Number(item.propertyDetails?.netArea || 0) >= minArea);
  if (maxArea) listings = listings.filter((item) => Number(item.propertyDetails?.netArea || 0) <= maxArea);
  const minGrossArea = Number(params.get("minGrossArea") || 0);
  const maxGrossArea = Number(params.get("maxGrossArea") || 0);
  if (minGrossArea) listings = listings.filter((item) => Number(item.propertyDetails?.grossArea || 0) >= minGrossArea);
  if (maxGrossArea) listings = listings.filter((item) => Number(item.propertyDetails?.grossArea || 0) <= maxGrossArea);
  const minBuildingAge = Number(params.get("minBuildingAge") || 0);
  const maxBuildingAge = Number(params.get("maxBuildingAge") || 0);
  if (minBuildingAge) listings = listings.filter((item) => Number(item.propertyDetails?.buildingAge || 0) >= minBuildingAge);
  if (maxBuildingAge) listings = listings.filter((item) => Number(item.propertyDetails?.buildingAge || 0) <= maxBuildingAge);
  const minFloor = Number(params.get("minFloor") || 0);
  const maxFloor = Number(params.get("maxFloor") || 0);
  if (minFloor || maxFloor) {
    listings = listings.filter((item) => {
      const floor = Number.parseInt(item.propertyDetails?.floor, 10);
      if (!Number.isFinite(floor)) return false;
      if (minFloor && floor < minFloor) return false;
      if (maxFloor && floor > maxFloor) return false;
      return true;
    });
  }

  // ── ARAMA ──
  const search = params.get("search");
  if (search) {
    const needle = search.toLocaleLowerCase("tr-TR");
    listings = listings.filter((item) => [
      item.title, item.description, item.city, item.district, item.vehicleDetails?.plateCity,
      item.vehicleDetails?.brand, item.vehicleDetails?.model
    ].some((value) => String(value || "").toLocaleLowerCase("tr-TR").includes(needle)));
  }

  const sort = params.get("sort") || "newest";
  listings.sort((a, b) => {
    if (sort === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
    if (sort === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
    if (sort === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
    if (sort === "popular") return (Number(b.viewCount || 0) - Number(a.viewCount || 0));
    return (Number(b.featured) - Number(a.featured)) || (new Date(b.createdAt) - new Date(a.createdAt));
  });

  return listings;
}

function mergeListingResponses(remote, endpoint) {
  if (!endpoint.startsWith("/listings?")) return remote;

  const params = new URLSearchParams(endpoint.split("?")[1] || "");
  const localListings = filterLocalListings(params);
  const remoteListings = Array.isArray(remote?.listings) ? remote.listings : [];
  const merged = [...remoteListings];

  localListings.forEach((listing) => {
    if (!merged.some((item) => item._id === listing._id || item.slug === listing.slug)) merged.push(listing);
  });

  const page = Number(params.get("page") || remote?.pagination?.page || 1);
  const limit = Number(params.get("limit") || remote?.pagination?.limit || 12);
  return {
    listings: merged,
    pagination: {
      total: Math.max(remote?.pagination?.total || 0, merged.length),
      page,
      pages: Math.max(1, Math.ceil(merged.length / limit)),
      limit
    }
  };
}

function handleLocalApi(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  if (endpoint === "/cities") return FALLBACK_CITIES;

  // ── AUTH (backend yokken demo mod) ──────────────────────────────────────
  if (method === "POST" && endpoint === "/auth/login") {
    const { email, password } = JSON.parse(options.body || "{}");
    const users = JSON.parse(localStorage.getItem("ilanup_local_users") || "[]");
    const user = users.find(u => u.email === email?.toLowerCase());
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.password !== btoa(password || "")) throw new Error("Şifre hatalı");
    const token = "local_" + btoa(JSON.stringify({ id: user.id, email: user.email, role: user.role }));
    return { message: "Giris basarili", token, user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, city: user.city, country: user.country || "TR" } };
  }

  if (method === "POST" && endpoint === "/auth/register") {
    const { name, email, phone, password, city, country } = JSON.parse(options.body || "{}");
    if (!name || !email || !phone || !password || !country) throw new Error("Tum alanlar zorunludur");
    const users = JSON.parse(localStorage.getItem("ilanup_local_users") || "[]");
    if (users.find(u => u.email === email?.toLowerCase())) throw new Error("Bu e-posta zaten kayıtlı");
    const newUser = { id: "local_" + Date.now(), name: name.trim(), email: email.toLowerCase().trim(), phone, password: btoa(password), city: city || "", country: String(country || "TR").toUpperCase(), role: "user" };
    users.push(newUser);
    localStorage.setItem("ilanup_local_users", JSON.stringify(users));
    const token = "local_" + btoa(JSON.stringify({ id: newUser.id, email: newUser.email, role: newUser.role }));
    return { message: "Kayit basarili", token, user: { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: newUser.role, city: newUser.city, country: newUser.country } };
  }

  if (method === "GET" && endpoint === "/auth/me") {
    const user = getUser();
    if (!user) throw new Error("Oturum bulunamadı");
    return user;
  }

  if (method === "PUT" && endpoint === "/auth/me") {
    const updates = JSON.parse(options.body || "{}");
    const user = getUser();
    if (!user) throw new Error("Oturum bulunamadı");
    const merged = { ...user, ...updates };
    localStorage.setItem("user", JSON.stringify(merged));
    const users = JSON.parse(localStorage.getItem("ilanup_local_users") || "[]");
    const idx = users.findIndex(u => u.id === user.id || u.id === user._id);
    if (idx !== -1) { users[idx] = { ...users[idx], ...updates }; localStorage.setItem("ilanup_local_users", JSON.stringify(users)); }
    return { message: "Profil güncellendi", user: merged };
  }
  // ───────────────────────────────────────────────────────────────────────

  if (method === "GET" && endpoint.startsWith("/listings?")) {
    const params = new URLSearchParams(endpoint.split("?")[1] || "");
    const page = Math.max(1, Number(params.get("page") || 1));
    const limit = Math.max(1, Number(params.get("limit") || 12));
    const listings = filterLocalListings(params);
    const start = (page - 1) * limit;
    return {
      listings: listings.slice(start, start + limit),
      pagination: { total: listings.length, page, pages: Math.max(1, Math.ceil(listings.length / limit)), limit }
    };
  }

  if (method === "GET" && endpoint === "/listings/user/my-listings") {
    return readLocalListings().filter(localUserOwns);
  }

  if (method === "POST" && endpoint === "/listings") {
    const body = JSON.parse(options.body || "{}");
    validateLocalVehiclePayload(body);
    const user = getUser();
    const status = "approved";
    const listing = saveLocalListing({
      ...body,
      status,
      owner: user ? { _id: user.id || user._id, name: user.name, phone: user.phone, city: user.city, country: user.country, createdAt: new Date().toISOString() } : null
    });
    return {
      message: "Ilan olusturuldu ve yerel olarak yayina alindi",
      listing
    };
  }

  if (method === "DELETE" && endpoint.startsWith("/listings/")) {
    removeLocalListing(decodeURIComponent(endpoint.split("/").pop()));
    return { message: "Ilan silindi" };
  }

  if (method === "PUT" && endpoint.startsWith("/listings/")) {
    const id = decodeURIComponent(endpoint.split("/").pop());
    const updates = JSON.parse(options.body || "{}");
    const listings = readLocalListings();
    const idx = listings.findIndex(l => l._id === id);
    if (idx === -1) throw new Error("Ilan bulunamadi");
    if (!localUserOwns(listings[idx])) throw new Error("Bu ilanı düzenleme yetkiniz yok");
    validateLocalVehiclePayload({ ...listings[idx], ...updates });
    listings[idx] = { ...listings[idx], ...updates, status: "approved", rejectionReason: "", updatedAt: new Date().toISOString() };
    writeLocalListings(listings);
    return { message: "Ilan guncellendi", listing: listings[idx] };
  }

  if (method === "GET" && endpoint.startsWith("/listings/by-id/")) {
    const id = decodeURIComponent(endpoint.replace("/listings/by-id/", ""));
    const listing = readLocalListings().find((item) => item._id === id);
    if (listing) return { listing, isFavorited: false };
  }

  if (method === "GET" && endpoint.startsWith("/listings/")) {
    const rawSlug = endpoint.replace("/listings/", "").split("?")[0];
    const slug = decodeURIComponent(rawSlug);
    const allListings = readLocalListings();
    const listing = allListings.find((item) => item.slug === slug || item._id === slug)
      || allListings.find((item) => (item.slug || "").includes(slug) || slug.includes(item._id || "___"));
    if (listing) return { listing, isFavorited: false };
  }

  throw new Error("Backend baglantisi yok");
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const method = (options.method || "GET").toUpperCase();

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });
    const data = await response.json();
    if (!response.ok) {
      const canReadLocalListing =
        method === "GET" &&
        (endpoint.startsWith("/listings/by-id/") || (endpoint.startsWith("/listings/") && !endpoint.startsWith("/listings?")));
      if (canReadLocalListing) {
        try {
          return handleLocalApi(endpoint, options);
        } catch { }
      }
      const err = new Error(data.message || "Bir hata olustu");
      // Ek response alanlarını error objesine kopyala (örn. needsVerification)
      if (data.needsVerification) err.needsVerification = true;
      throw err;
    }

    if (method === "POST" && endpoint === "/listings" && data?.listing) {
      saveLocalListing(data.listing);
    }

    return mergeListingResponses(data, endpoint);
  } catch (err) {
    // If it's a known backend error (not a network issue), rethrow it
    if (err.message && !err.message.includes("Failed to fetch") && !err.message.includes("abort") && !err.message.includes("NetworkError") && err.name !== "AbortError" && err.name !== "TypeError") {
      throw err;
    }

    // Network Error - show warning and fallback to local storage
    if (!window._backendWarningShown) {
      console.warn("Backend ulaşılamıyor. Demo modu aktif edildi.");
      const toastContainer = document.getElementById("toastContainer");
      if (toastContainer) {
        showToast("Backend kapalı, demo modundasınız (port 3000 kapalı olabilir)", "error");
      }
      window._backendWarningShown = true;
    }

    return handleLocalApi(endpoint, options);
  } finally {
    clearTimeout(timeout);
  }
}

export function getToken() { return localStorage.getItem("token"); }
export function getUser() {
  const u = localStorage.getItem("user");
  return u ? JSON.parse(u) : null;
}
export function isLoggedIn() { return !!getToken(); }
export function isAdmin() { return getUser()?.role === "admin"; }

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  const inPagesDir = window.location.pathname.includes("/pages/");
  window.location.href = inPagesDir ? "../index.html" : "./index.html";
}

export function saveAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  if (user?.country && !localStorage.getItem("region")) {
    localStorage.setItem("region", String(user.country).toUpperCase());
  }
}

export function formatPrice(n, currency = "TRY") {
  const langMap = { TRY: "tr-TR", USD: "en-US", EUR: "de-DE", GBP: "en-GB", SAR: "ar-SA" };
  const locale = langMap[currency] || "tr-TR";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(n);
  } catch {
    const symbols = { TRY: "₺", USD: "$", EUR: "€", GBP: "£", SAR: "﷼" };
    return new Intl.NumberFormat("tr-TR").format(n) + " " + (symbols[currency] || currency);
  }
}

export function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  const lang = localStorage.getItem("lang") || "tr";
  if (lang === "tr") {
    if (m < 1) return "Az önce";
    if (m < 60) return `${m} dk önce`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} saat önce`;
    const d = Math.floor(h / 24);
    if (d < 30) return `${d} gün önce`;
    return new Date(dateStr).toLocaleDateString("tr-TR");
  }
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const localeMap = { tr: "tr-TR", en: "en-US", de: "de-DE", fr: "fr-FR", es: "es-ES", ar: "ar-SA" };
  return new Date(dateStr).toLocaleDateString(localeMap[lang] || "en-US");
}

export function categoryLabel(cat) {
  const lang = localStorage.getItem("lang") || "tr";
  if (lang === "tr") return cat === "property" ? "Emlak" : "Araç";
  return cat === "property" ? "Real Estate" : "Vehicles";
}
export function listingTypeLabel(t) {
  return t === "sale" ? "Satilik" : "Kiralik";
}

export function showToast(msg, type = "info") {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = "0"; toast.style.transition = ".3s"; setTimeout(() => toast.remove(), 300); }, 3000);
}

export function buildQueryString(params) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== null) q.set(k, v); });
  return q.toString();
}

export function getParam(key) {
  return new URLSearchParams(window.location.search).get(key) || "";
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[ch]));
}

export function escapeAttr(value) {
  return escapeHtml(value);
}

export function imageUrl(src) {
  const value = String(src || "").trim();
  if (!value) return "";
  // Dış URL'ler (Unsplash, Pexels, vb. stok fotoğraflar)
  if (/^https:\/\/.+\.(jpe?g|png|webp|avif|gif)/i.test(value)) return value;
  if (/^https:\/\/images\.unsplash\.com\//i.test(value)) return value;
  if (/^https:\/\/images\.pexels\.com\//i.test(value)) return value;
  if (/^[a-zA-Z0-9._/-]+\.(jpe?g|png|webp|avif|gif)$/i.test(value) && !value.includes('/')) {
    return `${API_ORIGIN}/uploads/${encodeURIComponent(value)}`;
  }
  if (/^\/uploads\/[a-zA-Z0-9._/-]+$/.test(value)) return `${API_ORIGIN}${encodeURI(value)}`;
  if (/^https?:\/\/(localhost|127\.0\.0\.1|\[?::1\]?):3000\/uploads\/[a-zA-Z0-9._/-]+$/i.test(value)) {
    return `${API_ORIGIN}${encodeURI(new URL(value).pathname)}`;
  }
  if (/^https?:\/\/[^/]+\/uploads\/[a-zA-Z0-9._/-]+$/i.test(value)) return encodeURI(value);
  if (/^data:image\/(png|jpe?g|webp|avif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  return "";
}

export function imgOrPlaceholder(images, cat) {
  const firstImage = Array.isArray(images) ? imageUrl(images[0]) : "";
  if (firstImage) {
    return `<img src="${escapeAttr(firstImage)}" alt="ilan" loading="lazy" onerror="this.outerHTML='<div class=&quot;listing-card-img-placeholder&quot;>Gorsel yok</div>'">`;
  }
  return `<div class="listing-card-img-placeholder">${cat === "property" ? "Ev" : "Arac"}</div>`;
}

export function getListingUrl(listing) {
  const prefix = window.location.pathname.includes("/pages/") ? "./" : "./pages/";
  if (!listing) return `${prefix}listing-detail.html`;

  const slug = listing.slug ? encodeURIComponent(listing.slug) : "";
  const id = listing._id || listing.id ? encodeURIComponent(listing._id || listing.id) : "";

  if (slug) {
    return `/ilan/${slug}`;
  }

  if (id) {
    return `${prefix}listing-detail.html?id=${id}`;
  }

  return `${prefix}listing-detail.html`;
}

export function cacheListingForDetail(listing) {
  if (!listing) return;
  try {
    const normalized = normalizeListing(listing);
    sessionStorage.setItem("selectedListingId", normalized._id || "");
    sessionStorage.setItem("selectedListingData", encodeURIComponent(JSON.stringify(normalized)));
  } catch { }
}

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swPath = window.location.pathname.includes('/pages/') ? '../sw.js' : './sw.js';
    //navigator.serviceWorker.register(swPath).catch(err => {
    //console.log('SW registration failed: ', err);
    //});
  });
}
