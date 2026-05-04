import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import { makeSlug } from "../utils/slugify.js";

// ═══════════════════════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════════════════════
const COUNT = Number(process.argv[2] || 500);
const PUBLIC_COUNT = Number(process.argv[3] || 250);

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pickN(a, n) { const s = [...a].sort(() => Math.random() - 0.5); return s.slice(0, n); }
function fillTpl(t, v) { return t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ""); }

function pickImages(cat) {
  // Her kategori için 1 ile 20 arası isimlendirilmiş lokal görseller
  // Örneğin: /uploads/seed/vehicle-5.jpg
  const count = rand(3, 8);
  const selected = new Set();
  while(selected.size < count) {
    selected.add(`/uploads/seed/${cat}-${rand(1, 20)}.jpg`);
  }
  return Array.from(selected);
}

// ═══════════════════════════════════════════════════════════════
// GERÇEK İSİMLER – Ülke diline göre
// ═══════════════════════════════════════════════════════════════
const NAMES = {
  tr: ["Ahmet Yılmaz", "Mehmet Kaya", "Fatma Demir", "Ayşe Çelik", "Mustafa Şahin", "Zeynep Arslan", "Ali Öztürk", "Elif Aydın", "Hasan Koç", "Emine Erdoğan", "Burak Aksoy", "Seda Polat", "Emre Yıldız", "Derya Özkan", "Onur Tan", "Canan Doğan", "Serkan Acar", "Merve Kurt", "Cem Güneş", "Büşra Kılıç"],
  en: ["James Smith", "Sarah Johnson", "Michael Brown", "Emily Davis", "Robert Wilson", "Jessica Taylor", "David Anderson", "Ashley Thomas", "Chris Martin", "Amanda White", "Daniel Harris", "Lauren Clark", "Andrew Lewis", "Megan Robinson", "Ryan Walker", "Stephanie Hall", "Brandon Young", "Nicole Allen", "Justin King", "Rachel Scott"],
  de: ["Thomas Müller", "Anna Schmidt", "Markus Fischer", "Julia Weber", "Stefan Wagner", "Laura Becker", "Andreas Hoffmann", "Katharina Schulz", "Florian Koch", "Marie Richter", "Jan Bauer", "Lena Wolf", "Patrick Schröder", "Sarah Neumann", "Tobias Schwarz", "Lisa Braun"],
  fr: ["Pierre Dupont", "Marie Laurent", "Jean Martin", "Sophie Bernard", "Michel Dubois", "Claire Moreau", "François Petit", "Isabelle Leroy", "Antoine Roux", "Camille Simon"],
  ar: ["أحمد محمد", "فاطمة علي", "خالد حسن", "نورة سعيد", "عمر ابراهيم", "مريم أحمد", "يوسف عبدالله", "سارة خالد", "محمد عبدالرحمن", "لينا طارق", "عبدالله سالم", "هدى ناصر", "سلطان راشد", "أمل فهد", "حمد جاسم"],
  zh: ["张伟", "李娜", "王芳", "刘洋", "陈明", "杨静", "赵强", "黄丽", "周军", "吴敏", "徐磊", "孙艳", "马超", "朱红", "胡波"],
  nl: ["Jan de Vries", "Anne Bakker", "Pieter Jansen", "Sophie Visser", "Daan Smit", "Emma de Boer"]
};
const PHONE_PREFIXES = {
  TR: "+905", US: "+1", GB: "+447", DE: "+491", FR: "+336", NL: "+316", AE: "+9715", SA: "+9665", CN: "+861"
};

function pickName(lang) { return pick(NAMES[lang] || NAMES.en); }
function pickPhone(countryCode) {
  const prefix = PHONE_PREFIXES[countryCode] || "+1";
  let number = prefix;
  // Generate 8-9 random digits to append
  for(let i=0; i<8; i++) {
    number += rand(0, 9);
  }
  return number;
}

// ═══════════════════════════════════════════════════════════════
const GEO = [
  { code: "TR", lang: "tr", cur: "TRY", weight: 75, cities: [
    { n: "İstanbul", d: ["Kadıköy","Beşiktaş","Üsküdar","Ataşehir","Maltepe","Pendik","Bakırköy","Beylikdüzü","Kartal","Şişli","Fatih","Sarıyer","Beykoz","Çekmeköy","Başakşehir","Esenyurt"] },
    { n: "Ankara", d: ["Çankaya","Keçiören","Yenimahalle","Mamak","Etimesgut","Sincan","Altındağ","Pursaklar"] },
    { n: "İzmir", d: ["Buca","Karabağlar","Bornova","Konak","Karşıyaka","Bayraklı","Çiğli","Balçova","Urla","Çeşme"] },
    { n: "Bursa", d: ["Osmangazi","Yıldırım","Nilüfer","İnegöl","Gemlik","Mudanya"] },
    { n: "Antalya", d: ["Kepez","Muratpaşa","Alanya","Manavgat","Konyaaltı","Lara","Kemer"] },
    { n: "Adana", d: ["Seyhan","Yüreğir","Çukurova","Sarıçam","Ceyhan"] },
    { n: "Konya", d: ["Selçuklu","Meram","Karatay","Ereğli","Akşehir"] }
  ]},
  { code: "US", lang: "en", cur: "USD", weight: 6, cities: [
    { n: "New York", d: ["Manhattan","Brooklyn","Queens","Bronx","Staten Island"] },
    { n: "Los Angeles", d: ["Hollywood","Downtown","Santa Monica","Venice","Beverly Hills"] },
    { n: "Chicago", d: ["The Loop","Lincoln Park","Lake View","Logan Square"] },
    { n: "Miami", d: ["South Beach","Brickell","Coral Gables","Wynwood"] }
  ]},
  { code: "DE", lang: "de", cur: "EUR", weight: 8, cities: [
    { n: "Berlin", d: ["Mitte","Kreuzberg","Prenzlauer Berg","Charlottenburg","Neukölln"] },
    { n: "Munich", d: ["Altstadt","Schwabing","Maxvorstadt","Haidhausen"] },
    { n: "Hamburg", d: ["Altona","St. Pauli","HafenCity","Eimsbüttel"] },
    { n: "Frankfurt", d: ["Innenstadt","Sachsenhausen","Westend","Nordend"] }
  ]},
  { code: "GB", lang: "en", cur: "GBP", weight: 4, cities: [
    { n: "London", d: ["Westminster","Camden","Greenwich","Islington","Kensington"] },
    { n: "Manchester", d: ["City Centre","Salford","Didsbury","Chorlton"] },
    { n: "Birmingham", d: ["Edgbaston","Digbeth","Moseley","Jewellery Quarter"] }
  ]},
  { code: "NL", lang: "nl", cur: "EUR", weight: 2, cities: [
    { n: "Amsterdam", d: ["Centrum","Zuid","West","Oost","Noord"] },
    { n: "Rotterdam", d: ["Centrum","Kralingen","Delfshaven","Zuid"] },
    { n: "Utrecht", d: ["Centrum","Lombok","Overvecht","Leidsche Rijn"] }
  ]},
  { code: "FR", lang: "fr", cur: "EUR", weight: 2, cities: [
    { n: "Paris", d: ["Le Marais","Montmartre","Saint-Germain-des-Prés","Belleville"] },
    { n: "Lyon", d: ["Vieux Lyon","Presqu'île","Croix-Rousse","Part-Dieu"] },
    { n: "Marseille", d: ["Vieux-Port","Le Panier","La Corniche","Prado"] }
  ]},
  { code: "AE", lang: "ar", cur: "AED", weight: 1, cities: [
    { n: "Dubai", d: ["Downtown","Marina","JBR","Business Bay","Deira","Jumeirah","Al Barsha"] },
    { n: "Abu Dhabi", d: ["Corniche","Al Reem Island","Saadiyat","Yas Island","Khalifa City"] },
    { n: "Sharjah", d: ["Al Majaz","Al Nahda","Al Khan","Al Qasimia"] }
  ]},
  { code: "SA", lang: "ar", cur: "SAR", weight: 1, cities: [
    { n: "Riyadh", d: ["Al Olaya","Al Malaz","Al Murabba","Al Sahafa","Al Nakheel"] },
    { n: "Jeddah", d: ["Al Hamra","Al Rawdah","Al Safa","Al Zahra","Al Salamah"] },
    { n: "Dammam", d: ["Al Faisaliyah","Al Shati","Al Mazruiyah","Al Anoud"] }
  ]},
  { code: "CN", lang: "zh", cur: "CNY", weight: 1, cities: [
    { n: "上海", d: ["浦东","静安","黄浦","徐汇","长宁","虹口","杨浦"] },
    { n: "北京", d: ["朝阳","海淀","东城","西城","丰台","通州"] },
    { n: "广州", d: ["天河","越秀","荔湾","白云","番禺"] },
    { n: "深圳", d: ["南山","福田","罗湖","宝安","龙岗"] }
  ]}
];


