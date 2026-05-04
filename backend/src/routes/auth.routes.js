import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import sendEmail from "../utils/sendEmail.js";
import { authMiddleware } from "../middleware/auth.js";
import { isKnownCountryCode, normalizeCountryCode } from "../data/locations.js";
import { authLimiter } from "../middleware/security.js";
import {
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword,
  validateProfileUpdate
} from "../middleware/validate.js";

const router = express.Router();

function userPayload(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    city: user.city,
    country: user.country || "TR"
  };
}

function normalizePhone(phone, country = "TR") {
  const compact = String(phone || "").replace(/\s+/g, "");
  if (!compact) return "";
  if (compact.startsWith("+")) return compact;
  if (country === "TR") return compact.replace(/^0/, "+90");
  return compact;
}

// KAYIT – Rate limit + Validation (gelistirme.txt §2.1)
router.post("/register", authLimiter, validateRegister, async (req, res) => {
  try {
    const { name, email, phone, password, city, country } = req.body;

    const safeCountry = normalizeCountryCode(country, { fallback: "" });
    if (!safeCountry || !isKnownCountryCode(safeCountry)) {
      return res.status(400).json({ message: "Gecerli bir ulke secin" });
    }

    const phoneClean = normalizePhone(phone, safeCountry);

    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone: phoneClean }] });
    if (existing) {
      return res.status(409).json({ message: "Bu e-posta veya telefon numarası zaten kayıtlı" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // gelistirme.txt §2.2: E-posta doğrulama token üretimi
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedVerificationToken = crypto.createHash("sha256").update(verificationCode).digest("hex");

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phoneClean,
      password: hashedPassword,
      city: city || "",
      country: safeCountry,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationExpire: Date.now() + 24 * 60 * 60 * 1000 // 24 saat
    });

    // Doğrulama e-postası gönder
    try {
      await sendEmail({
        email: user.email,
        subject: "İlanUP - E-posta Doğrulama Kodu",
        message: `Merhaba ${user.name},\n\nHesabınızı doğrulamak için kodunuz:\n\n${verificationCode}\n\nBu kod 24 saat geçerlidir.\n\nİlanUP Ekibi`,
        html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#0d0f16;border-radius:16px;border:1px solid #1e2130;color:#e4e6ec">
          <h2 style="color:#00e87a;margin:0 0 18px">📧 E-posta Doğrulama Kodu</h2>
          <p>Merhaba <strong>${user.name}</strong>,</p>
          <p>Hesabınızı doğrulamak için aşağıdaki kodu kullanın:</p>
          <div style="font-size:32px;letter-spacing:4px;font-weight:bold;color:#00e87a;text-align:center;margin:24px 0;padding:16px;background:#1e2130;border-radius:8px;">${verificationCode}</div>
          <p style="color:#8b8fa3;font-size:13px">Bu kod 24 saat geçerlidir. Talebi siz yapmadıysanız bu e-postayı görmezden gelin.</p>
          <hr style="border:none;border-top:1px solid #1e2130;margin:20px 0">
          <p style="color:#8b8fa3;font-size:12px">İlanUP Ekibi</p>
        </div>`
      });
    } catch (emailErr) {
      console.error("Verification email send failed:", emailErr.message);
      await User.findByIdAndDelete(user._id);
      return res.status(500).json({ message: "Doğrulama e-postası gönderilemedi. Lütfen kayıt işlemini tekrar deneyin." });
    }
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Kayıt başarılı! Doğrulama bağlantısı e-posta adresinize gönderildi.",
      token,
      user: userPayload(user)
    });
  } catch (error) {
    // E11000 hatası global error handler'da yakalanacak
    if (error.code === 11000) throw error;
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// GİRİŞ – Rate limit + Validation (gelistirme.txt §2.1)
router.post("/login", authLimiter, validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı" });
    }

    if (user.isBanned) {
      return res.status(403).json({ message: "Hesabınız askıya alınmıştır" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Şifre hatalı" });
    }

    // gelistirme.txt §2.2: E-posta doğrulanmamışsa girişi engelle
    if (!user.isVerified) {
      return res.status(403).json({
        message: "Lütfen önce e-posta adresinizi doğrulayın. Doğrulama bağlantısı kayıt sırasında e-postanıza gönderildi.",
        needsVerification: true
      });
    }

    // gelistirme.txt §2.2: Son giriş zamanını güncelle
    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Giriş başarılı",
      token,
      user: userPayload(user)
    });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// PROFİL GETİR
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "Kullanıcı bulunamadı" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// PROFİL GÜNCELLE – Validation (gelistirme.txt §2.1)
router.put("/me", authMiddleware, validateProfileUpdate, async (req, res) => {
  try {
    const { name, city, phone, country } = req.body;
    const currentUser = await User.findById(req.user.id);
    if (!currentUser) return res.status(404).json({ message: "Kullanici bulunamadi" });

    const updates = {};
    if (name) updates.name = name.trim();
    if (city !== undefined) updates.city = String(city || "").trim();

    let nextCountry = currentUser.country || "TR";
    if (country !== undefined) {
      const safeCountry = normalizeCountryCode(country, { fallback: "" });
      if (!safeCountry || !isKnownCountryCode(safeCountry)) {
        return res.status(400).json({ message: "Gecerli bir ulke secin" });
      }
      nextCountry = safeCountry;
      updates.country = safeCountry;
    }

    if (phone !== undefined) {
      const phoneClean = normalizePhone(phone, nextCountry);
      if (!phoneClean) return res.status(400).json({ message: "Telefon zorunludur" });
      const duplicatePhone = await User.findOne({ phone: phoneClean, _id: { $ne: req.user.id } });
      if (duplicatePhone) {
        return res.status(409).json({ message: "Bu telefon numarasi zaten kayitli" });
      }
      updates.phone = phoneClean;
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true }).select("-password");
    res.json({ message: "Profil güncellendi", user });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// ŞİFRE DEĞİŞTİR – Validation (gelistirme.txt §2.1)
router.put("/change-password", authMiddleware, validateChangePassword, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(401).json({ message: "Mevcut şifre hatalı" });

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({ message: "Şifre başarıyla değiştirildi" });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// ŞİFRE SIFIRLAMA TALEBİ (FORGOT PASSWORD) – Rate limit + Validation
router.post("/forgot-password", authLimiter, validateForgotPassword, async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: "Bu e-posta adresi ile kayıtlı kullanıcı bulunamadı" });

    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetPasswordToken = crypto.createHash("sha256").update(resetCode).digest("hex");
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save();

    const message = `Şifrenizi sıfırlamak için bu e-postayı aldınız.\n\nLütfen aşağıdaki kodu kullanarak yeni şifrenizi belirleyin:\n\n${resetCode}\n\nBu talebi siz yapmadıysanız lütfen bu e-postayı görmezden gelin.`;

    try {
      await sendEmail({
        email: user.email,
        subject: "İlanUP - Şifre Sıfırlama Kodu",
        message: message,
        html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#0d0f16;border-radius:16px;border:1px solid #1e2130;color:#e4e6ec">
          <h2 style="color:#00e87a;margin:0 0 18px">🔐 Şifre Sıfırlama Kodu</h2>
          <p>Şifrenizi sıfırlamak için aşağıdaki kodu kullanın:</p>
          <div style="font-size:32px;letter-spacing:4px;font-weight:bold;color:#00e87a;text-align:center;margin:24px 0;padding:16px;background:#1e2130;border-radius:8px;">${resetCode}</div>
          <p style="color:#8b8fa3;font-size:13px">Bu kod 10 dakika geçerlidir.</p>
        </div>`
      });

      res.json({ message: "Şifre sıfırlama kodu e-posta adresinize gönderildi." });
    } catch (err) {
      console.log(err);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();

      return res.status(500).json({ message: "E-posta gönderilemedi, lütfen daha sonra tekrar deneyin" });
    }
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// ŞİFRE SIFIRLAMA (RESET PASSWORD) – Rate limit
router.post("/reset-password", authLimiter, async (req, res) => {
  try {
    const { email, code, password } = req.body;
    if (!email || !code || !password) return res.status(400).json({ message: "E-posta, kod ve şifre zorunludur" });

    const resetPasswordToken = crypto.createHash("sha256").update(code.toString().trim()).digest("hex");

    const user = await User.findOne({
      email: email.toLowerCase(),
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: "Geçersiz veya süresi dolmuş kod" });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    res.json({ message: "Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz." });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// ─── gelistirme.txt §2.2: E-POSTA DOĞRULAMA ────────────────────────────
router.post("/verify-email", async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ message: "E-posta ve kod zorunludur" });

    const hashedToken = crypto.createHash("sha256").update(code.toString().trim()).digest("hex");

    const user = await User.findOne({
      email: email.toLowerCase(),
      emailVerificationToken: hashedToken,
      emailVerificationExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: "Geçersiz veya süresi dolmuş doğrulama kodu" });
    }

    user.isVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpire = undefined;
    await user.save();

    res.json({ message: "E-posta adresiniz başarıyla doğrulandı! Artık tüm özellikleri kullanabilirsiniz." });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// DOĞRULAMA E-POSTASINI YENİDEN GÖNDER
router.post("/resend-verification", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "E-posta zorunludur" });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: "Kullanıcı bulunamadı" });

    if (user.isVerified) {
      return res.status(400).json({ message: "E-posta zaten doğrulanmış" });
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.emailVerificationToken = crypto.createHash("sha256").update(verificationCode).digest("hex");
    user.emailVerificationExpire = Date.now() + 24 * 60 * 60 * 1000;
    await user.save();

    await sendEmail({
      email: user.email,
      subject: "İlanUP - E-posta Doğrulama Kodu (Tekrar)",
      message: `Merhaba ${user.name},\n\nHesabınızı doğrulamak için kodunuz:\n\n${verificationCode}\n\nBu kod 24 saat geçerlidir.`,
      html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#0d0f16;border-radius:16px;border:1px solid #1e2130;color:#e4e6ec">
        <h2 style="color:#00e87a;margin:0 0 18px">📧 E-posta Doğrulama Kodu</h2>
        <p>Merhaba <strong>${user.name}</strong>,</p>
        <p>Hesabınızı doğrulamak için aşağıdaki kodu kullanın:</p>
        <div style="font-size:32px;letter-spacing:4px;font-weight:bold;color:#00e87a;text-align:center;margin:24px 0;padding:16px;background:#1e2130;border-radius:8px;">${verificationCode}</div>
        <p style="color:#8b8fa3;font-size:13px">Bu kod 24 saat geçerlidir.</p>
      </div>`
    });

    res.json({ message: "Doğrulama e-postası tekrar gönderildi" });
  } catch (error) {
    res.status(500).json({ message: "E-posta gönderilemedi", error: error.message });
  }
});

router.get("/test-mail", async (req, res) => {
  try {
    console.log("MAIL TEST BASLADI");

    await sendEmail({
      email: process.env.SMTP_USER, // Test için direkt admin mailine göndersin
      subject: "Test Mail",
      html: "<h1>Calisiyor 🔥</h1>",
      message: "Calisiyor"
    });

    console.log("MAIL GONDERILDI");

    res.json({ ok: true, message: "Test e-postası başarıyla gönderildi!" });
  } catch (err) {
    console.error("MAIL HATASI:", err);
    res.json({ ok: false, error: err.message });
  }
});

export default router;