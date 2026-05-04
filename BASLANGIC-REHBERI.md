# 🚀 İlan Platformu — Başlangıç Rehberi

## ❓ "Failed to load resource: 404" Hatası Neden Çıkıyor?

Bu hata şu sebeplerden biri yüzünden olur:

| Sebep | Belirti |
|-------|---------|
| Backend hiç başlatılmamış | Her API isteği 404 / bağlantı hatası |
| MongoDB çalışmıyor | Backend başlar ama hemen crash eder |
| Yanlış port | Frontend 3000'e bağlanmaya çalışıyor ama backend farklı portta |
| CORS problemi | Browser console'da CORS hatası görünür |

---

## ✅ Backend'i Başlatma (Adım Adım)

### 1. MongoDB'yi Başlat

**Windows:**
```
"C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe"
```
ya da Services'ten `MongoDB` servisini başlat.

**Mac (Homebrew):**
```bash
brew services start mongodb-community
```

**Linux:**
```bash
sudo systemctl start mongod
```

### 2. Backend'i Başlat

```bash
cd backend
npm install          # ilk seferinde
npm run dev          # geliştirme modu (nodemon ile)
# veya
npm start            # normal başlatma
```

Konsol'da şunu görmelisin:
```
✅ MongoDB bağlandı
🚀 Server çalışıyor: http://localhost:3000
```

### 3. Frontend'i Aç

**VS Code Live Server** ya da herhangi bir HTTP sunucusu ile aç:
```
frontend/index.html
```

> ⚠️ `file://` ile doğrudan açma! `http://localhost` ile açman gerekiyor.

---

## 🔧 .env Ayarları

`backend/.env` dosyasını kontrol et:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/ilan_platform
JWT_SECRET=super_secret_key_change_me_in_production
```

MongoDB farklı bir portta çalışıyorsa `MONGODB_URI` satırını güncelle.

---

## 💡 Backend Olmadan Demo Mod

Backend çalışmıyor olsa bile site **demo modda** çalışır:
- İlanlar tarayıcıda (localStorage) saklanır
- Giriş / kayıt tamamen tarayıcıda yapılır
- Sohbet ve favoriler backend gerektirdiğinden çalışmaz

---

## 🩺 Hızlı Test

Backend çalışıyor mu kontrol et:
```
http://localhost:3000/api/health
```
`{"ok":true}` dönüyorsa her şey yolunda.

---

## 📦 Yapılan Değişiklikler (Son Güncelleme)

1. **404 hatası düzeltildi** — İlan kartı linklerindeki `.html` uzantı hatası giderildi
2. **Sohbet bölümü eklendi** — İlan detay sayfasında satıcıyla anlık mesajlaşma
3. **Gelişmiş filtreleme** — Ana sayfada km, yıl, yakıt, vites, m², eşyalı filtreleri
4. **Demo mod iyileştirmesi** — Backend olmadan da giriş/kayıt çalışır