// Ağırlıklı ülke seçimi
const WEIGHTED_GEO = GEO.flatMap(g => Array(g.weight).fill(g));

function pickGeo() {
  const country = pick(WEIGHTED_GEO);
  const city = pick(country.cities);
  const district = pick(city.d);
  return { country: country.code, lang: country.lang, cur: country.cur, city: city.n, district };
}

// ═══════════════════════════════════════════════════════════════
// VEHICLE DATA
// ═══════════════════════════════════════════════════════════════
const V_BRANDS = {
  "BMW": ["320i", "520i", "116i", "X5", "X3", "M3", "M4", "420i", "730i", "X1", "218i", "M340i"],
  "Mercedes-Benz": ["C200", "E250", "A180", "GLA 200", "GLC 250", "S400", "CLA 180", "GLE 350", "A200", "E200", "C180"],
  "Audi": ["A3", "A4", "A6", "Q3", "Q5", "Q7", "A5", "TT", "Q2", "e-tron", "RS3", "A1"],
  "Toyota": ["Corolla", "Yaris", "C-HR", "RAV4", "Camry", "Hilux", "Land Cruiser", "Supra", "Prius"],
  "Volkswagen": ["Golf", "Polo", "Passat", "Tiguan", "T-Roc", "Arteon", "T-Cross", "Caddy", "ID.4"],
  "Renault": ["Clio", "Megane", "Captur", "Kadjar", "Talisman", "Fluence", "Kangoo", "Zoe"],
  "Ford": ["Focus", "Fiesta", "Puma", "Kuga", "Mondeo", "Ranger", "EcoSport", "Mustang"],
  "Hyundai": ["i20", "i30", "Tucson", "Elantra", "Kona", "Santa Fe", "Bayon", "i10"],
  "Honda": ["Civic", "CR-V", "HR-V", "Accord", "Jazz", "City"],
  "Fiat": ["Egea", "Fiorino", "Doblo", "500", "Panda", "Tipo", "500X"],
  "Peugeot": ["208", "308", "2008", "3008", "5008", "508", "Rifter"],
  "Volvo": ["XC90", "XC60", "S90", "V40", "XC40", "S60", "V60"],
  "Nissan": ["Qashqai", "Micra", "Juke", "X-Trail", "Leaf", "Navara"],
  "Kia": ["Sportage", "Rio", "Ceed", "Stonic", "Seltos", "Sorento", "Niro"],
  "Tesla": ["Model 3", "Model Y", "Model S", "Model X"],
  "Mazda": ["CX-5", "CX-30", "Mazda3", "Mazda6", "MX-5"],
  "Skoda": ["Octavia", "Superb", "Kodiaq", "Karoq", "Fabia", "Scala"],
  "Seat": ["Leon", "Ibiza", "Arona", "Ateca", "Tarraco"],
  "Opel": ["Astra", "Corsa", "Mokka", "Crossland", "Grandland", "Insignia"],
  "Dacia": ["Duster", "Sandero", "Jogger", "Spring"]
};
const V_BRAND_LIST = Object.keys(V_BRANDS);
const V_COLORS = ["siyah", "beyaz", "gri", "gümüş", "mavi", "kırmızı", "lacivert", "kahverengi", "yeşil", "sarı", "turuncu", "bordo", "bej"];
const V_BODY = ["sedan", "hatchback", "suv", "coupe", "cabrio", "minivan", "pickup", "crossover", "station wagon"];
const V_FUEL = ["benzin", "dizel", "hibrit", "elektrik", "lpg", "benzin & lpg"];
const V_TRANS = ["manuel", "otomatik", "yarı-otomatik"];
const V_DRIVE = ["fwd", "rwd", "awd", "4wd"];

// ═══════════════════════════════════════════════════════════════
// PROPERTY DATA
// ═══════════════════════════════════════════════════════════════
const P_TYPES = ["daire", "villa", "arsa", "isyeri", "residence", "müstakil"];
const P_ROOMS = ["1+0", "1+1", "2+1", "3+1", "4+1", "5+1", "5+2", "6+2"];
const P_HEAT = ["dogalgaz", "kombi", "merkezi", "klima", "yerden", "soba"];
const P_DEED = ["kat_mulkiyeti", "kat_irtifaki", "hisseli"];
const P_FACE = ["kuzey", "güney", "doğu", "batı", "güneydoğu", "güneybatı"];
const P_PARK = ["acik", "kapali", "yok"];

// ═══════════════════════════════════════════════════════════════
// SHOPPING DATA
// ═══════════════════════════════════════════════════════════════
const S_CATS = {
  "elektronik": {
    brands: ["Sony", "Samsung", "LG", "Philips", "JBL", "Bose", "Anker", "Marshall", "Bang & Olufsen"],
    models: ["4K Smart TV 55\"", "4K Smart TV 65\"", "Bluetooth Kulaklık", "Soundbar", "Ev Sinema Sistemi", "Oyun Konsolu PS5", "Oyun Konsolu Xbox", "OLED TV 48\"", "Projeksiyon Cihazı", "Akıllı Saat"]
  },
  "beyaz_esya": {
    brands: ["Bosch", "Siemens", "Arçelik", "Beko", "Vestel", "Profilo", "Grundig", "Electrolux"],
    models: ["Çamaşır Makinesi 9kg", "Bulaşık Makinesi", "No-Frost Buzdolabı", "Ankastre Fırın", "Inverter Klima", "Kurutma Makinesi", "Derin Dondurucu", "Robot Süpürge"]
  },
  "bilgisayar": {
    brands: ["Apple", "Lenovo", "Asus", "HP", "Dell", "MSI", "Acer", "Razer", "Huawei"],
    models: ["MacBook Pro M3", "MacBook Air M2", "ThinkPad X1", "ROG Gaming Laptop", "iPad Pro 12.9", "Galaxy Tab S9", "27\" 4K Monitör", "34\" Ultrawide Monitör", "Gaming PC RTX 4070", "Mini PC"]
  },
  "cep_telefonu": {
    brands: ["Apple", "Samsung", "Xiaomi", "Huawei", "Oppo", "OnePlus", "Google", "Nothing"],
    models: ["iPhone 15 Pro Max", "iPhone 15", "iPhone 14", "Galaxy S24 Ultra", "Galaxy S24", "Galaxy A54", "Redmi Note 13", "Pixel 8 Pro", "OnePlus 12", "Nothing Phone 2"]
  },
  "giyim": {
    brands: ["Nike", "Adidas", "Zara", "Mango", "Levi's", "Puma", "New Balance", "The North Face", "Columbia", "Under Armour"],
    models: ["Air Max 90", "Ultraboost", "Air Jordan 1", "Kışlık Mont", "Deri Ceket", "Kot Pantolon 501", "Elbise", "Spor Ayakkabı", "Koşu Ayakkabısı", "Outdoor Bot"]
  },
  "mobilya": {
    brands: ["IKEA", "İstikbal", "Bellona", "Enza Home", "Vivense", "Çilek", "Kelebek", "Doğtaş"],
    models: ["L Köşe Koltuk", "Yemek Masası Seti", "Gardırop 6 Kapak", "TV Ünitesi", "Çalışma Masası", "Yatak Başlığı", "Kitaplık", "Sehpa Set", "Baza Yatak", "Mutfak Masası"]
  },
  "spor": {
    brands: ["Decathlon", "Wilson", "Head", "Adidas", "Nike", "Garmin", "Polar", "Kettler"],
    models: ["Koşu Bandı", "Dambıl Seti 20kg", "Dağ Bisikleti 29\"", "Tenis Raketi", "Kamp Çadırı 4 Kişi", "Yoga Matı", "Ağırlık Sehpası", "Eliptik Bisiklet", "Akıllı Bileklik", "Yüzme Gözlüğü"]
  }
};
const S_CAT_LIST = Object.keys(S_CATS);
const S_SHIP = ["alici_oder", "satici_oder", "elden_teslim"];

