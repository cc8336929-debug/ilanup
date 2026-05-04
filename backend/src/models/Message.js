import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    text: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000
    },
    messageType: {
      type: String,
      enum: ["text", "file", "system"],
      default: "text"
    },
    isRead: {
      type: Boolean,
      default: false
    },
    attachments: [{
      url: { type: String, required: true },
      originalName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      size: { type: Number, default: 0 }
    }]
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: 1 });
messageSchema.index({ receiver: 1, isRead: 1 });
messageSchema.index({ listing: 1, sender: 1, receiver: 1 });

export default mongoose.model("Message", messageSchema);
