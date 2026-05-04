import express from "express";
import mongoose from "mongoose";
import Listing from "../models/Listing.js";
import Favorite from "../models/Favorite.js";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { authMiddleware, optionalAuth } from "../middleware/auth.js";
import { makeSlug, makeUniqueSlug } from "../utils/slugify.js";
import { upload } from "../middleware/upload.js";
import { getRegionCurrency, isKnownCountryCode, normalizeCountryCode, WORLD_CODE } from "../data/locations.js";
import { uploadLimiter } from "../middleware/security.js";

const router = express.Router();

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toFiniteNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

const ALLOWED_CURRENCIES = new Set(["TRY", "USD", "EUR", "GBP", "SAR", "AED"]);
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

function normalizeCurrency(value, fallback = "TRY") {
  const currency = String(value || "").trim().toUpperCase();
  return ALLOWED_CURRENCIES.has(currency) ? currency : fallback;
}

function textOrEmpty(value) {
  return String(value || "").trim();
}

function booleanFrom(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  return !!value;
}

function numberOrZero(value) {
  const number = toFiniteNumber(value);
  return number === null ? 0 : number;
}

function stringArray(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => textOrEmpty(item)).filter(Boolean))];
}

function normalizeDamageParts(value, { required = false } = {}) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : null;
  if (!source) {
    if (required) throw new Error("Arac parca durumlari zorunludur");
    return {};
  }

  return DAMAGE_PART_KEYS.reduce((parts, key) => {
    const status = String(source[key] || "").trim();
    if (!DAMAGE_STATUS_VALUES.has(status)) {
      throw new Error("Tum arac parca durumlarini secin");
    }
    parts[key] = status;
    return parts;
  }, {});
}

function normalizeVehicleDetails(value, { requireDamageParts = false } = {}) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const damageParts = normalizeDamageParts(source.damageParts, { required: requireDamageParts });
  const damageStatuses = Object.values(damageParts);
  const hasAnyNonOriginal = damageStatuses.some((status) => status !== "original");
  const hasChangedPart = damageStatuses.some((status) => status === "changed");

  return {
    brand: textOrEmpty(source.brand),
    series: textOrEmpty(source.series),
    model: textOrEmpty(source.model),
    year: numberOrZero(source.year),
    km: numberOrZero(source.km),
    fuelType: textOrEmpty(source.fuelType),
    transmission: textOrEmpty(source.transmission),
    vehicleCondition: textOrEmpty(source.vehicleCondition) || "ikinci_el",
    color: textOrEmpty(source.color),
    bodyType: textOrEmpty(source.bodyType),
    engineCC: numberOrZero(source.engineCC),
    engineHP: numberOrZero(source.engineHP),
    tractionType: textOrEmpty(source.tractionType || source.drivetrain),
    hasAccident: hasChangedPart || booleanFrom(source.hasAccident),
    hasPaint: hasAnyNonOriginal || booleanFrom(source.hasPaint),
    heavyDamageRegistered: booleanFrom(source.heavyDamageRegistered),
    isTradeIn: booleanFrom(source.isTradeIn),
    plateCity: textOrEmpty(source.plateCity),
    plateNationality: textOrEmpty(source.plateNationality) || "turkiye_tr",
    sellerType: textOrEmpty(source.sellerType),
    warranty: booleanFrom(source.warranty),
    seatCount: numberOrZero(source.seatCount),
    drivetrain: textOrEmpty(source.drivetrain || source.tractionType),
    safetyFeatures: stringArray(source.safetyFeatures),
    interiorFeatures: stringArray(source.interiorFeatures),
    exteriorFeatures: stringArray(source.exteriorFeatures),
    multimediaFeatures: stringArray(source.multimediaFeatures),
    damageParts
  };
}