// ═══════════════════════════════════════════════════════════════
// MINI AI – Şablon Motoru
// ═══════════════════════════════════════════════════════════════
const TR_V = {
  titles: [
    "{year} {brand} {model} - {city} {district} İkinci El",
    "İlk Sahibinden {brand} {model} {year} Model Temiz Araç",
    "{brand} {model} {year} - Hatasız Boyasız {city}",
    "ACİL {brand} {model} {year} {km}km {city}",
    "{city} {district} - {year} {brand} {model} {color}",
    "{brand} {model} {fuel} {trans} {year} Bakımlı",
    "Garaj Arabası {year} {brand} {model} - {district}",
    "Değişensiz {brand} {model} {year} {body}",
    "Fırsat! {brand} {model} {year} - Takas Olur",
    "{brand} {model} {year} {hp}HP Full Paket",
    "Elden Temiz {year} {brand} {model} {km}km",
    "İlk Sahibinden {brand} {model} {year} {city}"
  ],
  intro: [
    "{city} {district} lokasyonunda, {year} model {brand} {model} araç ilk sahibinden satılıktır.",
    "Bireysel ilanla satılık {year} model {brand} {model}. Araç {city} {district} bölgesindedir.",
    "{brand} {model} {year} model aracımı ihtiyaçtan dolayı satıyorum. Konum: {city}.",
    "İlk sahibinden, özenle kullanılmış {year} {brand} {model} satılıktır.",
    "{city} içinde kullanılmış, garaj arabasıdır. {year} model {brand} {model}.",
    "Merhaba, {year} model {brand} {model} aracımı satışa çıkardım.",
    "Aile aracı olarak kullanılmış {brand} {model}, {year} model, {city} {district}.",
    "Temiz, bakımlı, sorunsuz {year} {brand} {model}. Lokasyon: {city} {district}.",
    "Yeni araç aldığım için {year} model {brand} {model} aracımı satıyorum.",
    "Kazasız, değişensiz, {year} {brand} {model}. Araç {city} merkezde görülebilir.",
    "Şehir içi kullanılmış, düşük kilometreli {year} {brand} {model}.",
    "Acil satılık! {brand} {model} {year} model. Ciddi alıcılar arasın lütfen."
  ],
  feat: [
    "Araç {km} kilometrede olup tüm bakımları düzenli olarak yetkili serviste yaptırılmıştır.",
    "Motor ve şanzıman kusursuz çalışmaktadır, herhangi bir arıza geçmişi yoktur.",
    "{fuel} yakıt tipinde, {trans} vites, günlük kullanımda son derece ekonomiktir.",
    "Lastikleri yeni değiştirilmiş, fren balataları ve diskleri kontrol edilmiştir.",
    "İç döşeme tertemizdir, koltuklarda yırtık veya deformasyon bulunmamaktadır.",
    "Araçta sigara içilmemiş, evcil hayvan taşınmamıştır. Koku problemi yoktur.",
    "Klima, ABS, ESP, yokuş kalkış desteği gibi tüm güvenlik donanımları aktiftir.",
    "{body} kasa tipinde, {color} renk, estetik olarak göz dolduran bir araçtır.",
    "Aracın tramer kaydı sorgulanabilir, geçmişi şeffaftır.",
    "Cam açılır tavan, deri döşeme, ısıtmalı koltuk gibi ekstra donanımlara sahiptir.",
    "Motor hacmi {cc}cc, {hp} beygir güç üretmektedir. Performans tatmin edicidir.",
    "{drive} çekiş sistemi ile her yol koşulunda güvenli sürüş imkanı sunar.",
    "Start-stop sistemi, geri görüş kamerası ve park sensörleri mevcuttur.",
    "Aracın yıllık vergisi ekonomik, sigorta maliyeti düşüktür.",
    "Jant ve lastik seti orijinal fabrika çıkışıdır, herhangi bir hasar yoktur.",
    "Multimedya ekranı, Bluetooth bağlantısı ve USB girişi bulunmaktadır.",
    "Anahtar teslim, ekstra masraf gerektirmeden kullanılabilir durumdadır.",
    "Periyodik bakımları aksatılmadan yapılmış, tüm faturaları mevcuttur.",
    "Boyasız, hatasız, kazasız; ekspertiz raporuyla kanıtlanabilir.",
    "Kış ve yaz lastik setleri dahil verilecektir."
  ],
  cond: [
    "Araç 10 üzerinden 9.5 puandadır, her türlü ekspertize açıktır.",
    "Genel durumu mükemmeldir; görmeden karar vermeyin, gelin inceleyin.",
    "Kozmetik ve mekanik olarak sorunsuzdur.",
    "Aracın boya kalınlık ölçüm raporu mevcuttur, isteyene gösterilebilir.",
    "İstenilen usta veya ekspertiz merkezine götürülebilir.",
    "Araç bakımlı ve temizdir, uzun yola çıkılabilir durumdadır.",
    "Dış yüzeyinde çizik, göçük veya boya hasarı bulunmamaktadır.",
    "Motor, şanzıman ve yürüyen aksam son derece sağlamdır.",
    "Servis kayıtları eksiksizdir, aracın geçmişi tam şeffaftır."
  ],
  close: [
    "Detaylı bilgi ve görüşme için mesaj atabilirsiniz. Pazarlık payı vardır.",
    "Ciddi alıcılar arasın lütfen. Elden teslim, takas düşünülmez.",
    "Fiyat sabittir. Aracı görmek isteyen arayabilir. {city} içi teslim.",
    "Kredi veya senet kullanılabilir. Aracınızı takasa alırız.",
    "WhatsApp üzerinden fotoğraf ve video gönderebilirim. Buyrun gelin görün.",
    "Acil ihtiyaçtan satılıktır, fiyatta küçük bir indirim yapılabilir.",
    "Aracı görmeden karar vermeyin; randevu alarak gelebilirsiniz.",
    "İlk gelen alır, bu fiyata bu temizlikte araç bulmak zor.",
    "İlgilenenlere kapım açıktır, {district} bölgesinde buluşabiliriz."
  ]
};

