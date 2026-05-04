/**
 * Input Validation Middleware
 * gelistirme.txt raporu §2.1: express-validator ile girdi doğrulama
 */
import { body, validationResult } from "express-validator";

// Validation hata dönüş fonksiyonu
export function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    return res.status(400).json({
      message: messages[0],
      errors: messages
    });
  }
  next();
}

// ── Kayıt Doğrulama ──
export const validateRegister = [
  body("name")
    .trim()
    .notEmpty().withMessage("İsim zorunludur")
    .isLength({ min: 2, max: 60 }).withMessage("İsim 2–60 karakter arasında olmalıdır"),
  body("email")
    .trim()
    .notEmpty().withMessage("E-posta zorunludur")
    .isEmail().withMessage("Geçerli bir e-posta adresi girin")
    .normalizeEmail(),
  body("phone")
    .trim()
    .notEmpty().withMessage("Telefon numarası zorunludur"),
  body("password")
    .notEmpty().withMessage("Şifre zorunludur")
    .isLength({ min: 6 }).withMessage("Şifre en az 6 karakter olmalıdır"),
  body("country")
    .trim()
    .notEmpty().withMessage("Ülke zorunludur"),
  handleValidationErrors
];

// ── Giriş Doğrulama ──
export const validateLogin = [
  body("email")
    .trim()
    .notEmpty().withMessage("E-posta zorunludur")
    .isEmail().withMessage("Geçerli bir e-posta adresi girin"),
  body("password")
    .notEmpty().withMessage("Şifre zorunludur"),
  handleValidationErrors
];

// ── Şifre Değiştir Doğrulama ──
export const validateChangePassword = [
  body("currentPassword")
    .notEmpty().withMessage("Mevcut şifre zorunludur"),
  body("newPassword")
    .notEmpty().withMessage("Yeni şifre zorunludur")
    .isLength({ min: 6 }).withMessage("Yeni şifre en az 6 karakter olmalıdır"),
  handleValidationErrors
];

// ── Şifre Sıfırlama Talebi ──
export const validateForgotPassword = [
  body("email")
    .trim()
    .notEmpty().withMessage("E-posta zorunludur")
    .isEmail().withMessage("Geçerli bir e-posta adresi girin"),
  handleValidationErrors
];

// ── Şifre Sıfırlama ──
export const validateResetPassword = [
  body("password")
    .notEmpty().withMessage("Şifre zorunludur")
    .isLength({ min: 6 }).withMessage("Şifre en az 6 karakter olmalıdır"),
  handleValidationErrors
];

// ── Profil Güncelleme ──
export const validateProfileUpdate = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 60 }).withMessage("İsim 2–60 karakter arasında olmalıdır"),
  body("phone")
    .optional()
    .trim(),
  body("city")
    .optional()
    .trim(),
  body("country")
    .optional()
    .trim()
    .isLength({ min: 2, max: 2 }).withMessage("Ülke kodu 2 karakter olmalıdır"),
  handleValidationErrors
];

// ── İlan Şikayeti Doğrulama ──
export const validateReport = [
  body("listingId")
    .notEmpty().withMessage("İlan ID zorunludur")
    .isMongoId().withMessage("Geçersiz ilan ID"),
  body("reason")
    .trim()
    .notEmpty().withMessage("Şikayet sebebi zorunludur")
    .isIn(["spam", "fake", "inappropriate", "wrong_price", "duplicate", "other"])
    .withMessage("Geçersiz şikayet sebebi"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage("Açıklama en fazla 500 karakter olabilir"),
  handleValidationErrors
];
