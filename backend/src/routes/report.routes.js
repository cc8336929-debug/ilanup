import express from "express";
import mongoose from "mongoose";
import Report from "../models/Report.js";
import Listing from "../models/Listing.js";
import { optionalAuth } from "../middleware/auth.js";
import { validateReport } from "../middleware/validate.js";

const router = express.Router();

function getRequestIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || req.socket.remoteAddress || "";
}

// gelistirme.txt §2.1: express-validator ile girdi doğrulama eklendi
router.post("/", optionalAuth, validateReport, async (req, res) => {
  try {
    const { listingId, reason, description } = req.body;

    const listing = await Listing.findOne({ _id: listingId, status: "approved" }).select("_id");
    if (!listing) {
      return res.status(404).json({ message: "Ilan bulunamadi" });
    }

    const ip = getRequestIp(req);
    const duplicateQuery = req.user?.id
      ? { listing: listingId, reportedBy: req.user.id }
      : { listing: listingId, reporterIp: ip };
    const existing = await Report.findOne(duplicateQuery);
    if (existing) {
      return res.status(409).json({ message: "Bu ilana zaten sikayette bulundunuz" });
    }

    await Report.create({
      listing: listingId,
      reportedBy: req.user?.id,
      reason: String(reason).trim(),
      description: String(description || "").trim().slice(0, 500),
      reporterIp: ip
    });

    res.status(201).json({ message: "Sikayetiniz iletildi, tesekkurler" });
  } catch (error) {
    res.status(500).json({ message: "Sunucu hatasi", error: error.message });
  }
});

export default router;