function normalizePropertyDetails(value = {}) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const exteriorFeatures = stringArray(source.propertyExteriorFeatures);
  const parkingType = textOrEmpty(source.parkingType);

  return {
    propertyType: textOrEmpty(source.propertyType) || "daire",
    grossArea: numberOrZero(source.grossArea),
    netArea: numberOrZero(source.netArea),
    roomCount: textOrEmpty(source.roomCount),
    buildingAge: textOrEmpty(source.buildingAge),
    floor: textOrEmpty(source.floor),
    totalFloors: numberOrZero(source.totalFloors),
    furnished: booleanFrom(source.furnished),
    balcony: booleanFrom(source.balcony),
    elevator: booleanFrom(source.elevator),
    garage: booleanFrom(source.garage) || (!!parkingType && parkingType !== "yok"),
    garden: booleanFrom(source.garden),
    pool: booleanFrom(source.pool) || exteriorFeatures.some((item) => ["acik_havuz", "kapali_havuz", "mustakil_havuz"].includes(item)),
    securitySystem: booleanFrom(source.securitySystem) || exteriorFeatures.includes("kamera") || exteriorFeatures.includes("guvenlik_24"),
    heatingType: textOrEmpty(source.heatingType),
    deed: textOrEmpty(source.deed || source.deedStatus),
    deedStatus: textOrEmpty(source.deedStatus || source.deed),
    facing: textOrEmpty(source.facing),
    parkingType,
    bathroomCount: textOrEmpty(source.bathroomCount),
    kitchenType: textOrEmpty(source.kitchenType),
    usageStatus: textOrEmpty(source.usageStatus),
    siteName: textOrEmpty(source.siteName),
    dues: numberOrZero(source.dues),
    energyCertificate: textOrEmpty(source.energyCertificate),
    sellerType: textOrEmpty(source.sellerType),
    creditEligible: booleanFrom(source.creditEligible),
    exchangeAccepted: booleanFrom(source.exchangeAccepted),
    withinSite: booleanFrom(source.withinSite),
    smartHome: booleanFrom(source.smartHome) || stringArray(source.propertyInteriorFeatures).includes("akilli_ev"),
    facadeFeatures: stringArray(source.facadeFeatures),
    propertyInteriorFeatures: stringArray(source.propertyInteriorFeatures),
    propertyExteriorFeatures: exteriorFeatures,
    neighborhoodFeatures: stringArray(source.neighborhoodFeatures),
    transportationFeatures: stringArray(source.transportationFeatures),
    viewFeatures: stringArray(source.viewFeatures),
    housingTypeFeatures: stringArray(source.housingTypeFeatures),
    accessibilityFeatures: stringArray(source.accessibilityFeatures)
  };
}

function normalizeShoppingDetails(value = {}) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    shoppingCategory: textOrEmpty(source.shoppingCategory),
    condition: textOrEmpty(source.condition),
    brand: textOrEmpty(source.brand),
    model: textOrEmpty(source.model),
    shipping: textOrEmpty(source.shipping),
    warranty: booleanFrom(source.warranty),
    isTradeIn: booleanFrom(source.isTradeIn)
  };
}

function hasFilledValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function validateVehicleDetails(details, raw = {}) {
  if (!details.brand || !details.model || !details.year || details.year < 1900 || !hasFilledValue(raw.km) || details.km < 0) {
    return "Arac marka, model, yil ve kilometre bilgileri zorunludur";
  }
  return "";
}

function applyNumberRange(query, field, minValue, maxValue) {
  const min = toFiniteNumber(minValue);
  const max = toFiniteNumber(maxValue);
  if (min === null && max === null) return;

  query[field] = {};
  if (min !== null) query[field].$gte = min;
  if (max !== null) query[field].$lte = max;
}

function sanitizeUploadPaths(images) {
  if (!Array.isArray(images)) return [];

  return images
    .map((src) => String(src || "").trim())
    .filter((src) =>
      src.startsWith("https://res.cloudinary.com/") ||
      /^\/uploads\/[a-zA-Z0-9._/-]+$/.test(src)
    )
    .slice(0, 30);
}
function normalizeRegions(regions, fallbackCountry = "TR") {
  const values = Array.isArray(regions) ? regions : [fallbackCountry];
  const clean = values
    .map((region) => String(region || "").trim().toUpperCase())
    .filter((region) => isKnownCountryCode(region));
  return clean.length ? [...new Set(clean)] : [String(fallbackCountry || "TR").toUpperCase()];
}

