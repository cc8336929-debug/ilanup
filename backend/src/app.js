import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/auth.routes.js";
import listingRoutes from "./routes/listing.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import reportRoutes from "./routes/report.routes.js";
import messageRoutes from "./routes/message.routes.js";
import { REGIONS as ALL_REGIONS, getCitiesForCountry } from "./data/locations.js";
import { corsOrigin } from "./config/cors.js";
import {
  helmetMiddleware,
  globalLimiter,
  mongoSanitizeMiddleware,
  httpsRedirect
} from "./middleware/security.js";
import { globalErrorHandler } from "./middleware/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, "../../frontend");

const app = express();

// ── Güvenlik Katmanı (gelistirme.txt §2.1) ──
app.set("trust proxy", 1);                 // Reverse proxy arkasında çalışma desteği
app.disable("x-powered-by");              // Fingerprint azaltma
app.use(httpsRedirect);                     // Production'da HTTPS zorunlu
app.use(helmetMiddleware);                  // HTTP başlıklarını sertleştir
app.use(globalLimiter);                     // Genel rate-limit

app.use(cors({
  origin: corsOrigin,
  credentials: true
}));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ── NoSQL Injection Koruması (gelistirme.txt §2.1) ──
app.use(mongoSanitizeMiddleware);

app.use("/uploads", express.static(path.join(__dirname, "../uploads"), {
  setHeaders(res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
  }
}));

app.get("/uploads/:filename", (req, res) => {
  if (!/^[a-zA-Z0-9._-]+$/.test(req.params.filename || "")) {
    return res.status(404).json({ message: "Gorsel bulunamadi" });
  }
  res
    .type("image/svg+xml")
    .send(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="#f1f3f5"/><text x="320" y="210" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="28" fill="#8a8f98">Gorsel yok</text></svg>`);
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, message: "API çalışıyor 🚀", timestamp: new Date() });
});

app.get("/api/regions", (_req, res) => {
  res.json(ALL_REGIONS);
});

app.get("/api/cities", (_req, res) => {
  res.json(getCitiesForCountry("TR"));
});

app.get("/api/cities/:countryCode", (req, res) => {
  res.json(getCitiesForCountry(req.params.countryCode));
});

app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/messages", messageRoutes);

app.get("/ilan/:slug", (req, res) => {
  res.sendFile(path.join(frontendDir, "pages/listing-detail.html"));
});

app.get("/sitemap.xml", async (req, res) => {
  try {
    const Listing = (await import("./models/Listing.js")).default;
    const listings = await Listing.find({ status: "approved" }).select("slug updatedAt").limit(5000).lean();

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    listings.forEach(l => {
      xml += `  <url>\n`;
      xml += `    <loc>https://ilanup.com/ilan/${l.slug}</loc>\n`;
      xml += `    <lastmod>${new Date(l.updatedAt).toISOString()}</lastmod>\n`;
      xml += `  </url>\n`;
    });

    xml += `</urlset>`;

    res.header("Content-Type", "application/xml");
    res.send(xml);
  } catch (error) {
    res.status(500).send("Sitemap generation error");
  }
});

const SEO_CATEGORIES = ["emlak", "arac", "alisveris", "property", "vehicle", "shopping"];

app.get("/:city/:category", (req, res, next) => {
  if (SEO_CATEGORIES.includes(req.params.category.toLowerCase())) {
    return res.sendFile(path.join(frontendDir, "pages/listings.html"));
  }
  next();
});

app.get("/:category", (req, res, next) => {
  if (SEO_CATEGORIES.includes(req.params.category.toLowerCase())) {
    return res.sendFile(path.join(frontendDir, "pages/listings.html"));
  }
  next();
});

app.use(express.static(frontendDir));

app.use((_req, res) => {
  res.status(404).json({ message: "Endpoint bulunamadı" });
});

// ── Global Hata Yakalayıcı (gelistirme.txt §2.1 & §2.3) ──
app.use(globalErrorHandler);

export default app;