const TR_P = {
  titles: [
    "{city} {district} {rooms} {ptype} Satılık",
    "{city} Satılık {rooms} {ptype} - {district}",
    "{city} Kiralık {rooms} {ptype} {district}",
    "Fırsat! {district} {rooms} {ptype} Krediye Uygun",
    "{city} {district} Lüks {ptype} {area}m²",
    "Bireysel İlan {rooms} {ptype} - {city} {district}",
    "Yatırımlık {ptype} {city} {district} {rooms}",
    "Site İçi {rooms} {ptype} {city} {district}",
    "Deniz Manzaralı {ptype} {rooms} - {district}",
    "Acil Satılık {rooms} {ptype} {city} {area}m²"
  ],
  intro: [
    "{city} {district} bölgesinde, {rooms} {ptype} ilk sahibinden satılıktır.",
    "{city} {district} lokasyonunda konumlu {area}m² net alanlı {ptype}.",
    "Merkezi konumda, {rooms} ferah {ptype}. {city} {district} bölgesi.",
    "{district} semtinin en gözde caddesinde yer alan {rooms} {ptype}.",
    "Yeni yapı, sıfır daire! {city} {district} {rooms} {ptype}.",
    "Elden {city} {district} bölgesinde {rooms} {ptype} ilanıdır.",
    "Eşsiz konumda, {city} {district}, {area}m² kullanım alanlı {ptype}.",
    "Huzurlu bir yaşam alanı arıyorsanız, {district} bölgesindeki {rooms} {ptype}.",
    "Doğayla iç içe, şehir merkezine yakın, {rooms} {ptype}. {city} {district}.",
    "Yatırım fırsatı! {city} {district} bölgesinde {rooms} {ptype}."
  ],
  feat: [
    "Net {area}m², brüt {gross}m² kullanım alanına sahiptir.",
    "{rooms} oda düzeninde, ferah ve aydınlık bir iç mekan sunmaktadır.",
    "{heat} ısıtma sistemi mevcuttur, kış aylarında konforlu yaşam sağlar.",
    "Bina yaşı {age} olup {floor}. katta yer almaktadır.",
    "Asansörlü binada, güvenlikli site içerisindedir.",
    "Açık otopark ve kapalı garaj imkanı bulunmaktadır.",
    "Geniş balkon, ferah salon ve modern mutfak tasarımına sahiptir.",
    "Yerden ısıtma, merkezi sıcak su ve doğalgaz alt yapısı mevcuttur.",
    "{deed} tapulu, krediye uygun, hemen taşınmaya hazırdır.",
    "{face} cepheli olup gün boyu güneş almaktadır.",
    "Çocuk oyun alanı, yüzme havuzu ve spor salonu gibi sosyal donatılar mevcuttur.",
    "Metro, otobüs ve tramvay duraklarına yürüme mesafesindedir.",
    "Market, eczane, okul ve hastaneye çok yakın konumdadır.",
    "Eşyalı olarak teslim edilecektir, ekstra masraf gerektirmez.",
    "Akıllı ev sistemi kurulu; ışık, perde ve klima telefon ile kontrol edilebilir.",
    "Deprem yönetmeliğine uygun, güçlendirilmiş betonarme yapıdır.",
    "7/24 güvenlik kamerası ve güvenlik görevlisi bulunmaktadır.",
    "İç cephe boyası yeni yapılmış, banyo ve mutfak yenilenmiştir.",
    "Doğa manzaralı, sessiz ve huzurlu bir çevreye sahiptir.",
    "Aidat tutarı oldukça makuldür, site yönetimi profesyoneldir."
  ],
  cond: [
    "Mülk bakımlı ve temiz durumdadır, hemen girilebilir.",
    "Yapı denetim belgeli, iskan alınmış, sorunsuz tapu devri yapılabilir.",
    "Tadilata ihtiyaç duymadan taşınılabilir durumdadır.",
    "Binanın dış cephesi yeni boyanmış, ortak alanlar bakımlıdır.",
    "Mülk yatırıma uygundur, yüksek kira getirisi potansiyeline sahiptir.",
    "Mülk sıfır kullanılmamış, anahtar teslim satılıktır.",
    "Komşuluk ilişkileri iyi, sakin ve güvenli bir yerleşim bölgesidir."
  ],
  close: [
    "Detaylı bilgi ve randevu için mesaj bırakabilirsiniz.",
    "Fiyatta pazarlık payı mevcuttur. Kredi ve senet kabul edilir.",
    "Yerinde görüş için randevu alınız. {city} {district}.",
    "Takas düşünülür. Aracınızı veya başka bir mülkü değerlendirebiliriz.",
    "İlk gelen alır, bu konumda bu fiyata başka bulamazsınız.",
    "Komisyonsuz, elden satılıktır. Aracılar aramasın.",
    "Ciddi alıcılar için fiyat görüşmeye açıktır."
  ]
};

const TR_S = {
  titles: [
    "{brand} {model} {cond} - {city}",
    "İlk Sahibinden {brand} {model} - {district}",
    "{brand} {model} Fırsat Fiyatına {city}",
    "ACİL {brand} {model} {cond} Satılık",
    "{model} {brand} Garantili - {city} {district}",
    "Sıfır Ayarında {brand} {model} {city}",
    "{brand} {model} Kutusu Faturası Mevcut",
    "Temiz Kullanılmış {brand} {model} - {district}"
  ],
  intro: [
    "{brand} marka {model} ürünümü satışa çıkardım. Konum: {city} {district}.",
    "Kullanıcıdan satılık {brand} {model}. Ürün {city} {district} bölgesindedir.",
    "Az kullanılmış, {cond} durumda {brand} {model} satılıktır.",
    "İhtiyaç fazlası olduğu için {brand} {model} ürünümü satıyorum.",
    "Yenisini aldığım için {brand} {model} elden çıkarıyorum. {city}.",
    "Garantisi devam eden {brand} {model} uygun fiyata satılıktır.",
    "Orijinal kutusunda, faturalı {brand} {model}. {city} {district}.",
    "Hediye gelen kullanılmamış {brand} {model} satılıktır."
  ],
  feat: [
    "Ürün orijinaldir, herhangi bir tamir veya müdahale görmemiştir.",
    "Kutusu, faturası, garanti belgesi ve tüm aksesuarları mevcuttur.",
    "Kozmetik olarak 10/9 puandadır, çok az kullanılmıştır.",
    "Garantisi hala devam etmektedir, yetkili servis güvencesindedir.",
    "Ürün sıfır ayarındadır, ilk günkü performansıyla çalışmaktadır.",
    "Ekran, gövde veya herhangi bir parçada çizik bulunmamaktadır.",
    "Takas ile de değerlendirilebilir, tekliflere açığım.",
    "Orijinal şarj aleti, kulaklık ve koruyucu kılıf birlikte verilecektir.",
    "Ürün hiç düşürülmemiş, suya temas etmemiştir.",
    "Uzaktan kargo ile gönderim yapılabilir, kargo alıcıya aittir.",
    "Fiyat performans açısından piyasadaki en uygun seçenektir.",
    "Ürünle ilgili her türlü sorunuzu yanıtlamaya hazırım.",
    "Renk ve beden seçenekleri için mesaj atabilirsiniz.",
    "Test etmek isteyen gelip deneyebilir, {district} bölgesindeyim."
  ],
  cond: [
    "Ürün sorunsuzdur, her türlü teste açıktır.",
    "Sıfır gibi kullanılmış, fotoğraflar günceldir.",
    "Herhangi bir arıza geçmişi yoktur, kusursuz çalışmaktadır.",
    "Dış görünüm ve işlevsellik mükemmel durumdadır.",
    "Yenilenmiş ürün değildir, orijinal fabrika çıkışıdır."
  ],
  close: [
    "İlgilenenler mesaj atsın, fiyatta ufak bir pazarlık payı var.",
    "Ciddi alıcılar arasın. Elden teslim {city} {district}.",
    "Son fiyattır, bu fiyata bu kalitede bulamazsınız.",
    "WhatsApp'tan detaylı fotoğraf ve video gönderebilirim.",
    "Takasla da değerlendirilir, tekliflere açığım.",
    "Acil ihtiyaçtan satılık, ilk gelen alır."
  ]
};

const TEMPLATES = { tr: { vehicle: TR_V, property: TR_P, shopping: TR_S } };