function addAndClause(query, clause) {
  if (!query.$and) query.$and = [];
  query.$and.push(clause);
}

function countryRegionClause(countries) {
  const clean = [...new Set(countries.filter(Boolean))];
  const clauses = [
    { country: { $in: clean } },
    { regions: { $in: clean } }
  ];

  if (clean.includes("TR")) {
    clauses.push(
      { country: { $exists: false } },
      { country: "" },
      { regions: { $exists: false } },
      { regions: { $size: 0 } }
    );
  }

  return { $or: clauses };
}

function canViewListing(listing, user) {
  if (listing.status === "approved") return true;
  if (!user) return false;
  if (user.role === "admin") return true;

  const ownerId = listing.owner?._id || listing.owner;
  return ownerId?.toString() === user.id;
}

async function sendListingDetail(req, res, query) {
  const listing = await Listing.findOne(query)
    .populate("owner", "name phone city createdAt listingCount");

  if (!listing || !canViewListing(listing, req.user)) {
    return res.status(404).json({ message: "İlan bulunamadı" });
  }

  await Listing.findByIdAndUpdate(listing._id, { $inc: { viewCount: 1 } });
  listing.viewCount += 1;

  let isFavorited = false;
  if (req.user) {
    const fav = await Favorite.findOne({ user: req.user.id, listing: listing._id });
    isFavorited = !!fav;
  }

  return res.json({ listing, isFavorited });
}

// Fotoğraf yükle
router.post("/upload-images", authMiddleware, uploadLimiter, upload.array("images", 30), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "Dosya yüklenmedi" });
    }

    const origin = `${req.protocol}://${req.get("host")}`;
    const urls = Array.isArray(req.files) ? req.files.map((f) => f.path).filter(Boolean) : [];
    return res.json({ urls });
  } catch (error) {
    return res.status(500).json({ message: "Yükleme hatası", error: error.message });
  }
});

