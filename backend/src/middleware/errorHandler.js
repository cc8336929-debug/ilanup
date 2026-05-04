/**
 * Global Error Handler Middleware
 * gelistirme.txt raporu §2.1: Hata mesajlarının kullanıcı dostu olmaması giderildi
 * – Mongoose E11000 (unique violation) → anlaşılır mesaj
 * – Multer dosya boyutu hatası → anlaşılır mesaj
 * – Validation error → alan bazlı mesaj
 */

export function globalErrorHandler(err, req, res, _next) {
  // Zaten yanıt gönderilmişse dokunma
  if (res.headersSent) return;

  console.error(`❌ [${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err.message || err);

  // ── Mongoose Unique Constraint (E11000) ──
  if (err.code === 11000 || err.name === "MongoServerError" && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "alan";
    const friendlyFields = {
      email: "Bu e-posta adresi zaten kayıtlı",
      phone: "Bu telefon numarası zaten kayıtlı",
      slug: "Bu başlıkla ilan zaten mevcut, lütfen farklı bir başlık deneyin"
    };
    return res.status(409).json({
      message: friendlyFields[field] || `Bu ${field} zaten kullanılıyor`
    });
  }

  // ── Mongoose Validation Error ──
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      message: messages.join(", ") || "Doğrulama hatası"
    });
  }

  // ── Mongoose Cast Error (geçersiz ObjectId vb.) ──
  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Geçersiz veri formatı"
    });
  }

  // ── Multer dosya boyutu hatası ──
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      message: "Dosya boyutu çok büyük. Maksimum 5MB desteklenmektedir"
    });
  }

  // ── Multer dosya sayısı hatası ──
  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({
      message: "Beklenmeyen dosya alanı. En fazla 10 fotoğraf yükleyebilirsiniz"
    });
  }

  // ── Multer genel hataları ──
  if (err.name === "MulterError") {
    return res.status(400).json({
      message: err.message || "Dosya yükleme hatası"
    });
  }

  // ── JWT Hataları ──
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      message: "Geçersiz token, lütfen tekrar giriş yapın"
    });
  }

  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      message: "Token süresi dolmuş, lütfen tekrar giriş yapın"
    });
  }

  // ── Genel Hata ──
  const statusCode = err.statusCode || err.status || 500;
  const message = statusCode === 500
    ? "Sunucu hatası, lütfen daha sonra tekrar deneyin"
    : (err.message || "Bir hata oluştu");

  return res.status(statusCode).json({ message });
}