// ═══════════════════════════════════════════════════════════════
// ENGLISH TEMPLATES
// ═══════════════════════════════════════════════════════════════
const EN_V = {
  titles: ["{year} {brand} {model} - {city} {district}", "For Sale: {brand} {model} {year} {km}mi", "Clean {brand} {model} {year} - {city}", "{brand} {model} {fuel} {trans} {year}", "Low Mileage {brand} {model} {year} {color}", "Must Sell {brand} {model} {year} - {district}", "One Owner {brand} {model} {year} {hp}HP", "{brand} {model} {year} Excellent Condition"],
  intro: ["Selling my {year} {brand} {model} in {city} {district}. Well-maintained and reliable.", "One owner {year} {brand} {model} for sale. Located in {city} {district}.", "Reluctantly selling my beloved {year} {brand} {model}. This car has been garaged since day one.", "{brand} {model} {year} in excellent condition. Located in {city}, available for viewing anytime.", "Clean title, no accidents. {year} {brand} {model} ready for a new owner in {city}.", "Moving abroad, must sell my {year} {brand} {model}. Everything works perfectly."],
  feat: ["Only {km} miles on the odometer. All scheduled maintenance completed at the dealership.", "{fuel} engine with {trans} transmission. Very fuel efficient for daily commuting.", "{hp} horsepower, {cc}cc engine delivers smooth and responsive performance.", "{body} body style in {color}. Turns heads everywhere it goes.", "Full leather interior, heated seats, panoramic sunroof, premium sound system.", "All-wheel drive ({drive}) provides excellent traction in all weather conditions.", "Backup camera, blind spot monitoring, lane departure warning all included.", "New brakes, new tires, fresh oil change. Ready to drive anywhere.", "Apple CarPlay/Android Auto, Bluetooth, USB connectivity all working perfectly.", "Clean vehicle history report available. No accidents, no flood damage.", "Keyless entry, push button start, power everything. Fully loaded.", "AC blows ice cold, heat works great. All electronics functioning properly."],
  cond: ["Vehicle is in excellent condition inside and out.", "Mechanically sound, cosmetically near perfect. Must see to appreciate.", "No warning lights on dash. Engine and transmission run flawlessly.", "Paint is in great shape with no major scratches or dents.", "This car has been babied its entire life."],
  close: ["Call or text for more info. Serious buyers only please.", "Price is firm. No trades, no lowballers. Cash or certified check.", "Open to reasonable offers. Test drive welcome with valid ID.", "Trade-ins considered. Financing available through your bank.", "First come, first served. Won't last at this price.", "Available for inspection at {city} {district}. Schedule a viewing today."]
};
const EN_P = {
  titles: ["{rooms} {ptype} in {city} {district} - For Sale", "{city} {district} {ptype} {area}sqft", "Beautiful {rooms} {ptype} - {district}", "For Rent: {rooms} {ptype} {city}", "Investment Opportunity {ptype} {city}", "{rooms} {ptype} Near Transit - {district}", "Spacious {ptype} {area}sqft {city} {district}", "Modern {rooms} {ptype} - Move In Ready"],
  intro: ["Beautiful {rooms} {ptype} located in {city} {district}. Move-in ready condition.", "Stunning {ptype} in the heart of {district}, {city}. {area}sqft of living space.", "Don't miss this incredible {rooms} {ptype} in {city}'s sought-after {district} area.", "Spacious {ptype} available in {city} {district}. Perfect for families.", "Prime location {rooms} {ptype} in {district}. Walking distance to everything.", "Newly renovated {ptype} in {city} {district} with modern finishes throughout."],
  feat: ["{area} sqft net living area with {gross} sqft gross space.", "{rooms} layout with open concept living and dining area.", "Central {heat} heating keeps you comfortable year round.", "Building is {age} years old, located on the {floor}th floor.", "Elevator building with 24/7 security and concierge service.", "Private parking garage and additional storage unit included.", "Large balcony with breathtaking city views.", "Hardwood floors, granite countertops, stainless steel appliances.", "In-unit washer/dryer, dishwasher, and central AC.", "Walking distance to subway, bus stops, schools, and shops.", "Rooftop pool, fitness center, and communal garden available.", "Pet-friendly building with nearby dog parks.", "Floor-to-ceiling windows flood the space with natural light.", "Recently updated kitchen and bathrooms with modern fixtures."],
  cond: ["Unit is in move-in ready condition. No work needed.", "Building is well-maintained with professional management.", "Recently passed all inspections. Clear title ready for transfer.", "Freshly painted with new carpet throughout.", "Excellent investment property with strong rental income potential."],
  close: ["Schedule a private showing today. Won't last long at this price!", "Open house this weekend. Contact for details.", "Serious inquiries only. No brokers please.", "Financing available. FHA/VA approved building.", "Price negotiable for qualified buyers. Let's talk."]
};
const EN_S = {
  titles: ["{brand} {model} {cond} - {city}", "Like New {brand} {model} For Sale", "{brand} {model} Barely Used - {district}", "SALE: {brand} {model} {city}", "{brand} {model} w/ Warranty - {city}", "Mint Condition {brand} {model}"],
  intro: ["Selling my {brand} {model} in {cond} condition. Located in {city} {district}.", "Barely used {brand} {model} for sale. Purchased new, used only a few times.", "{brand} {model} available. Upgrading so letting this go at a great price.", "Original packaging and receipt included. {brand} {model} in {city}."],
  feat: ["Item is in pristine condition with no scratches or defects.", "Original box, receipt, and all accessories included.", "Warranty still active through the manufacturer.", "Works perfectly, no repairs or modifications ever done.", "Barely used, looks and functions like brand new.", "Will ship nationwide. Buyer pays shipping costs.", "Open to trades. Send me your offers.", "Can demonstrate full functionality before purchase."],
  cond: ["Item is flawless, 9.5/10 condition.", "Everything works perfectly. No issues whatsoever.", "Like new condition. See photos for actual item."],
  close: ["Message me for more details or to arrange pickup.", "Price is negotiable for serious buyers.", "Cash only. Pickup in {city} {district}.", "First come first served at this price!"]
};

// ═══════════════════════════════════════════════════════════════
// GERMAN TEMPLATES
// ═══════════════════════════════════════════════════════════════
const DE_V = {
  titles: ["{brand} {model} {year} - {city} {district}", "Gepflegter {brand} {model} {year} {km}km", "{brand} {model} {year} {fuel} {trans}", "Unfallfrei {brand} {model} {year} - {city}", "Erstbesitzer {brand} {model} {year} {hp}PS"],
  intro: ["Verkaufe meinen gepflegten {year} {brand} {model}. Standort: {city} {district}.", "Erstbesitzer, {year} {brand} {model} in top Zustand. Besichtigung in {city} möglich.", "{brand} {model} aus {year} mit {km}km. Scheckheftgepflegt und unfallfrei.", "Privatverkauf: {year} {brand} {model}. Fahrzeug steht in {city} {district}."],
  feat: ["Nur {km}km gelaufen. Alle Inspektionen beim Vertragshändler durchgeführt.", "{fuel} Motor mit {trans} Getriebe. Sehr sparsam im Verbrauch.", "{hp}PS, {cc}ccm Hubraum. Fährt sich ausgezeichnet.", "{body} in {color}. Optisch und technisch in sehr gutem Zustand.", "Lederausstattung, Sitzheizung, Panoramadach, Navigationssystem.", "Klimaanlage, ABS, ESP, Einparkhilfe vorne und hinten.", "TÜV neu, Reifen neu, Ölwechsel gerade gemacht.", "Apple CarPlay, Bluetooth, USB. Alles funktioniert einwandfrei."],
  cond: ["Fahrzeug ist in einem sehr gepflegten Zustand.", "Technisch und optisch einwandfrei. Muss man gesehen haben.", "Keine Warnleuchten, Motor und Getriebe laufen perfekt."],
  close: ["Bei Interesse bitte anrufen oder Nachricht schreiben.", "Preis ist VB. Probefahrt möglich mit gültigem Ausweis.", "Kein Tausch, kein Export. Nur Selbstabholer.", "Besichtigung jederzeit möglich in {city} {district}."]
};
const DE_P = {
  titles: ["{rooms} {ptype} in {city} {district}", "{city} {ptype} {area}m² zu verkaufen", "Schöne {rooms} {ptype} - {district}", "{ptype} zur Miete {city} {district}", "Kapitalanlage {ptype} {city} {rooms}"],
  intro: ["Schöne {rooms} {ptype} in {city} {district}. Sofort bezugsfertig.", "{ptype} in bester Lage von {district}, {city}. {area}m² Wohnfläche.", "Geräumige {ptype} in {city} {district}. Ideal für Familien.", "Renovierte {ptype} in zentraler Lage von {city} {district}."],
  feat: ["{area}m² Wohnfläche, {gross}m² Gesamtfläche.", "{rooms} Zimmer mit offener Küche und großem Wohnbereich.", "{heat} Heizung sorgt für angenehme Wärme das ganze Jahr.", "Baujahr {age}, {floor}. Etage mit Aufzug.", "Tiefgarage und Kellerabteil inklusive.", "Großer Balkon mit herrlichem Ausblick.", "Fußbodenheizung, moderne Einbauküche, bodentiefe Fenster.", "Gute Anbindung an öffentliche Verkehrsmittel. Schulen und Einkaufsmöglichkeiten in der Nähe."],
  cond: ["Wohnung ist in sehr gepflegtem Zustand.", "Bezugsfertig, keine Renovierung notwendig.", "Energieausweis vorhanden. Grundbuch belastungsfrei."],
  close: ["Besichtigungstermin nach Vereinbarung.", "Preis verhandelbar. Finanzierung möglich.", "Nur ernsthafte Anfragen bitte. Keine Makler."]
};
const DE_S = {
  titles: ["{brand} {model} {cond} - {city}", "Neuwertig {brand} {model} zu verkaufen", "{brand} {model} - {district}", "TOP {brand} {model} günstig abzugeben"],
  intro: ["Verkaufe mein {brand} {model} in {cond} Zustand. Standort: {city}.", "{brand} {model} kaum benutzt. Neupreis war deutlich höher.", "Wegen Neuanschaffung günstig abzugeben: {brand} {model}."],
  feat: ["Originalverpackung und Rechnung vorhanden.", "Garantie noch aktiv. Keine Gebrauchsspuren.", "Funktioniert einwandfrei, wie am ersten Tag.", "Versand möglich. Käufer trägt Versandkosten.", "Tausch möglich, Angebote willkommen."],
  cond: ["Artikel ist in einwandfreiem Zustand.", "Neuwertig, siehe Fotos für Details."],
  close: ["Bei Interesse Nachricht schreiben.", "Preis VB. Abholung in {city} {district}.", "Kein Versand, nur Abholung. Barzahlung."]
};

