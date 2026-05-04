/**
 * Security middleware – Helmet, Rate-Limit, Mongo Sanitize
 * gelistirme.txt raporu §2.1: Helmet, rate-limit ve sanitizasyon eksikliği giderildi
 */
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";

// ── Helmet ───────────────────────────────────────────────
// HTTP başlıklarını sertleştir (X-Content-Type-Options, X-Frame-Options vb.)
export const helmetMiddleware = helmet({
  contentSecurityPolicy: false,         // Statik frontend dosyaları inline script kullanıyor
  crossOriginEmbedderPolicy: false,     // Fotoğraf yükleme için gerekli
  crossOriginResourcePolicy: { policy: "cross-origin" } // Uploads'tan cross-origin resim okuma
});

// ── Rate Limiter (Genel) ─────────────────────────────────
// Tüm endpoint'ler için dakikada 100 istek
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 dakika
  max: 200,                   // Pencere başına max istek
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Çok fazla istek gönderildi, lütfen 15 dakika sonra tekrar deneyin"
  }
});

// ── Auth Rate Limiter ────────────────────────────────────
// Login, register, forgot-password gibi kritik endpoint'ler için sıkı limit
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 dakika
  max: 15,                     // 15 dakikada en fazla 15 deneme
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Çok fazla giriş denemesi, lütfen 15 dakika sonra tekrar deneyin"
  }
});

// ── Dosya Yükleme Rate Limiter ───────────────────────────
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Çok fazla dosya yükleme denemesi, lütfen biraz bekleyin"
  }
});

// ── Mongo Sanitize ───────────────────────────────────────
// NoSQL injection koruması – $gt, $ne gibi operatörleri temizler
export const mongoSanitizeMiddleware = mongoSanitize({
  replaceWith: "_",
  onSanitize: ({ req, key }) => {
    console.warn(`⚠️ NoSQL injection denemesi tespit edildi: ${key} – IP: ${req.ip}`);
  }
});

// ── HTTPS Redirect (Production) ──────────────────────────
// gelistirme.txt §2.1: Üretim ortamında TLS zorunluluğu
export function httpsRedirect(req, res, next) {
  if (
    process.env.NODE_ENV === "production" &&
    req.headers["x-forwarded-proto"] !== "https" &&
    !req.secure
  ) {
    return res.redirect(301, `https://${req.headers.host}${req.url}`);
  }
  next();
}

// ── Güvenli Çerez Ayarları ───────────────────────────────
// gelistirme.txt §2.1: httpOnly, secure çerez bayrakları
export const secureCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 gün
};

