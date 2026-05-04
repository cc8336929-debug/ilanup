import express from "express";
import mongoose from "mongoose";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import Report from "../models/Report.js";
import Message from "../models/Message.js";
import { authMiddleware, adminMiddleware } from "../middleware/auth.js";

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// BEKLEYEN İLANLAR
router.get("/listings/pending", async (req, res) => {
  try {
    const listings = await Listing.find({ status: "pending" })
      .populate("owner", "name email phone")
      .sort({ createdAt: 1 });
    res.json(listings);
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// TÜM İLANLAR
router.get("/listings", async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};
    const skip = (Number(page) - 1) * Number(limit);

    const [listings, total] = await Promise.all([
      Listing.find(query)
        .populate("owner", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Listing.countDocuments(query)
    ]);

    res.json({ listings, pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) } });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// İLAN ONAYLA
router.put("/listings/:id/approve", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Ilan bulunamadi" });
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { status: "approved", rejectionReason: "" },
      { new: true }
    );
    if (!listing) return res.status(404).json({ message: "İlan bulunamadı" });
    res.json({ message: "İlan onaylandı", listing });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// İLAN REDDET
router.put("/listings/:id/reject", async (req, res) => {
  try {
    const { reason } = req.body;
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Ilan bulunamadi" });
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { status: "rejected", rejectionReason: String(reason || "Uygunsuz icerik").trim().slice(0, 500) },
      { new: true }
    );
    if (!listing) return res.status(404).json({ message: "İlan bulunamadı" });
    res.json({ message: "İlan reddedildi", listing });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// ÖZEL İLAN YAP
router.put("/listings/:id/feature", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Ilan bulunamadi" });
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "İlan bulunamadı" });
    listing.featured = !listing.featured;
    await listing.save();
    res.json({ message: `İlan ${listing.featured ? "öne çıkarıldı" : "öne çıkarma kaldırıldı"}`, listing });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// KULLANICILAR
router.get("/users", async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find().select("-password").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments()
    ]);
    res.json({ users, pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) } });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// KULLANICI BAN
router.put("/users/:id/ban", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Kullanici bulunamadi" });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "Kullanıcı bulunamadı" });
    user.isBanned = !user.isBanned;
    await user.save();
    // Eğer ban olduysa, ilanlarını da pasife çek
    if (user.isBanned) {
      await Listing.updateMany({ owner: user._id }, { status: "rejected" });
    }
    res.json({ message: `Kullanıcı ${user.isBanned ? "yasaklandı" : "yasağı kaldırıldı"}` });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// İSTATİSTİKLER
router.get("/stats", async (req, res) => {
  try {
    const [
      totalListings,
      pendingListings,
      approvedListings,
      totalUsers,
      totalReports
    ] = await Promise.all([
      Listing.countDocuments(),
      Listing.countDocuments({ status: "pending" }),
      Listing.countDocuments({ status: "approved" }),
      User.countDocuments(),
      Report.countDocuments({ status: "open" })
    ]);

    // Son 7 günün ilanları
    const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const newListingsThisWeek = await Listing.countDocuments({ createdAt: { $gte: week } });
    const newUsersThisWeek = await User.countDocuments({ createdAt: { $gte: week } });

    // Kategori dağılımı
    const byCategory = await Listing.aggregate([
      { $match: { status: "approved" } },
      { $group: { _id: "$category", count: { $sum: 1 } } }
    ]);

    // Şehir dağılımı (top 10)
    const byCity = await Listing.aggregate([
      { $match: { status: "approved" } },
      { $group: { _id: "$city", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // gelistirme.txt §3: İlan istatistikleri – toplam görüntülenme ve favori
    const [viewStats] = await Listing.aggregate([
      { $match: { status: "approved" } },
      { $group: {
        _id: null,
        totalViews: { $sum: "$viewCount" },
        totalFavorites: { $sum: "$favoriteCount" }
      }}
    ]);

    // En çok görüntülenen ilanlar (top 5)
    const topViewedListings = await Listing.find({ status: "approved" })
      .sort({ viewCount: -1 })
      .limit(5)
      .select("title slug viewCount favoriteCount category city");

    // gelistirme.txt §3: Toplam mesaj sayısı ve doğrulanmış kullanıcı istatistikleri
    const [totalMessages, verifiedUsers, activeUsersLast30Days] = await Promise.all([
      Message.countDocuments(),
      User.countDocuments({ isVerified: true }),
      User.countDocuments({ lastLogin: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } })
    ]);

    // En çok favorilenen ilanlar (top 5)
    const topFavoritedListings = await Listing.find({ status: "approved", favoriteCount: { $gt: 0 } })
      .sort({ favoriteCount: -1 })
      .limit(5)
      .select("title slug viewCount favoriteCount category city");

    res.json({
      totalListings,
      pendingListings,
      approvedListings,
      totalUsers,
      totalReports,
      newListingsThisWeek,
      newUsersThisWeek,
      byCategory,
      byCity,
      totalViews: viewStats?.totalViews || 0,
      totalFavorites: viewStats?.totalFavorites || 0,
      totalMessages,
      verifiedUsers,
      activeUsersLast30Days,
      topViewedListings,
      topFavoritedListings
    });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

// ŞİKAYETLER
router.get("/reports", async (req, res) => {
  try {
    const reports = await Report.find({ status: "open" })
      .populate("listing", "title slug")
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

router.put("/reports/:id/dismiss", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: "Sikayet bulunamadi" });
    await Report.findByIdAndUpdate(req.params.id, { status: "dismissed" });
    res.json({ message: "Şikayet kapatıldı" });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatası", error: error.message });
  }
});

export default router;
