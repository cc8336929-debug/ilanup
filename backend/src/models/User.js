import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "İsim zorunludur"],
      trim: true,
      minlength: 2,
      maxlength: 60
    },
    email: {
      type: String,
      required: [true, "E-posta zorunludur"],
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      required: [true, "Telefon zorunludur"],
      unique: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, "Şifre zorunludur"]
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    avatar: {
      type: String,
      default: ""
    },
    city: {
      type: String,
      default: ""
    },
    country: {
      type: String,
      default: "TR",
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 2
    },
    listingCount: {
      type: Number,
      default: 0
    },
    isBanned: {
      type: Boolean,
      default: false
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    // gelistirme.txt §2.2: E-posta doğrulama sistemi
    emailVerificationToken: String,
    emailVerificationExpire: Date,
    // Son giriş takibi
    lastLogin: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// gelistirme.txt §2.2: Doğrulama token araması için
userSchema.index({ emailVerificationToken: 1 });

export default mongoose.model("User", userSchema);

