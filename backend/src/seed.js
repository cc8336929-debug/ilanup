import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Listing from "./models/Listing.js";
import { makeSlug } from "./utils/slugify.js";

dotenv.config();

const DEMO_LISTINGS = [
  {
    title: "Adana Seyhan'da 3+1 Satılık Daire",
    description: "Seyhan ilçesinde, merkezi konumda, 120m² brüt, 100m² net, 3+1 daire. Asansörlü bina, doğal gaz, kombi ısıtma. Kapalı otopark. Son kat olmayıp 4. katta yer almaktadır.",
    category: "property",
    listingType: "sale",
    price: 2800000,
    city: "Adana",
    district: "Seyhan",
    neighborhood: "Çınarlı",
    propertyDetails: { grossArea: 120, netArea: 100, roomCount: "3+1", buildingAge: 8, floor: "4", totalFloors: 8, furnished: false, elevator: true }
  },
  {
    title: "İstanbul Kadıköy 2+1 Kiralık Daire",
    description: "Kadıköy'de ulaşıma yakın, eşyalı, 2+1 kiralık daire. Metro ve vapur iskelelerine yürüme mesafesinde. Balkonlu, güneş gören.",
    category: "property",
    listingType: "rent",
    price: 25000,
    city: "İstanbul",
    district: "Kadıköy",
    neighborhood: "Moda",
    propertyDetails: { grossArea: 90, netArea: 80, roomCount: "2+1", buildingAge: 15, floor: "3", totalFloors: 6, furnished: true, elevator: false, balcony: true }
  },
  {
    title: "2022 Toyota Corolla 1.8 Hybrid Satılık",
    description: "Sıfırdan bozulmamış, hasarsız, boyasız Toyota Corolla Hybrid. İlk sahibinden, tam servis bakımlı. Tüm donanımlar mevcut.",
    category: "vehicle",
    listingType: "sale",
    price: 980000,
    city: "Ankara",
    district: "Çankaya",
    vehicleDetails: { brand: "Toyota", model: "Corolla", year: 2022, km: 28000, fuelType: "hibrit", transmission: "otomatik", color: "Beyaz", bodyType: "sedan", engineCC: 1800, engineHP: 122, hasAccident: false, hasPaint: false }
  },
  {
    title: "2019 Volkswagen Passat 1.6 TDI Satılık",
    description: "Passat 1.6 TDI DSG, Highline paket, full donanım. Hasarsız boyasız, kasko ve muayenesi tam.",
    category: "vehicle",
    listingType: "sale",
    price: 750000,
    city: "İzmir",
    district: "Konak",
    vehicleDetails: { brand: "Volkswagen", model: "Passat", year: 2019, km: 95000, fuelType: "dizel", transmission: "otomatik", color: "Gri", bodyType: "sedan", hasAccident: false }
  },
  {
    title: "Antalya Konyaaltı'nda Satılık Villa",
    description: "Konyaaltı'nda özel havuzlu, 4+1 müstakil villa. 350m² kullanım alanı, büyük bahçe, garaj. Deniz manzaralı, yüksek güvenlikli site içinde.",
    category: "property",
    listingType: "sale",
    price: 12500000,
    city: "Antalya",
    district: "Konyaaltı",
    propertyDetails: { grossArea: 400, netArea: 350, roomCount: "4+1", buildingAge: 3, floor: "müstakil", furnished: false, garden: true, pool: true, garage: true }
  },
  {
    title: "2020 BMW 3.20i First Edition Satılık",
    description: "BMW 3 Serisi 320i First Edition, panoramik cam tavan, deri koltuk, HUD, tüm paketler dolu. Hasarsız.",
    category: "vehicle",
    listingType: "sale",
    price: 1450000,
    city: "İstanbul",
    district: "Beşiktaş",
    vehicleDetails: { brand: "BMW", model: "3 Serisi", year: 2020, km: 52000, fuelType: "benzin", transmission: "otomatik", color: "Siyah", bodyType: "sedan", engineCC: 2000, engineHP: 184 }
  },
  {
    title: "Bursa Nilüfer'de 1+1 Kiralık Daire",
    description: "Nilüfer'de öğrenci veya çifte uygun, 55m² 1+1 kiralık daire. Eşyasız, doğal gaz, güvenlikli site.",
    category: "property",
    listingType: "rent",
    price: 12000,
    city: "Bursa",
    district: "Nilüfer",
    propertyDetails: { grossArea: 60, netArea: 55, roomCount: "1+1", buildingAge: 5, floor: "2", totalFloors: 5, furnished: false, elevator: true }
  },
  {
    title: "2021 Renault Clio 1.0 TCe Satılık",
    description: "Clio 5. nesil, 1.0 TCe 100 beygir, Joy paket. Az kullanılmış, bakımlı, LPG'siz saf benzin.",
    category: "vehicle",
    listingType: "sale",
    price: 520000,
    city: "Adana",
    district: "Çukurova",
    vehicleDetails: { brand: "Renault", model: "Clio", year: 2021, km: 41000, fuelType: "benzin", transmission: "manuel", color: "Kırmızı", bodyType: "hatchback" }
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB bağlandı");

    // Admin kullanıcı oluştur
    const adminExists = await User.findOne({ email: "admin@ilanplatform.com" });
    if (!adminExists) {
      const hashed = await bcrypt.hash("admin123", 12);
      await User.create({
        name: "Admin",
        email: "admin@ilanplatform.com",
        phone: "+905551234567",
        password: hashed,
        role: "admin",
        isVerified: true
      });
      console.log("✅ Admin kullanıcı oluşturuldu");
      console.log("   E-posta: admin@ilanplatform.com");
      console.log("   Şifre:   admin123");
    }

    // Demo kullanıcı
    let demoUser = await User.findOne({ email: "demo@ilanplatform.com" });
    if (!demoUser) {
      const hashed = await bcrypt.hash("demo123", 12);
      demoUser = await User.create({
        name: "Demo Kullanıcı",
        email: "demo@ilanplatform.com",
        phone: "+905559876543",
        password: hashed,
        city: "İstanbul"
      });
      console.log("✅ Demo kullanıcı oluşturuldu");
    }

    // Demo ilanları
    const existingCount = await Listing.countDocuments();
    if (existingCount === 0) {
      const listingsWithOwner = DEMO_LISTINGS.map((l) => ({
        ...l,
        slug: makeSlug(`${l.title}-${Date.now()}-${Math.random()}`),
        contactName: demoUser.name,
        contactPhone: demoUser.phone,
        owner: demoUser._id,
        status: "approved"
      }));

      await Listing.insertMany(listingsWithOwner);
      await User.findByIdAndUpdate(demoUser._id, { listingCount: DEMO_LISTINGS.length });
      console.log(`✅ ${DEMO_LISTINGS.length} demo ilan eklendi`);
    }

    console.log("\n🎉 Seed tamamlandı!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seed hatası:", error);
    process.exit(1);
  }
}

seed();