// İlan oluştur
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      listingType,
      price,
      currency,
      negotiable,
      condition,
      country,
      city,
      district,
      neighborhood,
      regions,
      language,
      images,
      contactName,
      contactPhone,
      propertyDetails,
      vehicleDetails
    } = req.body;

    const required = [title, description, category, city, district, contactName, contactPhone];
    if (required.some((f) => !f) || price === undefined || price === null || price === "") {
      return res.status(400).json({ message: "Zorunlu alanlar eksik" });
    }

    const numericPrice = toFiniteNumber(price);
    if (numericPrice === null || numericPrice < 0) {
      return res.status(400).json({ message: "Fiyat gecersiz" });
    }

   if (!["property", "vehicle", "shopping"].includes(category)) {
     return res.status(400).json({ message: "Kategori gecersiz" });
   }
    const safeListingType = listingType || "sale";
    if (!["sale", "rent"].includes(safeListingType)) {
      return res.status(400).json({ message: "Ilan turu gecersiz" });
    }

    const safeCountry = normalizeCountryCode(country || req.user.country || "TR", { fallback: "" });
    if (!safeCountry || !isKnownCountryCode(safeCountry)) {
      return res.status(400).json({ message: "Gecerli bir ulke secin" });
    }

    let safeVehicleDetails = {};
    let safePropertyDetails = {};
    if (category === "vehicle") {
      try {
        safeVehicleDetails = normalizeVehicleDetails(vehicleDetails, { requireDamageParts: true });
      } catch (error) {
        return res.status(400).json({ message: error.message });
      }

      const vehicleError = validateVehicleDetails(safeVehicleDetails, vehicleDetails || {});
      if (vehicleError) {
        return res.status(400).json({ message: vehicleError });
      }
    }
    if (category === "property") {
      safePropertyDetails = normalizePropertyDetails(propertyDetails);
    }

    const status = "approved";

    let slugBase = "";
    if (category === "vehicle") {
      slugBase = `${city}-${safeVehicleDetails.brand}-${safeVehicleDetails.model}-${safeVehicleDetails.year}-${safeListingType === "rent" ? "kiralik" : "satilik"}-${Date.now().toString().slice(-5)}`;
    } else if (category === "property") {
      slugBase = `${city}-${district}-${safePropertyDetails.roomCount}-${safePropertyDetails.propertyType}-${safeListingType === "rent" ? "kiralik" : "satilik"}-${Date.now().toString().slice(-5)}`;
    } else if (category === "shopping") {
      slugBase = `${city}-${req.body.shoppingDetails?.shoppingCategory || "esya"}-${req.body.shoppingDetails?.brand || ""}-${req.body.shoppingDetails?.model || ""}-${req.body.shoppingDetails?.condition === "sifir" ? "sifir" : "ikinci-el"}-${Date.now().toString().slice(-5)}`;
    } else {
      slugBase = `${title}-${city}-${Date.now().toString().slice(-5)}`;
    }
    const uniqueSlug = await makeUniqueSlug(slugBase, "");

    const listing = await Listing.create({
      title: title.trim(),
      slug: uniqueSlug,
      description: description.trim(),
      category,
      listingType: safeListingType,
      price: numericPrice,
      currency: normalizeCurrency(currency, getRegionCurrency(safeCountry)),
      negotiable: !!negotiable,
      condition: condition || undefined,
      country: safeCountry,
      city: city.trim(),
      district: district.trim(),
      neighborhood: neighborhood?.trim() || "",
      regions: normalizeRegions(regions, safeCountry),
      language: language || "tr",
      images: sanitizeUploadPaths(images),
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      propertyDetails: category === "property" ? safePropertyDetails : {},
      vehicleDetails: category === "vehicle" ? safeVehicleDetails : {},
      shoppingDetails: category === "shopping" ? normalizeShoppingDetails(req.body.shoppingDetails) : {},
      owner: req.user.id,
      status
    });

    await User.findByIdAndUpdate(req.user.id, { $inc: { listingCount: 1 } });

    return res.status(201).json({
      message: "Ilan olusturuldu ve yayina alindi",
      listing
    });
  } catch (error) {
      console.error("LISTING CREATE ERROR:", error);
      console.error("BODY:", req.body);
      return res.status(500).json({ message: "Sunucu hatası", error: error.message });
    }
});

