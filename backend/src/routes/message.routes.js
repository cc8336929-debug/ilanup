import express from "express";
import mongoose from "mongoose";
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import Listing from "../models/Listing.js";
import { authMiddleware } from "../middleware/auth.js";
import { messageUpload } from "../middleware/upload.js";

const router = express.Router();

function isImage(mimeType) {
  return (mimeType || "").startsWith("image/");
}

function attachmentPreviewText(attachments) {
  if (!attachments || !attachments.length) return "";
  const first = attachments[0];
  return isImage(first.mimeType) ? "📷 Fotoğraf" : `📎 ${first.originalName || "Dosya"}`;
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function cleanText(text) {
  const value = String(text || "").trim();
  return value.length > 2000 ? value.slice(0, 2000) : value;
}

function hasParticipant(conversation, userId) {
  return conversation.participants.some((participant) => participant.toString() === userId);
}

function isDeletedFor(conversation, userId) {
  return (conversation.deletedFor || []).some((participant) => participant.toString() === userId);
}

function restoreFor(conversation, userIds) {
  const restoreIds = new Set(userIds.map((id) => id.toString()));
  conversation.deletedFor = (conversation.deletedFor || []).filter((id) => !restoreIds.has(id.toString()));
  conversation.isActive = true;
}

function visibleConversationQuery(userId, extra = {}) {
  return {
    ...extra,
    participants: userId,
    isActive: true,
    deletedFor: { $ne: userId }
  };
}

async function createInitialMessage(req, res) {
  const { listingId, text } = req.body;
  const messageText = cleanText(text);

  if (!listingId || !messageText) {
    return res.status(400).json({ message: "listingId ve text zorunludur" });
  }

  if (!isValidObjectId(listingId)) {
    return res.status(400).json({ message: "Ilan gecersiz" });
  }

  const listing = await Listing.findOne({ _id: listingId, status: "approved" }).select("owner title");
  if (!listing) return res.status(404).json({ message: "Ilan bulunamadi" });

  if (listing.owner.toString() === req.user.id) {
    return res.status(400).json({ message: "Kendi ilaniniza mesaj gonderemezsiniz" });
  }

  const receiverId = listing.owner;
  const senderId = req.user.id;

  let conversation = await Conversation.findOne({
    listing: listingId,
    participants: { $all: [senderId, receiverId] }
  });

  if (!conversation) {
    conversation = await Conversation.create({
      listing: listingId,
      participants: [senderId, receiverId],
      lastMessage: {
        text: messageText,
        sender: senderId,
        createdAt: new Date()
      },
      unreadCounts: new Map([[receiverId.toString(), 1]])
    });
  } else {
    const currentUnread = conversation.unreadCounts?.get(receiverId.toString()) || 0;
    restoreFor(conversation, [senderId, receiverId]);
    conversation.lastMessage = {
      text: messageText,
      sender: senderId,
      createdAt: new Date()
    };
    conversation.unreadCounts.set(receiverId.toString(), currentUnread + 1);
    await conversation.save();
  }

  const msg = await Message.create({
    conversation: conversation._id,
    listing: listingId,
    sender: senderId,
    receiver: receiverId,
    text: messageText,
    messageType: req._attachments?.length ? "file" : "text",
    attachments: req._attachments || []
  });

  await msg.populate("sender", "name");

  const io = req.app.get("io");
  if (io) {
    io.to(`user_${receiverId}`).emit("new_message", {
      conversationId: conversation._id,
      message: msg,
      listing: { _id: listing._id, title: listing.title }
    });
  }

  return res.status(201).json({ message: "Mesaj gonderildi", msg, conversationId: conversation._id });
}

// Mesaj icin dosya/foto yukle
router.post("/upload-attachments", authMiddleware, messageUpload.array("files", 5), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "Dosya yüklenmedi" });
    }

    const attachments = req.files.map((f) => ({
      url: f.path || "",
      originalName: f.originalname,
      mimeType: f.mimetype,
      size: f.size
    }));

    return res.json({ attachments });
  } catch (error) {
    return res.status(500).json({ message: "Yükleme hatası", error: error.message });
  }
});

