import mongoose from "mongoose";

const DAMAGE_STATUS_VALUES = ["original", "local_painted", "painted", "changed"];
const damagePartStatus = () => ({
  type: String,
  enum: DAMAGE_STATUS_VALUES,
  default: "original"
});

// gelistirme.txt §2.3: year alanına üst limit (güncel yıl + 1) eklendi
const CURRENT_YEAR = new Date().getFullYear();

const listingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Başlık zorunludur"],
      trim: true,
      minlength: 5,
      maxlength: 120
    },
    slug: {
      type: String,
      required: true,
      unique: true
    },
    description: {
      type: String,
      required: [true, "Açıklama zorunludur"],
      trim: true,
      minlength: 20,
      maxlength: 3000
    },
    category: {
      type: String,
      enum: ["property", "vehicle", "shopping"],
      required: [true, "Kategori zorunludur"]
    },
    listingType: {
      type: String,
      enum: ["sale", "rent"],
      default: "sale"
    },
    price: {
      type: Number,
      required: [true, "Fiyat zorunludur"],
      min: 0
    },
    currency: {
      type: String,
      enum: ["TRY", "USD", "EUR", "GBP", "SAR", "AED"],
      default: "TRY"
    },
    negotiable: {
      type: Boolean,
      default: false
    },
    // gelistirme.txt §2.3: Boş string yerine null varsayılan
    condition: {
      type: String,
      enum: ["new", "used", null],
      default: null
    },
    country: {
      type: String,
      default: "TR",
      uppercase: true,
      minlength: 2,
      maxlength: 2,
      trim: true
    },
    city: {
      type: String,
      required: [true, "Şehir zorunludur"],
      trim: true
    },
    district: {
      type: String,
      required: [true, "İlçe zorunludur"],
      trim: true
    },
    neighborhood: {
      type: String,
      trim: true,
      default: ""
    },
    regions: {
      type: [String],
      default: ["TR"],
      index: true
    },
    language: {
      type: String,
      default: "tr",
      trim: true
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (v) => v.length <= 10,
        message: "En fazla 10 fotoğraf yüklenebilir"
      }
    },
    contactName: {
      type: String,
      required: true,
      trim: true
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },
    featured: {
      type: Boolean,
      default: false
    },
    viewCount: {
      type: Number,
      default: 0
    },
    // gelistirme.txt §3: İlan istatistikleri – favorilere eklenme sayısı
    favoriteCount: {
      type: Number,
      default: 0
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    rejectionReason: {
      type: String,
      default: ""
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    },
    // gelistirme.txt §2.3: Slug için benzersizlik sayacı
    slugCounter: {
      type: Number,
      default: 0
    },

    propertyDetails: {
      propertyType: { type: String, default: "" },      // daire, villa, arsa, müstakil, işyeri, rezidans
      grossArea: { type: Number, default: 0 },
      netArea: { type: Number, default: 0 },
      roomCount: { type: String, default: "" },
      buildingAge: { type: String, default: "" },
      floor: { type: String, default: "" },
      totalFloors: { type: Number, default: 0 },
      furnished: { type: Boolean, default: false },
      balcony: { type: Boolean, default: false },
      elevator: { type: Boolean, default: false },
      garage: { type: Boolean, default: false },
      garden: { type: Boolean, default: false },
      pool: { type: Boolean, default: false },
      securitySystem: { type: Boolean, default: false },
      heatingType: { type: String, default: "" },        // doğalgaz, kombi, merkezi, soba, klima, yerden
      deed: { type: String, default: "" },               // kat mülkiyeti, kat irtifakı, hisseli, müstakil
      deedStatus: { type: String, default: "" },
      facing: { type: String, default: "" },             // kuzey, güney, doğu, batı, güneydoğu, vb
      parkingType: { type: String, default: "" },        // açık, kapalı, yok
      bathroomCount: { type: String, default: "" },
      kitchenType: { type: String, default: "" },
      usageStatus: { type: String, default: "" },
      siteName: { type: String, default: "" },
      dues: { type: Number, default: 0 },
      energyCertificate: { type: String, default: "" },
      sellerType: { type: String, default: "" },
      creditEligible: { type: Boolean, default: false },
      exchangeAccepted: { type: Boolean, default: false },
      withinSite: { type: Boolean, default: false },     // site içi
      smartHome: { type: Boolean, default: false },
      facadeFeatures: { type: [String], default: [] },
      propertyInteriorFeatures: { type: [String], default: [] },
      propertyExteriorFeatures: { type: [String], default: [] },
      neighborhoodFeatures: { type: [String], default: [] },
      transportationFeatures: { type: [String], default: [] },
      viewFeatures: { type: [String], default: [] },
      housingTypeFeatures: { type: [String], default: [] },
      accessibilityFeatures: { type: [String], default: [] }
    },

    vehicleDetails: {
      brand: { type: String, default: "" },
      series: { type: String, default: "" },
      model: { type: String, default: "" },
      // gelistirme.txt §2.3: year alanına üst limit (güncel yıl + 1) eklendi
      year: { type: Number, default: 0, max: [CURRENT_YEAR + 1, `Yıl en fazla ${CURRENT_YEAR + 1} olabilir`] },
      km: { type: Number, default: 0, min: [0, "Kilometre negatif olamaz"] },
      fuelType: { type: String, default: "" },
      transmission: { type: String, default: "" },
      vehicleCondition: { type: String, default: "ikinci_el" },
      color: { type: String, default: "" },
      bodyType: { type: String, default: "" },           // sedan, hatchback, suv, coupe, cabrio, minivan, pickup
      engineCC: { type: Number, default: 0 },
      engineHP: { type: Number, default: 0 },
      tractionType: { type: String, default: "" },       // FWD, RWD, AWD, 4WD
      hasAccident: { type: Boolean, default: false },
      hasPaint: { type: Boolean, default: false },
      heavyDamageRegistered: { type: Boolean, default: false },
      isTradeIn: { type: Boolean, default: false },
      plateCity: { type: String, default: "" },
      plateNationality: { type: String, default: "turkiye_tr" },
      sellerType: { type: String, default: "" },
      warranty: { type: Boolean, default: false },
      // gelistirme.txt §2.3: seatCount null varsayılan
      seatCount: { type: Number, default: null },
      // gelistirme.txt §2.2: Ekspertiz raporu
      expertiseReport: { type: String, default: "" },
      drivetrain: { type: String, default: "" },
      safetyFeatures: { type: [String], default: [] },
      interiorFeatures: { type: [String], default: [] },
      exteriorFeatures: { type: [String], default: [] },
      multimediaFeatures: { type: [String], default: [] },
      damageParts: {
        frontBumper: damagePartStatus(),
        frontHood: damagePartStatus(),
        roof: damagePartStatus(),
        frontRightMudguard: damagePartStatus(),
        frontRightDoor: damagePartStatus(),
        rearRightDoor: damagePartStatus(),
        rearRightMudguard: damagePartStatus(),
        frontLeftMudguard: damagePartStatus(),
        frontLeftDoor: damagePartStatus(),
        rearLeftDoor: damagePartStatus(),
        rearLeftMudguard: damagePartStatus(),
        rearHood: damagePartStatus(),
        rearBumper: damagePartStatus()
      }
    },

    // Otomatik ilan üretim sistemi
    autoGenerated: { type: Boolean, default: false },
    publishAt: { type: Date, default: null },

    shoppingDetails: {
      shoppingCategory: { type: String, default: "" }, // Elektronik, Bilgisayar, Cep Telefonu, Ev Aletleri, Giyim vs.
      condition: { type: String, default: "" },        // Sıfır, İkinci El, Yenilenmiş
      brand: { type: String, default: "" },
      model: { type: String, default: "" },
      warranty: { type: Boolean, default: false },
      shipping: { type: String, default: "" },         // Alıcı Öder, Satıcı Öder, Elden Teslim
      isTradeIn: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

listingSchema.index({ city: 1, category: 1, status: 1 });
listingSchema.index({ owner: 1 });
listingSchema.index({ createdAt: -1 });
listingSchema.index({ title: "text", description: "text" });
listingSchema.index({ regions: 1, status: 1 });
listingSchema.index({ country: 1 });
listingSchema.index({ price: 1 });
// slug unique index: schema'daki unique:true otomatik oluşturur, ayrıca tanımlamaya gerek yok
// gelistirme.txt §3: İstatistik sorguları için
listingSchema.index({ viewCount: -1 });
listingSchema.index({ favoriteCount: -1 });

export default mongoose.model("Listing", listingSchema);