// İlanları listele – GELİŞMİŞ FİLTRELEME
router.get("/", optionalAuth, async (req, res) => {
  try {
    const {
      category,
      country,
      region,
      city,
      district,
      listingType,
      minPrice,
      maxPrice,
      currency,
      search,
      page = 1,
      limit = 12,
      sort = "newest",
      condition,
      negotiable,
      // Araç filtreleri
      brand,
      model,
      fuelType,
      transmission,
      minYear,
      maxYear,
      minKm,
      maxKm,
      plateCity,
      color,
      bodyType,
      tractionType,
      warranty,
      seatCount,
      minHP,
      maxHP,
      minCC,
      maxCC,
      hasAccident,
      hasPaint,
      isTradeIn,
      // Emlak filtreleri
      propertyType,
      roomCount,
      furnished,
      minArea,
      maxArea,
      minGrossArea,
      maxGrossArea,
      minBuildingAge,
      maxBuildingAge,
      minFloor,
      maxFloor,
      heatingType,
      deed,
      facing,
      parkingType,
      creditEligible,
      exchangeAccepted,
      elevator,
      balcony,
      garden,
      pool,
      garage,
      securitySystem,
      withinSite,
      smartHome,
      // Alışveriş filtreleri
      shoppingCategory,
      shoppingBrand,
      shoppingWarranty,
      shoppingTradeIn
    } = req.query;

    const query = { status: "approved" };

    // Bölge filtresi – kullanıcı hangi bölgeden bakıyorsa o bölgenin ilanlarını görür
    if (region) {
      const regionList = region
        .split(",")
        .map(r => r.trim().toUpperCase())
        .filter(r => r !== WORLD_CODE && isKnownCountryCode(r));
      if (regionList.length) addAndClause(query, countryRegionClause(regionList));
    }

    if (category) query.category = category;
    if (listingType) query.listingType = listingType;
    if (country) {
      const safeCountry = normalizeCountryCode(country, { allowWorld: true, fallback: "" });
      if (safeCountry && safeCountry !== WORLD_CODE) addAndClause(query, countryRegionClause([safeCountry]));
    }
    if (city) query.city = new RegExp(`^${escapeRegex(city)}$`, "i");
    if (district) query.district = new RegExp(`^${escapeRegex(district)}$`, "i");

    // Fiyat
    applyNumberRange(query, "price", minPrice, maxPrice);
    if (currency) query.currency = currency;

    // Durum & Pazarlık
    if (condition) query.condition = condition;
    if (negotiable === "true") query.negotiable = true;

    // Arama
    if (search) {
      const searchRegex = { $regex: escapeRegex(search), $options: "i" };
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { city: searchRegex },
        { district: searchRegex }
      ];
    }

    // ── ARAÇ FİLTRELERİ ──
    if (brand) {
      const brands = brand.split(",").map(b => new RegExp(escapeRegex(b.trim()), "i"));
      query["vehicleDetails.brand"] = { $in: brands };
    }
    if (model) query["vehicleDetails.model"] = new RegExp(escapeRegex(model.trim()), "i");
    if (plateCity) query["vehicleDetails.plateCity"] = new RegExp(`^${escapeRegex(plateCity.trim())}$`, "i");
    if (fuelType) {
      const fuels = fuelType.split(",");
      query["vehicleDetails.fuelType"] = fuels.length > 1 ? { $in: fuels } : fuels[0];
    }
    if (transmission) {
      const trans = transmission.split(",");
      query["vehicleDetails.transmission"] = trans.length > 1 ? { $in: trans } : trans[0];
    }
    if (color) {
      const colors = color.split(",").map(c => new RegExp(escapeRegex(c.trim()), "i"));
      query["vehicleDetails.color"] = { $in: colors };
    }
    if (bodyType) {
      const bodies = bodyType.split(",");
      query["vehicleDetails.bodyType"] = bodies.length > 1 ? { $in: bodies } : bodies[0];
    }
    if (tractionType) query["vehicleDetails.tractionType"] = tractionType;
    if (warranty === "true") query["vehicleDetails.warranty"] = true;
    const seatCountNumber = toFiniteNumber(seatCount);
    if (seatCountNumber !== null) query["vehicleDetails.seatCount"] = seatCountNumber;
    if (hasAccident === "false") query["vehicleDetails.hasAccident"] = false;
    if (hasPaint === "false") query["vehicleDetails.hasPaint"] = false;
    if (isTradeIn === "true") query["vehicleDetails.isTradeIn"] = true;

    applyNumberRange(query, "vehicleDetails.year", minYear, maxYear);
    applyNumberRange(query, "vehicleDetails.km", minKm, maxKm);
    applyNumberRange(query, "vehicleDetails.engineHP", minHP, maxHP);
    applyNumberRange(query, "vehicleDetails.engineCC", minCC, maxCC);

    // ── EMLAK FİLTRELERİ ──
    if (propertyType) {
      const types = propertyType.split(",");
      query["propertyDetails.propertyType"] = types.length > 1 ? { $in: types } : types[0];
    }
    if (roomCount) {
      const rooms = roomCount.split(",");
      query["propertyDetails.roomCount"] = rooms.length > 1 ? { $in: rooms } : rooms[0];
    }
    if (furnished === "true") query["propertyDetails.furnished"] = true;
    if (heatingType) {
      const heats = heatingType.split(",");
      query["propertyDetails.heatingType"] = heats.length > 1 ? { $in: heats } : heats[0];
    }
    if (deed) query["propertyDetails.deed"] = deed;
    if (facing) query["propertyDetails.facing"] = facing;
    if (parkingType) query["propertyDetails.parkingType"] = parkingType;
    if (creditEligible === "true") query["propertyDetails.creditEligible"] = true;
    if (exchangeAccepted === "true") query["propertyDetails.exchangeAccepted"] = true;
    if (elevator === "true") query["propertyDetails.elevator"] = true;
    if (balcony === "true") query["propertyDetails.balcony"] = true;
    if (garden === "true") query["propertyDetails.garden"] = true;
    if (pool === "true") query["propertyDetails.pool"] = true;
    if (garage === "true") query["propertyDetails.garage"] = true;
    if (securitySystem === "true") query["propertyDetails.securitySystem"] = true;
    if (withinSite === "true") query["propertyDetails.withinSite"] = true;
    if (smartHome === "true") query["propertyDetails.smartHome"] = true;

    applyNumberRange(query, "propertyDetails.netArea", minArea, maxArea);
    applyNumberRange(query, "propertyDetails.grossArea", minGrossArea, maxGrossArea);
    applyNumberRange(query, "propertyDetails.buildingAge", minBuildingAge, maxBuildingAge);
    const minFloorNumber = toFiniteNumber(minFloor);
    const maxFloorNumber = toFiniteNumber(maxFloor);
    if (minFloorNumber !== null || maxFloorNumber !== null) {
      // floor is stored as string, so ignore non-numeric values while filtering.
      const floorNumber = (fallback) => ({
        $convert: {
          input: "$propertyDetails.floor",
          to: "int",
          onError: fallback,
          onNull: fallback
        }
      });
      const floorConditions = [];
      if (minFloorNumber !== null) {
        floorConditions.push({
          $expr: { $gte: [floorNumber(-999999), minFloorNumber] }
        });
      }
      if (maxFloorNumber !== null) {
        floorConditions.push({
          $expr: { $lte: [floorNumber(999999), maxFloorNumber] }
        });
      }
      if (floorConditions.length) {
        if (!query.$and) query.$and = [];
        query.$and.push(...floorConditions);
      }
    }

    // ── ALIŞVERİŞ FİLTRELERİ ──
    if (shoppingCategory) query["shoppingDetails.shoppingCategory"] = shoppingCategory;
    if (shoppingBrand) query["shoppingDetails.brand"] = new RegExp(escapeRegex(shoppingBrand.trim()), "i");
    if (shoppingWarranty === "true") query["shoppingDetails.warranty"] = true;
    if (shoppingTradeIn === "true") query["shoppingDetails.isTradeIn"] = true;

    const sortMap = {
      newest: { featured: -1, createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { featured: -1, price: 1 },
      price_desc: { featured: -1, price: -1 },
      popular: { featured: -1, viewCount: -1 }
    };

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(50, Math.max(1, Number(limit) || 12));
    const skip = (pageNumber - 1) * limitNumber;

    const [listings, total] = await Promise.all([
      Listing.find(query)
        .sort(sortMap[sort] || sortMap.newest)
        .skip(skip)
        .limit(limitNumber)
        .select("title slug description price currency city district neighborhood country regions images category listingType createdAt vehicleDetails propertyDetails featured viewCount condition negotiable"),
      Listing.countDocuments(query)
    ]);

    return res.json({
      listings,
      pagination: {
        total,
        page: pageNumber,
        pages: Math.ceil(total / limitNumber),
        limit: limitNumber
      }
    });
  } catch (error) {
    return res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// Kendi ilanlarım
router.get("/user/my-listings", authMiddleware, async (req, res) => {
  try {
    const listings = await Listing.find({ owner: req.user.id })
      .sort({ createdAt: -1 })
      .select("title slug price city district status createdAt images category viewCount listingType regions currency");

    return res.json(listings);
  } catch (error) {
    return res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// Favorilerim
router.get("/user/favorites", authMiddleware, async (req, res) => {
  try {
    const favs = await Favorite.find({ user: req.user.id })
      .populate("listing", "title slug price city district images category status createdAt listingType currency")
      .sort({ createdAt: -1 });
    const listings = favs
      .map((f) => f.listing)
      .filter((listing) => listing && listing.status === "approved");

    return res.json(listings);
  } catch (error) {
    return res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

router.get("/by-id/:id", optionalAuth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "İlan bulunamadı" });
    }

    return sendListingDetail(req, res, { _id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: "İlan getirilemedi", error: error.message });
  }
});

// Tek ilan getir
router.get("/:slug", optionalAuth, async (req, res) => {
  try {
    return sendListingDetail(req, res, { slug: req.params.slug });
  } catch (error) {
    return res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// İlan güncelle
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "İlan bulunamadı" });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "İlan bulunamadı" });

    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: "Bu ilanı düzenleme yetkiniz yok" });
    }

    const allowedFields = [
      "title",
      "description",
      "price",
      "currency",
      "country",
      "city",
      "district",
      "neighborhood",
      "images",
      "contactName",
      "contactPhone",
      "listingType",
      "propertyDetails",
      "vehicleDetails",
      "regions",
      "negotiable",
      "condition",
      "language"
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    ["title", "description", "city", "district", "neighborhood", "contactName", "contactPhone", "language"].forEach((field) => {
      if (updates[field] !== undefined) updates[field] = String(updates[field]).trim();
    });

    if (updates.country !== undefined) {
      const safeCountry = normalizeCountryCode(updates.country, { fallback: "" });
      if (!safeCountry || !isKnownCountryCode(safeCountry)) {
        return res.status(400).json({ message: "Gecerli bir ulke secin" });
      }
      updates.country = safeCountry;
    }

    if (updates.price !== undefined) {
      const numericPrice = toFiniteNumber(updates.price);
      if (numericPrice === null || numericPrice < 0) {
        return res.status(400).json({ message: "Fiyat gecersiz" });
      }
      updates.price = numericPrice;
    }

    if (updates.currency !== undefined) {
      updates.currency = normalizeCurrency(updates.currency, listing.currency || getRegionCurrency(updates.country || listing.country || "TR"));
    }

    if (updates.listingType !== undefined && !["sale", "rent"].includes(updates.listingType)) {
      return res.status(400).json({ message: "Ilan turu gecersiz" });
    }

    if (updates.images !== undefined) {
      updates.images = sanitizeUploadPaths(updates.images);
    }

    if (updates.vehicleDetails !== undefined) {
      if (listing.category === "vehicle") {
        const rawVehicleDetails = updates.vehicleDetails || {};
        try {
          updates.vehicleDetails = normalizeVehicleDetails(rawVehicleDetails, { requireDamageParts: true });
        } catch (error) {
          return res.status(400).json({ message: error.message });
        }

        const vehicleError = validateVehicleDetails(updates.vehicleDetails, rawVehicleDetails);
        if (vehicleError) {
          return res.status(400).json({ message: vehicleError });
        }
      } else {
        updates.vehicleDetails = {};
      }
    }

    if (updates.propertyDetails !== undefined) {
      updates.propertyDetails = listing.category === "property" ? normalizePropertyDetails(updates.propertyDetails) : {};
    }

    if (updates.regions !== undefined) {
      updates.regions = normalizeRegions(updates.regions, updates.country || listing.country || "TR");
    }
    if (updates.country !== undefined && updates.regions === undefined) {
      updates.regions = normalizeRegions([updates.country], updates.country);
    }

    // gelistirme.txt §2.3: SEO dostu slug üretimi
    if (updates.title || updates.city || updates.category) {
      let slugBase = "";
      const cat = updates.category || listing.category;
      const tCity = updates.city || listing.city;
      const tListType = updates.listingType || listing.listingType;
      
      if (cat === "vehicle") {
        const vBrand = updates.vehicleDetails?.brand || listing.vehicleDetails?.brand || "";
        const vModel = updates.vehicleDetails?.model || listing.vehicleDetails?.model || "";
        const vYear = updates.vehicleDetails?.year || listing.vehicleDetails?.year || "";
        slugBase = `${tCity}-${vBrand}-${vModel}-${vYear}-${tListType === "rent" ? "kiralik" : "satilik"}-${Date.now().toString().slice(-5)}`;
      } else if (cat === "property") {
        const pDist = updates.district || listing.district || "";
        const pRooms = updates.propertyDetails?.roomCount || listing.propertyDetails?.roomCount || "";
        const pType = updates.propertyDetails?.propertyType || listing.propertyDetails?.propertyType || "";
        slugBase = `${tCity}-${pDist}-${pRooms}-${pType}-${tListType === "rent" ? "kiralik" : "satilik"}-${Date.now().toString().slice(-5)}`;
      } else if (cat === "shopping") {
        const sCat = updates.shoppingDetails?.shoppingCategory || listing.shoppingDetails?.shoppingCategory || "esya";
        const sBrand = updates.shoppingDetails?.brand || listing.shoppingDetails?.brand || "";
        const sModel = updates.shoppingDetails?.model || listing.shoppingDetails?.model || "";
        const sCond = updates.shoppingDetails?.condition || listing.shoppingDetails?.condition || "ikinci-el";
        slugBase = `${tCity}-${sCat}-${sBrand}-${sModel}-${sCond === "sifir" ? "sifir" : "ikinci-el"}-${Date.now().toString().slice(-5)}`;
      } else {
        slugBase = `${updates.title || listing.title}-${tCity}-${Date.now().toString().slice(-5)}`;
      }
      updates.slug = await makeUniqueSlug(slugBase, "");
    }

    updates.status = "approved";
    updates.rejectionReason = "";

    const updated = await Listing.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    return res.json({
      message: "Ilan guncellendi ve yayinda",
      listing: updated
    });
  } catch (error) {
    return res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// İlan sil
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "İlan bulunamadı" });
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "İlan bulunamadı" });

    if (listing.owner.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Bu ilanı silme yetkiniz yok" });
    }

    await listing.deleteOne();
    await User.findByIdAndUpdate(listing.owner, { $inc: { listingCount: -1 } });
    await Favorite.deleteMany({ listing: listing._id });

    return res.json({ message: "İlan silindi" });
  } catch (error) {
    return res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// Favori ekle/çıkar
router.post("/:id/favorite", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "İlan bulunamadı" });
    }

    const listing = await Listing.findOne({ _id: req.params.id, status: "approved" });
    if (!listing) return res.status(404).json({ message: "İlan bulunamadı" });

    const existing = await Favorite.findOne({ user: req.user.id, listing: req.params.id });

    if (existing) {
      await existing.deleteOne();
      // gelistirme.txt §3: favoriteCount güncelle
      await Listing.findByIdAndUpdate(req.params.id, { $inc: { favoriteCount: -1 } });
      return res.json({ message: "Favorilerden çıkarıldı", isFavorited: false });
    }

    await Favorite.create({ user: req.user.id, listing: req.params.id });
    // gelistirme.txt §3: favoriteCount güncelle
    await Listing.findByIdAndUpdate(req.params.id, { $inc: { favoriteCount: 1 } });
    return res.json({ message: "Favorilere eklendi", isFavorited: true });
  } catch (error) {
    return res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// gelistirme.txt §3: İLAN İSTATİSTİKLERİ (sahibi için)
router.get("/stats/:id", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Ilan bulunamadi" });

    const listing = await Listing.findById(req.params.id).select("owner viewCount favoriteCount createdAt");
    if (!listing) return res.status(404).json({ message: "Ilan bulunamadi" });

    // Sadece ilan sahibi veya admin görebilir
    const isOwner = String(listing.owner) === String(req.user.id);
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) return res.status(403).json({ message: "Yetkiniz yok" });

    // Bu ilana gelen mesaj sayısı
    const messageCount = await Message.countDocuments({ listing: req.params.id });

    // Bu ilanı kaç kişi favorilemiş
    const favoritedByCount = await Favorite.countDocuments({ listing: req.params.id });

    // Günlük görüntülenme trendi (son 7 gün için basitleştirilmiş)
    const daysSinceCreation = Math.max(1, Math.ceil((Date.now() - new Date(listing.createdAt).getTime()) / (24 * 60 * 60 * 1000)));
    const avgDailyViews = Math.round((listing.viewCount || 0) / daysSinceCreation * 10) / 10;

    res.json({
      listingId: listing._id,
      viewCount: listing.viewCount || 0,
      favoriteCount: listing.favoriteCount || 0,
      favoritedByCount,
      messageCount,
      avgDailyViews,
      daysSinceCreation
    });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

export default router;
