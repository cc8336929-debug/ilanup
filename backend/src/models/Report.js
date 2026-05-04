import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    reason: {
      type: String,
      enum: ["spam", "fake", "inappropriate", "wrong_price", "duplicate", "other"],
      required: true
    },
    description: {
      type: String,
      maxlength: 500,
      default: ""
    },
    status: {
      type: String,
      enum: ["open", "reviewed", "dismissed"],
      default: "open"
    },
    reporterIp: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

export default mongoose.model("Report", reportSchema);
