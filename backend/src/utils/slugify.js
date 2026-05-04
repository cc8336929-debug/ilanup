/**
 * Slug Utility
 * gelistirme.txt §2.3: Slug üretiminde timestamp yerine sayıcı/kısa ID
 * SEO için daha temiz URL yapıları oluşturur
 */
import slugifyLib from "slugify";
import Listing from "../models/Listing.js";

export function makeSlug(text) {
  return slugifyLib(text, {
    lower: true,
    strict: true,
    trim: true,
    locale: "tr"
  });
}

/**
 * Benzersiz slug oluşturur – timestamp yerine sayıcı kullanır
 * Örnek: "istanbul-bmw-320i-2018-satilik-12345" → aynı
 * Çakışma varsa: "...-2", "...-3"
 */
export async function makeUniqueSlug(title, city) {
  const raw = city ? `${title}-${city}` : title;
  const baseSlug = makeSlug(raw);

  if (!baseSlug) return `ilan-${Date.now()}`;

  // Regex özel karakter escape
  const escaped = baseSlug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // İlk deneme: sayıcısız
  const existingCount = await Listing.countDocuments({
    slug: { $regex: new RegExp(`^${escaped}(-\\d+)?$`) }
  });

  if (existingCount === 0) return baseSlug;

  // Çakışma varsa sayıcı ekle
  let counter = existingCount + 1;
  let candidateSlug = `${baseSlug}-${counter}`;

  // Sayıcı ile de çakışma olabilir, döngüyle kontrol et
  while (await Listing.findOne({ slug: candidateSlug })) {
    counter++;
    candidateSlug = `${baseSlug}-${counter}`;
  }

  return candidateSlug;
}

export function formatPrice(price) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0
  }).format(price);
}