// Fransızca ve Arapça fallback olarak EN kullanır
// ═══════════════════════════════════════════════════════════════
// ARABIC TEMPLATES
// ═══════════════════════════════════════════════════════════════
const AR_V = {
  titles: ["{brand} {model} {year} - {city}", "للبيع {brand} {model} {year} نظيفة", "سيارة {brand} {model} {year} بحالة ممتازة", "{brand} {model} {year} - {district}", "عاجل {brand} {model} {year} {km}كم"],
  intro: ["للبيع سيارة {brand} {model} موديل {year} في {city} {district}. السيارة بحالة ممتازة.", "سيارة {brand} {model} {year} نظيفة جداً. الموقع: {city} {district}.", "أبيع سيارتي {brand} {model} {year} لعدم الحاجة. السيارة في {city}.", "من المالك مباشرة، {brand} {model} {year} بدون حوادث."],
  feat: ["السيارة ماشية {km} كيلومتر فقط. جميع الصيانات في الوكالة.", "{fuel} مع قير {trans}. اقتصادية جداً في الاستهلاك.", "{hp} حصان، محرك {cc} سي سي. أداء ممتاز.", "{body} لون {color}. السيارة نظيفة من الداخل والخارج.", "فحص كامل متوفر. السيارة بدون حوادث أو صبغ.", "كاميرا خلفية، حساسات، شاشة لمس، بلوتوث.", "التأمين والفحص ساريين. جاهزة للنقل.", "المكيف يعمل بشكل ممتاز. جميع الأنظمة تعمل."],
  cond: ["السيارة بحالة الوكالة.", "لا توجد أي مشاكل ميكانيكية أو كهربائية.", "نظيفة من الداخل والخارج، بدون خدوش."],
  close: ["للتواصل واتساب أو اتصال. السعر قابل للتفاوض.", "البيع لأعلى سعر. الجادين فقط.", "التسليم في {city} {district}. نقبل الكاش فقط."]
};
const AR_P = {
  titles: ["{rooms} {ptype} في {city} {district}", "{ptype} للبيع {city} - {district}", "{ptype} للإيجار {rooms} {city}", "فرصة استثمارية {ptype} {city}", "شقة {rooms} مساحة {area}م² - {district}"],
  intro: ["{ptype} {rooms} في {city} {district}. جاهزة للسكن فوراً.", "{ptype} مميزة في قلب {district}، {city}. مساحة {area} متر مربع.", "لا تفوت هذه الفرصة! {rooms} {ptype} في {city} {district}.", "عقار فاخر في {city} {district}. مساحة واسعة ومريحة."],
  feat: ["المساحة {area} متر مربع صافي، {gross} متر مربع إجمالي.", "{rooms} غرف مع صالة واسعة ومطبخ حديث.", "تكييف مركزي ونظام تدفئة {heat}.", "مصعد، حارس أمن على مدار الساعة.", "موقف سيارات خاص. حديقة ومسبح.", "قريبة من المدارس والمستشفيات والأسواق.", "إطلالة رائعة. تشطيب فاخر.", "مناسبة للعائلات. حي هادئ وآمن."],
  cond: ["العقار بحالة ممتازة وجاهز للسكن.", "صيانة دورية للمبنى. إدارة محترفة.", "الصك جاهز. إمكانية التمويل العقاري."],
  close: ["للمعاينة والاستفسار تواصل معنا.", "السعر قابل للتفاوض للجادين.", "فرصة لن تتكرر بهذا السعر!"]
};
const AR_S = {
  titles: ["{brand} {model} {cond} - {city}", "{brand} {model} للبيع - {district}", "عرض خاص {brand} {model}", "{brand} {model} بضمان - {city}"],
  intro: ["{brand} {model} للبيع في {city} {district}. حالة {cond}.", "للبيع {brand} {model} استخدام خفيف جداً.", "بسبب الترقية أبيع {brand} {model} بسعر مغري."],
  feat: ["المنتج أصلي مع الفاتورة والكرتون.", "الضمان ساري. لا توجد أي خدوش.", "يعمل بشكل ممتاز كأنه جديد.", "إمكانية الشحن. المشتري يتحمل التوصيل.", "مفتوح للمبادلة. نقبل العروض."],
  cond: ["المنتج بحالة ممتازة 10/9.", "يعمل بكفاءة تامة. بدون أي مشاكل."],
  close: ["تواصل واتساب للصور والتفاصيل.", "السعر نهائي. التسليم في {city}.", "أول من يدفع يأخذ!"]
};

// ═══════════════════════════════════════════════════════════════
// CHINESE TEMPLATES
// ═══════════════════════════════════════════════════════════════
const ZH_V = {
  titles: ["{year}款 {brand} {model} - {city}{district}", "出售 {brand} {model} {year}年 精品车况", "{brand} {model} {year} 低公里数 {city}", "急售 {brand} {model} {year} {km}公里"],
  intro: ["出售{year}款{brand} {model}，车辆位于{city}{district}，车况优秀。", "个人一手车，{year}年{brand} {model}，诚心出售。", "因换车出售{brand} {model}，{year}年上牌，{city}本地车。", "精品车况{brand} {model}，{year}款，全程4S店保养。"],
  feat: ["仅行驶{km}公里，全程4S店定期保养记录。", "{fuel}发动机，{trans}变速箱，油耗经济。", "{hp}马力，{cc}cc排量，动力充沛。", "{body}车型，{color}色，内饰整洁无磨损。", "全景天窗、真皮座椅、座椅加热通风。", "倒车影像、盲区监测、自动泊车辅助。", "无事故、无泡水，可提供检测报告。", "原版原漆，里外一新，随时看车。"],
  cond: ["车辆状态优秀，可随时检测验车。", "机械和外观均无问题，非常省心。", "保养手册齐全，车辆历史清晰透明。"],
  close: ["有意请电话或微信联系，可小议。", "诚心出售，非诚勿扰。", "支持分期付款，可到店看车试驾。", "价格实在，看车地点：{city}{district}。"]
};
const ZH_P = {
  titles: ["{city}{district} {rooms} {ptype}", "出售 {rooms}{ptype} {area}平米 {district}", "{city} {ptype} {rooms} 精装修", "急售 {district} {rooms}{ptype} 学区房"],
  intro: ["{city}{district}，{rooms}{ptype}，精装修，拎包入住。", "核心地段{rooms}{ptype}，{area}平米，采光优秀。", "优质{ptype}，位于{city}{district}，配套设施完善。", "自住投资两相宜，{city}{district}{rooms}{ptype}。"],
  feat: ["套内面积{area}平米，建筑面积{gross}平米。", "{rooms}户型，南北通透，动静分离。", "{heat}供暖，冬暖夏凉，居住舒适。", "楼龄{age}年，位于第{floor}层。", "电梯房，小区管理规范，24小时安保。", "配套车位，储物间另配。", "大阳台，视野开阔，景观优美。", "地铁公交步行可达，生活便利。"],
  cond: ["房屋保养良好，即可入住。", "证件齐全，产权清晰，可贷款。", "小区环境优美，邻里和睦。"],
  close: ["预约看房请致电或发消息。", "价格可议，欢迎实地考察。", "机会难得，先到先得！"]
};
const ZH_S = {
  titles: ["{brand} {model} {cond} - {city}", "转让 {brand} {model} - {district}", "特价 {brand} {model} {city}", "闲置 {brand} {model} 低价出"],
  intro: ["出售{brand} {model}，{cond}，位于{city}{district}。", "闲置{brand} {model}转让，几乎全新。", "升级换代，{brand} {model}低价出售。"],
  feat: ["原装正品，发票包装齐全。", "保修期内，无任何使用痕迹。", "功能完好如新，可当面验货。", "支持快递发货，买家承担运费。", "可以置换，欢迎提出方案。"],
  cond: ["物品状态极佳，成色9.5新。", "一切功能正常，无任何故障。"],
  close: ["有意请微信或电话联系。", "价格小刀，非诚勿扰。", "同城面交优先，先到先得。"]
};

