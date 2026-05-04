import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Yetkisiz erişim: Token eksik" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("_id name email phone city country role isBanned");
    if (!user) {
      return res.status(401).json({ message: "Kullanici bulunamadi" });
    }
    if (user.isBanned) {
      return res.status(403).json({ message: "Hesabiniz pasif durumda" });
    }
    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      city: user.city,
      country: user.country || "TR",
      role: user.role
    };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Geçersiz veya süresi dolmuş token" });
  }
}

export function adminMiddleware(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Bu işlem için admin yetkisi gerekli" });
  }
  next();
}

export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select("_id name email phone city country role isBanned");
      if (user && !user.isBanned) {
        req.user = {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone,
          city: user.city,
          country: user.country || "TR",
          role: user.role
        };
      }
    }
  } catch (e) {
    // ignore
  }
  next();
}
