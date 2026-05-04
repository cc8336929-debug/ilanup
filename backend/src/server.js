import "dotenv/config";
import http from "http";
import { Server } from "socket.io";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { corsOrigin } from "./config/cors.js";
import jwt from "jsonwebtoken";
import User from "./models/User.js";

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error("JWT_SECRET is required. Server was not started.");
  process.exit(1);
}

async function startServer() {
  await connectDB();

  const httpServer = http.createServer(app);

  // Socket.IO setup
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // Socket.IO authentication middleware
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error("Authentication required"));
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select("_id isBanned");
      if (!user || user.isBanned) {
        return next(new Error("Invalid token"));
      }
      socket.userId = user._id.toString();
      next();
    } catch (err) {
      return next(new Error("Invalid token"));
    }
  });

  // Socket.IO connection handler
  io.on("connection", (socket) => {
    // User joins their own room
    const userId = socket.userId;
    socket.join(`user_${userId}`);
    console.log(`🔌 Socket connected: user_${userId}`);

    // Typing indicator
    socket.on("typing", ({ conversationId, receiverId }) => {
      io.to(`user_${receiverId}`).emit("user_typing", {
        conversationId,
        userId
      });
    });

    socket.on("stop_typing", ({ conversationId, receiverId }) => {
      io.to(`user_${receiverId}`).emit("user_stop_typing", {
        conversationId,
        userId
      });
    });

    socket.on("disconnect", () => {
      console.log(`🔌 Socket disconnected: user_${userId}`);
    });
  });

  // Share io instance with Express routes
  app.set("io", io);

  httpServer.listen(PORT, () => {
    console.log(`\n🚀 Server çalışıyor: http://localhost:${PORT}`);
    console.log(`📋 API Sağlık: http://localhost:${PORT}/api/health`);
    console.log(`🔌 Socket.IO: Aktif`);
    console.log(`📁 Admin Panel: frontend/pages/admin.html`);
  });
}

startServer();