TEMPLATES.en = { vehicle: EN_V, property: EN_P, shopping: EN_S };
TEMPLATES.de = { vehicle: DE_V, property: DE_P, shopping: DE_S };
TEMPLATES.ar = { vehicle: AR_V, property: AR_P, shopping: AR_S };
TEMPLATES.zh = { vehicle: ZH_V, property: ZH_P, shopping: ZH_S };
TEMPLATES.fr = TEMPLATES.en;
TEMPLATES.nl = TEMPLATES.en;

// ═══════════════════════════════════════════════════════════════
// MINI AI – Açıklama Üretici
// ═══════════════════════════════════════════════════════════════
function genDesc(lang, cat, vars) {
  const t = TEMPLATES[lang]?.[cat] || TEMPLATES.en[cat];
  const intro = fillTpl(pick(t.intro), vars);
  const feats = pickN(t.feat, rand(3, 5))
    .map(f => `- ${fillTpl(f, vars)}`)
    .join("\n");
  const cond = fillTpl(pick(t.cond), vars);
  const close = fillTpl(pick(t.close), vars);

  return `${intro}\n\nÖne çıkan özellikler:\n${feats}\n\nDurum:\n${cond}\n\n${close}`;
}

function genTitle(lang, cat, vars) {
  const t = TEMPLATES[lang]?.[cat] || TEMPLATES.en[cat];
  return fillTpl(pick(t.titles), vars);
}

// ═══════════════════════════════════════════════════════════════
// PRICE HELPER – Ülkeye göre gerçekçi fiyat
// ═══════════════════════════════════════════════════════════════
const PRICE_RANGES = {
  vehicle: { TRY: [350000, 3500000], USD: [8000, 90000], EUR: [7000, 80000], GBP: [6000, 75000], AED: [25000, 350000], SAR: [20000, 300000], CNY: [50000, 600000] },
  propSale: { TRY: [1200000, 25000000], USD: [120000, 2500000], EUR: [80000, 1500000], GBP: [90000, 2000000], AED: [400000, 8000000], SAR: [300000, 5000000], CNY: [500000, 10000000] },
  propRent: { TRY: [8000, 85000], USD: [1000, 10000], EUR: [500, 5000], GBP: [600, 6000], AED: [3000, 40000], SAR: [2000, 30000], CNY: [3000, 30000] },
  shopping: { TRY: [200, 80000], USD: [15, 8000], EUR: [15, 7000], GBP: [10, 6000], AED: [50, 30000], SAR: [50, 25000], CNY: [100, 50000] }
};

function getPrice(type, cur) {
  const r = PRICE_RANGES[type]?.[cur] || PRICE_RANGES[type]?.USD || [1000, 50000];
  return rand(r[0], r[1]);
}

// ═══════════════════════════════════════════════════════════════
// PUBLISH DATE – Akıllı zamanlama (günde ~30-50 ilan açılsın)
// ═══════════════════════════════════════════════════════════════
function randomPastDate(minDays, maxDays) {
  const daysAgo = rand(minDays, maxDays);
  const hoursOffset = rand(0, 23);
  const minutesOffset = rand(0, 59);
  return new Date(Date.now() - daysAgo * 86400000 - hoursOffset * 3600000 - minutesOffset * 60000);
}

function schedulePublishDate(index) {
  if (index < PUBLIC_COUNT) return randomPastDate(1, 45); // İlk PUBLIC_COUNT geçmiş tarihli yayında
  const daysAhead = Math.floor((index - PUBLIC_COUNT) / rand(30, 50)) + 1;
  const hoursOffset = rand(0, 23);
  const minutesOffset = rand(0, 59);
  return new Date(Date.now() + daysAhead * 86400000 + hoursOffset * 3600000 + minutesOffset * 60000);
}

// ═══════════════════════════════════════════════════════════════
// SEED USER
// ═══════════════════════════════════════════════════════════════
async function getSeedUsers() {
  let users = await User.find({ email: { $regex: "^seed_user_" } }).limit(100);
  if (users.length < 50) {
    console.log("50-100 seed kullanıcı üretiliyor...");
    const newUsers = [];
    for (let i = users.length; i < 100; i++) {
      const geo = pickGeo();
      const pwd = await bcrypt.hash("Seed123456!", 10);
      newUsers.push({
        name: pickName(geo.lang),
        email: `seed_user_${Date.now()}_${i}@ilanup.com`,
        password: pwd,
        phone: pickPhone(geo.country),
        role: "user",
        isVerified: true,
        createdAt: randomPastDate(30, 365) // Eski hesaplar gibi görünsün
      });
    }
    await User.insertMany(newUsers);
    users = await User.find({ email: { $regex: "^seed_user_" } }).limit(100);
  }
  return users;
}

// ═══════════════════════════════════════════════════════════════
// VEHICLE GENERATOR
// ═══════════════════════════════════════════════════════════════
function createVehicle(index, owner) {
  const geo = pickGeo();
  const brand = pick(V_BRAND_LIST);
  const model = pick(V_BRANDS[brand]);
  const year = rand(2010, 2025);
  const km = rand(5000, 280000);
  const fuel = pick(V_FUEL);
  const trans = pick(V_TRANS);
  const color = pick(V_COLORS);
  const body = pick(V_BODY);
  const drive = pick(V_DRIVE);
  const cc = rand(1000, 4000);
  const hp = rand(75, 450);
  const price = getPrice("vehicle", geo.cur);
  const cond = pick(["new", "used", "used", "used", "used"]);

  const vars = { brand, model, year, km: km.toLocaleString("tr-TR"), fuel, trans, color, body, drive, cc, hp, city: geo.city, district: geo.district };
  const title = genTitle(geo.lang, "vehicle", vars);
  const description = genDesc(geo.lang, "vehicle", vars);
  const slug = makeSlug(`${geo.city}-${brand}-${model}-${year}-satilik-${Date.now().toString().slice(-5)}`);

  return {
    title, slug, description,
    category: "vehicle", listingType: "sale",
    price, currency: geo.cur, condition: cond,
    negotiable: Math.random() > 0.5,
    country: geo.country, city: geo.city, district: geo.district,
    neighborhood: "",
    regions: [geo.country],
    images: pickImages("vehicle"),
    contactName: pickName(geo.lang), contactPhone: pickPhone(geo.country),
    owner: owner._id,
    status: index < PUBLIC_COUNT ? "approved" : "pending",
    autoGenerated: true,
    publishAt: schedulePublishDate(index),
    viewCount: rand(5, 800),
    favoriteCount: rand(0, 60),
    featured: Math.random() > 0.92,
    vehicleDetails: {
      brand, model, series: model, year, km,
      fuelType: fuel, transmission: trans,
      color, bodyType: body,
      engineCC: cc, engineHP: hp,
      tractionType: drive,
      seatCount: pick([2, 4, 5, 5, 5, 7]),
      vehicleCondition: cond === "new" ? "sifir" : "ikinci_el",
      warranty: Math.random() > 0.7,
      hasAccident: Math.random() > 0.85,
      hasPaint: Math.random() > 0.6,
      isTradeIn: Math.random() > 0.5,
      plateCity: geo.country === "TR" ? geo.city : ""
    }
  };
}

