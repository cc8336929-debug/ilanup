import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const listingStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "ilanup/listings",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      {
        width: 1600,
        height: 1600,
        crop: "limit",
        quality: "auto",
        fetch_format: "auto"
      }
    ]
  }
});

export const upload = multer({
  storage: listingStorage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const messageStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "ilanup/messages",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "pdf"]
  }
});

export const messageUpload = multer({
  storage: messageStorage,
  limits: { fileSize: 10 * 1024 * 1024 }
});
