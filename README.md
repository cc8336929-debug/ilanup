# 🇹🇷 İlanUP – Türkiye Geneli İlan Platformu

Ev ve araç satış/kiralama ilanları için tam kapsamlı platform.

---

## 📁 Proje Yapısı

```
ilan-platform/
├── backend/          ← Node.js + Express + MongoDB API
└── frontend/         ← Vanilla HTML/CSS/JS
```

---

## 🚀 Kurulum

### Gereksinimler
- Node.js 18+
- MongoDB (yerel veya MongoDB Atlas)

---

### 1. Backend Kurulumu

```bash
cd backend
npm install
```

`.env` dosyasını düzenle:
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/ilan_platform
JWT_SECRET=cok_gizli_anahtar_bunu_degistir
CLIENT_URL=http://127.0.0.1:5500
```

Backend'i başlat:
```bash
npm run dev
```

Demo verileri yükle (opsiyonel):
```bash
npm run seed
```

Seed sonrası hesaplar:
- **Admin:** admin@ilanplatform.com / admin123
- **Demo:** demo@ilanplatform.com / demo123

---

### 2. Frontend Kurulumu

Frontend saf HTML/CSS/JS olduğu için bir statik sunucu yeterli.

**VS Code kullanıyorsan:** Live Server eklentisiyle `frontend/index.html` aç.

**Veya şu komutu çalıştır:**
```bash
cd frontend
npx serve . -p 5500
```

Sonra tarayıcıda aç: `http://localhost:5500`

---

## 📋 Özellikler

### Kullanıcı Tarafı
- ✅ Kayıt / Giriş (JWT)
- ✅ İlan ver (Emlak / Araç)
- ✅ Fotoğraf yükle (maks. 10 adet)
- ✅ İlanları filtrele (şehir, fiyat, kategori, marka vb.)
- ✅ İlan detayı + telefon gizleme
- ✅ Favorilere ekle / çıkar
- ✅ İlan şikayet et
- ✅ Profil güncelle + şifre değiştir
- ✅ İlanlarım sayfası

### Admin Paneli
- ✅ Dashboard (istatistikler, şehir dağılımı)
- ✅ İlan onaylama / reddetme
- ✅ Öne çıkarma
- ✅ Kullanıcı yönetimi + ban
- ✅ Şikayet yönetimi

---

## 🛣️ API Endpoint Özeti

```
POST   /api/auth/register       Kayıt
POST   /api/auth/login          Giriş
GET    /api/auth/me             Profil
PUT    /api/auth/me             Profil güncelle
PUT    /api/auth/change-password

GET    /api/listings            İlanları listele (filtreli)
POST   /api/listings            İlan oluştur
GET    /api/listings/:slug      İlan detayı
PUT    /api/listings/:id        İlan güncelle
DELETE /api/listings/:id        İlan sil
POST   /api/listings/:id/favorite  Favoriye ekle/çıkar
GET    /api/listings/user/my-listings
GET    /api/listings/user/favorites
POST   /api/listings/upload-images

POST   /api/reports             Şikayet gönder

GET    /api/admin/stats         (admin)
GET    /api/admin/listings/pending
PUT    /api/admin/listings/:id/approve
PUT    /api/admin/listings/:id/reject
PUT    /api/admin/listings/:id/feature
GET    /api/admin/users
PUT    /api/admin/users/:id/ban
GET    /api/admin/reports
PUT    /api/admin/reports/:id/dismiss

GET    /api/cities              81 il listesi
```

---

## 💡 Sonraki Adımlar

- [ ] SMS doğrulama (Twilio / Netgsm)
- [ ] E-posta bildirimleri
- [ ] Harita entegrasyonu (Leaflet.js)
- [ ] Premium ilan sistemi (ödeme entegrasyonu)
- [ ] Mobil uygulama (React Native)
- [ ] SEO iyileştirmeleri (SSR / Next.js)
- [ ] Push bildirimleri

---

## 🔧 Teknolojiler

| Katman | Teknoloji |
|--------|-----------|
| Backend | Node.js, Express, Mongoose |
| Veritabanı | MongoDB |
| Auth | JWT + bcryptjs |
| Upload | Multer |
| Frontend | HTML, CSS, Vanilla JS |
| Font | Syne + DM Sans (Google Fonts) |