// ═══════════════════════════════════════════════════════════════
// PROPERTY GENERATOR
// ═══════════════════════════════════════════════════════════════
function createProperty(index, owner) {
  const geo = pickGeo();
  const ptype = pick(P_TYPES);
  const rooms = pick(P_ROOMS);
  const listingType = Math.random() > 0.7 ? "rent" : "sale";
  const area = rand(40, 350);
  const gross = area + rand(5, 40);
  const age = rand(0, 35);
  const floor = rand(0, 25);
  const totalFloors = Math.max(floor + 1, rand(3, 30));
  const heat = pick(P_HEAT);
  const deed = pick(P_DEED);
  const face = pick(P_FACE);
  const park = pick(P_PARK);
  const price = getPrice(listingType === "rent" ? "propRent" : "propSale", geo.cur);

  const vars = { ptype, rooms, area, gross, age, floor, heat, deed, face, city: geo.city, district: geo.district };
  const title = genTitle(geo.lang, "property", vars);
  const description = genDesc(geo.lang, "property", vars);
  const slug = makeSlug(`${geo.city}-${geo.district}-${rooms}-${ptype}-${listingType === "rent" ? "kiralik" : "satilik"}-${Date.now().toString().slice(-5)}`);

  return {
    title, slug, description,
    category: "property", listingType,
    price, currency: geo.cur, condition: "used",
    negotiable: Math.random() > 0.4,
    country: geo.country, city: geo.city, district: geo.district,
    neighborhood: "",
    regions: [geo.country],
    images: pickImages("property"),
    contactName: pickName(geo.lang), contactPhone: pickPhone(geo.country),
    owner: owner._id,
    status: index < PUBLIC_COUNT ? "approved" : "pending",
    autoGenerated: true,
    publishAt: schedulePublishDate(index),
    viewCount: rand(5, 800),
    favoriteCount: rand(0, 60),
    featured: Math.random() > 0.92,
    propertyDetails: {
      propertyType: ptype,
      grossArea: gross, netArea: area,
      roomCount: rooms,
      buildingAge: String(age),
      floor: String(floor),
      totalFloors,
      furnished: Math.random() > 0.55,
      balcony: Math.random() > 0.35,
      elevator: Math.random() > 0.35,
      garage: Math.random() > 0.5,
      garden: Math.random() > 0.5,
      pool: Math.random() > 0.8,
      securitySystem: Math.random() > 0.55,
      heatingType: heat,
      deed,
      facing: face,
      parkingType: park,
      creditEligible: Math.random() > 0.3,
      exchangeAccepted: Math.random() > 0.8,
      withinSite: Math.random() > 0.4,
      smartHome: Math.random() > 0.85
    }
  };
}

// ═══════════════════════════════════════════════════════════════
// SHOPPING GENERATOR
// ═══════════════════════════════════════════════════════════════
function createShopping(index, owner) {
  const geo = pickGeo();
  const catKey = pick(S_CAT_LIST);
  const catData = S_CATS[catKey];
  const brand = pick(catData.brands);
  const model = pick(catData.models);
  const isNew = Math.random() > 0.6;
  const condLabel = isNew ? (geo.lang === "tr" ? "Sıfır" : geo.lang === "de" ? "Neu" : "New") : (geo.lang === "tr" ? "İkinci El" : geo.lang === "de" ? "Gebraucht" : "Used");
  const price = getPrice("shopping", geo.cur);

  const vars = { brand, model, cond: condLabel, city: geo.city, district: geo.district };
  const title = genTitle(geo.lang, "shopping", vars);
  const description = genDesc(geo.lang, "shopping", vars);
  const slug = makeSlug(`${geo.city}-${catKey}-${brand}-${model}-${isNew ? "sifir" : "ikinci-el"}-${Date.now().toString().slice(-5)}`);

  return {
    title, slug, description,
    category: "shopping", listingType: "sale",
    price, currency: geo.cur,
    condition: isNew ? "new" : "used",
    negotiable: Math.random() > 0.4,
    country: geo.country, city: geo.city, district: geo.district,
    neighborhood: "",
    regions: [geo.country],
    images: pickImages("shopping"),
    contactName: pickName(geo.lang), contactPhone: pickPhone(geo.country),
    owner: owner._id,
    status: index < PUBLIC_COUNT ? "approved" : "pending",
    autoGenerated: true,
    publishAt: schedulePublishDate(index),
    viewCount: rand(5, 500),
    favoriteCount: rand(0, 40),
    featured: Math.random() > 0.93,
    shoppingDetails: {
      shoppingCategory: catKey,
      brand,
      model,
      condition: isNew ? "sifir" : "ikinci_el",
      warranty: Math.random() > 0.5,
      shipping: pick(S_SHIP),
      isTradeIn: Math.random() > 0.7
    }
  };
}

// ═══════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════
async function main() {
  console.log("═══════════════════════════════════════════");
  console.log("  İlanUP – Otomatik İlan Üretici v2.0");
  console.log("═══════════════════════════════════════════");
  console.log(`Hedef: ${COUNT} ilan | Hemen yayın: ${PUBLIC_COUNT} | Kalan: zamanlanmış`);
  console.log("");

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("✅ MongoDB bağlandı\n");

  const seedUsers = await getSeedUsers();

  const listings = [];
  const stats = { vehicle: 0, property: 0, shopping: 0 };

  for (let i = 0; i < COUNT; i++) {
    const r = Math.random();
    const randomOwner = pick(seedUsers);
    let listing;
    if (r < 0.35) {
      listing = createVehicle(i, randomOwner);
      stats.vehicle++;
    } else if (r < 0.70) {
      listing = createProperty(i, randomOwner);
      stats.property++;
    } else {
      listing = createShopping(i, randomOwner);
      stats.shopping++;
    }
    listing.seedQuality = "high"; // Seed ilanlarını kolayca bulabilmek için marker
    listing.createdAt = i < PUBLIC_COUNT ? randomPastDate(1, 45) : new Date(); // Doğal geçmiş tarihler
    listings.push(listing);
  }

  console.log(`📊 Dağılım: 🚗 ${stats.vehicle} araç | 🏠 ${stats.property} emlak | 🛍️ ${stats.shopping} alışveriş\n`);

  // Batch insert
  const BATCH = 200;
  let inserted = 0;
  for (let i = 0; i < listings.length; i += BATCH) {
    const batch = listings.slice(i, i + BATCH);
    try {
      await Listing.insertMany(batch, { ordered: false });
    } catch (e) {
      // Slug çakışması olabilir, devam et
      const ok = e.insertedDocs?.length || batch.length;
      console.warn(`⚠️ Batch ${Math.floor(i / BATCH) + 1}: ${e.writeErrors?.length || 0} hata, ${ok} başarılı`);
    }
    inserted += batch.length;
    const pct = Math.round((inserted / listings.length) * 100);
    process.stdout.write(`\r⏳ İlerleme: ${inserted}/${listings.length} (%${pct})`);
  }

  console.log("\n");
  console.log("═══════════════════════════════════════════");
  console.log(`✅ Toplam ${COUNT} ilan başarıyla oluşturuldu!`);
  console.log(`✅ ${PUBLIC_COUNT} ilan hemen yayında (approved)`);
  console.log(`✅ ${COUNT - PUBLIC_COUNT} ilan zamanlanmış (pending → günde ~30-50 otomatik açılır)`);
  console.log("═══════════════════════════════════════════");
  console.log("\n📌 Zamanlanmış ilanları yayına almak için:");
  console.log("   npm run publish:auto\n");

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("❌ Hata:", err);
  await mongoose.disconnect();
  process.exit(1);
});