// Mesaj gonder. "/" eski frontend uyumlulugu icin ayni akisi kullanir.
router.post("/send", authMiddleware, async (req, res) => {
  try {
    return await createInitialMessage(req, res);
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

router.post("/", authMiddleware, async (req, res) => {
  try {
    if (req.body.attachments) req._attachments = req.body.attachments;
    return await createInitialMessage(req, res);
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Mevcut sohbete cevap gonder.
router.post("/reply", authMiddleware, async (req, res) => {
  try {
    const { conversationId, text } = req.body;
    const messageText = cleanText(text);

    if (!conversationId || (!messageText && !req.body.attachments?.length)) {
      return res.status(400).json({ message: "Mesaj metni veya dosya zorunludur" });
    }

    if (!isValidObjectId(conversationId)) {
      return res.status(400).json({ message: "Sohbet gecersiz" });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user.id,
      isActive: true
    });
    if (!conversation || isDeletedFor(conversation, req.user.id)) {
      return res.status(404).json({ message: "Sohbet bulunamadi" });
    }

    const receiverId = conversation.participants.find((participant) => participant.toString() !== req.user.id);
    if (!receiverId) return res.status(400).json({ message: "Alici bulunamadi" });

    const attachments = req.body.attachments || [];
    const hasAttachments = attachments.length > 0;
    const msgType = hasAttachments ? "file" : "text";

    const msg = await Message.create({
      conversation: conversationId,
      listing: conversation.listing,
      sender: req.user.id,
      receiver: receiverId,
      text: messageText,
      messageType: msgType,
      attachments
    });

    const lastMsgText = messageText || attachmentPreviewText(attachments);
    const currentUnread = conversation.unreadCounts?.get(receiverId.toString()) || 0;
    restoreFor(conversation, [req.user.id, receiverId]);
    conversation.lastMessage = {
      text: lastMsgText,
      sender: req.user.id,
      createdAt: new Date()
    };
    conversation.unreadCounts.set(receiverId.toString(), currentUnread + 1);
    await conversation.save();

    await msg.populate("sender", "name");

    const io = req.app.get("io");
    if (io) {
      io.to(`user_${receiverId}`).emit("new_message", {
        conversationId: conversation._id,
        message: msg
      });
    }

    return res.status(201).json({ message: "Mesaj gonderildi", msg, conversationId: conversation._id });
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Kullanicinin tum sohbetleri.
router.get("/conversations", authMiddleware, async (req, res) => {
  try {
    const conversations = await Conversation.find(visibleConversationQuery(req.user.id))
      .populate("listing", "title slug images category price currency")
      .populate("participants", "name avatar")
      .populate("lastMessage.sender", "name")
      .sort({ updatedAt: -1 });

    const formatted = conversations.map((conv) => {
      const other = conv.participants.find((participant) => participant && participant._id && participant._id.toString() !== req.user.id);
      const unread = conv.unreadCounts?.get(req.user.id) || 0;
      return {
        _id: conv._id,
        listing: conv.listing,
        other: other || { name: "Kullanici" },
        lastMessage: conv.lastMessage,
        unread,
        updatedAt: conv.updatedAt
      };
    });

    return res.json({ conversations: formatted });
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Bir sohbetteki mesajlar.
router.get("/conversation/:id", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Sohbet bulunamadi" });
    }

    const conversation = await Conversation.findOne(visibleConversationQuery(req.user.id, { _id: req.params.id }))
      .populate("listing", "title slug images category price currency owner")
      .populate("participants", "name avatar");

    if (!conversation) return res.status(404).json({ message: "Sohbet bulunamadi" });

    const messages = await Message.find({ conversation: req.params.id })
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 });

    await Message.updateMany(
      { conversation: req.params.id, receiver: req.user.id, isRead: false },
      { isRead: true }
    );

    if (!conversation.unreadCounts || typeof conversation.unreadCounts.set !== "function") {
      conversation.unreadCounts = new Map();
    }
    conversation.unreadCounts.set(req.user.id, 0);
    await conversation.save();

    const other = conversation.participants.find((participant) => participant && participant._id && participant._id.toString() !== req.user.id);

    return res.json({
      conversation: {
        _id: conversation._id,
        listing: conversation.listing,
        other,
        participants: conversation.participants
      },
      messages
    });
  } catch (err) {
    console.error("GET /conversation/:id error:", err);
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Okundu isaretle.
router.put("/conversation/:id/read", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Sohbet bulunamadi" });
    }

    const conversation = await Conversation.findOne(visibleConversationQuery(req.user.id, { _id: req.params.id }));
    if (!conversation || !hasParticipant(conversation, req.user.id)) {
      return res.status(404).json({ message: "Sohbet bulunamadi" });
    }

    await Message.updateMany(
      { conversation: req.params.id, receiver: req.user.id, isRead: false },
      { isRead: true }
    );

    if (!conversation.unreadCounts || typeof conversation.unreadCounts.set !== "function") {
      conversation.unreadCounts = new Map();
    }
    conversation.unreadCounts.set(req.user.id, 0);
    await conversation.save();

    return res.json({ message: "Okundu olarak isaretlendi" });
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Okunmamis mesaj sayisi.
router.get("/unread-count", authMiddleware, async (req, res) => {
  try {
    const conversations = await Conversation.find(visibleConversationQuery(req.user.id));
    const count = conversations.reduce((sum, conversation) => {
      return sum + (conversation.unreadCounts?.get(req.user.id) || 0);
    }, 0);
    return res.json({ count });
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

async function checkListingConversation(req, res) {
  if (!isValidObjectId(req.params.listingId)) {
    return res.status(400).json({ message: "Ilan gecersiz" });
  }

  const conversation = await Conversation.findOne(visibleConversationQuery(req.user.id, {
    listing: req.params.listingId
  }));

  return res.json({ conversationId: conversation?._id || null });
}

// Iki eski path de destekleniyor.
router.get("/listing/:listingId/check", authMiddleware, async (req, res) => {
  try {
    return await checkListingConversation(req, res);
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

router.get("/check-listing/:listingId", authMiddleware, async (req, res) => {
  try {
    return await checkListingConversation(req, res);
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Sohbeti sadece mevcut kullanici icin gizle.
router.delete("/conversation/:id", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Sohbet bulunamadi" });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      participants: req.user.id,
      isActive: true
    });
    if (!conversation) return res.status(404).json({ message: "Sohbet bulunamadi" });

    if (!hasParticipant(conversation, req.user.id)) {
      return res.status(403).json({ message: "Bu sohbete erisiminiz yok" });
    }

    if (!isDeletedFor(conversation, req.user.id)) {
      conversation.deletedFor.push(req.user.id);
      await conversation.save();
    }

    return res.json({ message: "Sohbet silindi" });
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Eski uyumluluk: ilan icin mesajlari getir.
router.get("/listing/:listingId", authMiddleware, async (req, res) => {
  try {
    const { listingId } = req.params;
    if (!isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Ilan gecersiz" });
    }

    const listing = await Listing.findById(listingId).select("owner");
    if (!listing) return res.status(404).json({ message: "Ilan bulunamadi" });

    const isOwner = listing.owner.toString() === req.user.id;
    const query = isOwner
      ? { listing: listingId }
      : {
          listing: listingId,
          $or: [{ sender: req.user.id }, { receiver: req.user.id }]
        };

    const messages = await Message.find(query)
      .populate("sender", "name")
      .populate("receiver", "name")
      .sort({ createdAt: 1 });

    await Message.updateMany(
      { listing: listingId, receiver: req.user.id, isRead: false },
      { isRead: true }
    );

    return res.json({ messages, isOwner });
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

// Eski uyumluluk: my-threads.
router.get("/my-threads", authMiddleware, async (req, res) => {
  try {
    const conversations = await Conversation.find(visibleConversationQuery(req.user.id))
      .populate("listing", "title slug _id category")
      .populate("participants", "name")
      .sort({ updatedAt: -1 });

    const threads = conversations.map((conv) => {
      const other = conv.participants.find((participant) => participant && participant._id && participant._id.toString() !== req.user.id);
      const unread = conv.unreadCounts?.get(req.user.id) || 0;
      return {
        listingId: conv.listing?._id,
        listingTitle: conv.listing?.title,
        listingSlug: conv.listing?.slug,
        listingCategory: conv.listing?.category,
        other: other || { name: "Kullanici" },
        lastMessage: conv.lastMessage?.text || "",
        lastAt: conv.lastMessage?.createdAt || conv.updatedAt,
        unread
      };
    });

    return res.json({ threads });
  } catch (err) {
    return res.status(500).json({ message: "Sunucu hatasi", error: err.message });
  }
});

export default router;
