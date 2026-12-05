/**
 * İşletme sayfasının (app/business/[id]/page.tsx) kayıttan okuduğu bilgiler (5.12.2026, kullanıcı odaklı düzen).
 *
 * Sayfa yalnızca kayıtta gerçekten olanı gösterir. Boş alan için yer tutucu, tahmin ya da varsayılan değer yazılmaz.
 * Örneğin price_range alanı neredeyse her kayıtta aynı varsayılan değerle geldiği için sayfada da yapılandırılmış
 * veride de kullanılmaz.
 */
import { disMenu } from './disMenu';

// ─── Telefon, web sitesi, Instagram, yol tarifi ──────────────────────────────────────────────────────────────────

/** Aranabilir telefon bağlantısı (tel:+90…); numara yoksa null. */
export function telefonBaglantisi(telefon: unknown): string | null {
  const rakam = String(telefon ?? '').replace(/\D/g, '');
  if (!rakam) return null;
  if (rakam.startsWith('90') && rakam.length === 12) return `tel:+${rakam}`;
  if (rakam.startsWith('0')) return `tel:+90${rakam.slice(1)}`;
  if (rakam.length === 10) return `tel:+90${rakam}`;
  return `tel:${rakam}`;
}

/** Telefonu okunur yazar: on bir haneli numara "0XXX XXX XX XX" biçiminde yazılır. Tanınmayan biçim olduğu gibi kalır. */
export function telefonMetni(telefon: unknown): string {
  const ham = String(telefon ?? '').trim();
  let rakam = ham.replace(/\D/g, '');
  if (rakam.startsWith('90') && rakam.length === 12) rakam = `0${rakam.slice(2)}`;
  if (rakam.length === 10 && !rakam.startsWith('0')) rakam = `0${rakam}`;
  if (rakam.length !== 11 || !rakam.startsWith('0')) return ham;
  return `${rakam.slice(0, 4)} ${rakam.slice(4, 7)} ${rakam.slice(7, 9)} ${rakam.slice(9)}`;
}

/** İşletmenin kendi web sitesi. Menuland adresleri ve Instagram bağlantıları (ayrıca gösterilir) site sayılmaz. */
export function webSitesi(ham: unknown): { adres: string; alanAdi: string } | null {
  const site = disMenu(ham);
  if (!site || site.menuland) return null;
  if (/(^|\.)instagram\.com$/.test(site.alanAdi)) return null;
  return { adres: site.adres, alanAdi: site.alanAdi };
}

/** Instagram bağlantısı ve kullanıcı adı (@ad); bağlantı Instagram'a gitmiyorsa null. */
export function instagramHesabi(ham: unknown): { adres: string; ad: string | null } | null {
  const baglanti = disMenu(ham);
  if (!baglanti || !/(^|\.)instagram\.com$/.test(baglanti.alanAdi)) return null;
  const ilkParca = new URL(baglanti.adres).pathname.split('/').filter(Boolean)[0] || '';
  const ad = /^[A-Za-z0-9._]{1,30}$/.test(ilkParca) && !['p', 'reel', 'reels', 'stories', 'explore'].includes(ilkParca)
    ? `@${ilkParca}`
    : null;
  return { adres: baglanti.adres, ad };
}

/** Google Haritalar'da bu noktaya yol tarifi. */
export function yolTarifiAdresi(enlem: number, boylam: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${enlem},${boylam}`;
}

// ─── Görsel ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** Dosya adının kökü: …/6ad403b6a78f1_medium.webp → 6ad403b6a78f1 */
function dosyaKoku(adres: string): string {
  const ad = adres.split('?')[0].split('/').pop() || '';
  return ad.replace(/\.[a-z0-9]+$/i, '').replace(/_(medium|thumb)$/i, '');
}

/**
 * İlk fotoğrafın 900 piksellik kopyası (telefonda kullanılır). Kopya yalnızca adı ilk fotoğrafla eşleşiyorsa kullanılır:
 * panelden kaldırılan bir fotoğrafın kopyası kayıtta kalabiliyor (bilinen panel hatası); eşleşme şartı, kaldırılmış bir
 * fotoğrafın sayfaya geri gelmesini önler.
 */
export function ilkFotografinKopyasi(isletme: Record<string, unknown>): string | null {
  const ilk = typeof isletme.image_url_1 === 'string' ? isletme.image_url_1 : '';
  const orta = typeof isletme.image_url_medium === 'string' ? isletme.image_url_medium : '';
  if (!ilk || !orta || !/^https:\/\//i.test(orta)) return null;
  return dosyaKoku(ilk) === dosyaKoku(orta) ? orta : null;
}

// ─── Tanıtım metni ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Tanıtım metninin başı (sayfanın üstü için). Cümle sonunda, yoksa kelime sonunda kesilir. Metin zaten kısaysa tamamı
 * döner; o zaman sayfada ayrı bir "Hakkında" bölümü açılmaz. Telefonda ilk ekranda düğmelerin görünmesi için kısa tutulur.
 */
export function kisaTanitim(metin: unknown, enCok = 130): string | null {
  const temiz = String(metin ?? '').replace(/\s+/g, ' ').trim();
  if (!temiz) return null;
  if (temiz.length <= enCok) return temiz;
  const parca = temiz.slice(0, enCok);
  const cumleSonu = Math.max(parca.lastIndexOf('. '), parca.lastIndexOf('! '), parca.lastIndexOf('? '));
  // Yeterince uzun bir ilk cümle varsa orada kesilir; yoksa kelime sınırında.
  if (cumleSonu >= Math.round(enCok * 0.4)) return parca.slice(0, cumleSonu + 1);
  const kelimeSonu = parca.lastIndexOf(' ');
  return `${parca.slice(0, kelimeSonu > 60 ? kelimeSonu : enCok).replace(/[,;:\-–]+$/, '')}…`;
}

// ─── Olanaklar (uygulamadaki "Mekân Olanakları" ile aynı anahtarlar) ──────────────────────────────────────────────

const OLANAK_ADLARI: Record<string, string> = {
  dine_in: 'Masada servis',
  takeaway: 'Al götür',
  delivery: 'Paket servis',
  outdoor_seating: 'Açık hava / bahçe',
  scenic_view: 'Manzaralı masa',
  vip_room: 'Özel salon',
  fireplace: 'Şömine / kış bahçesi',
  valet: 'Vale',
  free_parking: 'Ücretsiz otopark',
  wifi: 'Wi-Fi',
  high_chair: 'Mama sandalyesi',
  baby_care: 'Bebek bakım odası',
  wheelchair: 'Tekerlekli sandalye erişimi',
  pet_friendly: 'Evcil hayvan dostu',
  live_music: 'Canlı müzik',
  tv_sports: 'Maç yayını / TV',
  smoking_area: 'Açık hava sigara alanı',
  halal: 'Helal',
  vegetarian: 'Vejetaryen seçenekler',
  vegan: 'Vegan seçenekler',
  gluten_free: 'Glutensiz seçenekler',
  organic: 'Organik / yerel malzeme',
  kids_menu: 'Çocuk menüsü',
  credit_card: 'Kredi / banka kartı',
  contactless: 'Temassız ödeme',
  sodexo: 'Sodexo / Pluxee',
  multinet: 'Multinet',
  ticket_edenred: 'Ticket Edenred',
  setcard: 'Setcard',
  metropol: 'MetropolCard',
  cash: 'Nakit',
};

const OLANAK_GRUPLARI: Array<[string, string]> = [
  ['service_options', 'Hizmet'],
  ['amenities', 'Olanaklar'],
  ['dietary_options', 'Mutfak ve diyet'],
  ['payment_methods', 'Ödeme'],
];

const REZERVASYON_KURALI: Record<string, string> = {
  not_required: 'Rezervasyon gerekmez',
  recommended: 'Rezervasyon önerilir',
  required: 'Rezervasyon gerekli',
};

export interface OlanakGrubu {
  baslik: string;
  adlar: string[];
}

/** attributes alanı → başlıklı gruplar; tanınmayan anahtarlar atlanır. */
export function olanaklar(ham: unknown): OlanakGrubu[] {
  let veri: unknown = ham;
  if (typeof ham === 'string') {
    try {
      veri = JSON.parse(ham);
    } catch {
      return [];
    }
  }
  if (!veri || typeof veri !== 'object' || Array.isArray(veri)) return [];
  const kayit = veri as Record<string, unknown>;
  const gruplar: OlanakGrubu[] = [];
  for (const [anahtar, baslik] of OLANAK_GRUPLARI) {
    const liste = Array.isArray(kayit[anahtar]) ? (kayit[anahtar] as unknown[]) : [];
    const adlar = [...new Set(liste.map((k) => (typeof k === 'string' ? OLANAK_ADLARI[k] : undefined)).filter(Boolean))] as string[];
    if (anahtar === 'service_options' && typeof kayit.reservation_policy === 'string' && REZERVASYON_KURALI[kayit.reservation_policy]) {
      adlar.push(REZERVASYON_KURALI[kayit.reservation_policy]);
    }
    if (adlar.length) gruplar.push({ baslik, adlar });
  }
  return gruplar;
}

// ─── Menü ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** 130 → "130 ₺", 12.5 → "12,50 ₺"; fiyat yoksa ya da sıfırsa null. */
export function fiyatMetni(ham: unknown): string | null {
  const sayi = typeof ham === 'number' ? ham : typeof ham === 'string' && ham.trim() !== '' ? Number(ham) : NaN;
  if (!Number.isFinite(sayi) || sayi <= 0) return null;
  const tam = Math.abs(sayi - Math.round(sayi)) < 0.005;
  const metin = tam
    ? Math.round(sayi).toLocaleString('tr-TR')
    : sayi.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${metin} ₺`;
}

function evet(deger: unknown): boolean {
  return deger === true || deger === 1 || deger === '1' || deger === 'true';
}

function metinVeyaNull(deger: unknown): string | null {
  if (typeof deger !== 'string') return null;
  const temiz = deger.trim();
  return temiz ? temiz : null;
}

export interface MenuUrunu {
  anahtar: string;
  ad: string;
  aciklama: string | null;
  icindekiler: string | null;
  alerjenler: string | null;
  fiyat: string | null;
  /** Porsiyon ya da boy seçenekleri (variations alanı) */
  secenekler: Array<{ ad: string; fiyat: string | null }>;
  kalori: number | null;
  alkol: boolean;
  domuz: boolean;
  /** Ürün fotoğrafı: büyük dosya olduğu için sayfada yalnızca dokunulunca açılır. */
  foto: string | null;
}

export interface MenuKategorisi {
  id: string;
  ad: string;
  aciklama: string | null;
  urunler: MenuUrunu[];
}

function secenekler(ham: unknown): MenuUrunu['secenekler'] {
  let veri: unknown = ham;
  if (typeof ham === 'string') {
    try {
      veri = JSON.parse(ham);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(veri)) return [];
  return veri
    .map((s) => (s && typeof s === 'object' ? (s as Record<string, unknown>) : null))
    .filter((s): s is Record<string, unknown> => s !== null && Boolean(metinVeyaNull(s.name)))
    .map((s) => ({ ad: metinVeyaNull(s.name) as string, fiyat: fiyatMetni(s.price) }))
    .slice(0, 12);
}

function urun(ham: unknown, sira: number): MenuUrunu | null {
  if (!ham || typeof ham !== 'object') return null;
  const u = ham as Record<string, unknown>;
  const ad = metinVeyaNull(u.name);
  if (!ad) return null;
  if (u.is_available !== undefined && u.is_available !== null && !evet(u.is_available)) return null;
  const aciklama = metinVeyaNull(u.description);
  const icindekiler = metinVeyaNull(u.ingredients);
  const kalori = Number(u.calories);
  const foto = metinVeyaNull(u.image_url);
  return {
    anahtar: String(u.id ?? `u${sira}`),
    ad,
    aciklama,
    icindekiler: icindekiler && icindekiler !== aciklama ? icindekiler : null,
    alerjenler: metinVeyaNull(u.allergens),
    fiyat: fiyatMetni(u.price),
    secenekler: secenekler(u.variations),
    kalori: Number.isFinite(kalori) && kalori > 0 ? Math.round(kalori) : null,
    alkol: evet(u.contains_alcohol),
    domuz: evet(u.contains_pork),
    foto: foto && /^https:\/\//i.test(foto) ? foto : null,
  };
}

/** Sabit menü (kategoriler ve ürünler); kapalı kategori, satışta olmayan ürün ve boş kategori atlanır. */
export function sabitMenu(veri: unknown): MenuKategorisi[] {
  const kategoriler = (veri as { categories?: unknown } | null)?.categories;
  if (!Array.isArray(kategoriler)) return [];
  return kategoriler
    .map((k, sira): MenuKategorisi | null => {
      if (!k || typeof k !== 'object') return null;
      const kayit = k as Record<string, unknown>;
      if (kayit.is_active !== undefined && kayit.is_active !== null && !evet(kayit.is_active)) return null;
      const ad = metinVeyaNull(kayit.name);
      const urunler = (Array.isArray(kayit.items) ? kayit.items : [])
        .map((u, i) => urun(u, i))
        .filter((u): u is MenuUrunu => u !== null);
      if (!ad || urunler.length === 0) return null;
      return { id: String(kayit.id ?? sira), ad, aciklama: metinVeyaNull(kayit.description), urunler };
    })
    .filter((k): k is MenuKategorisi => k !== null);
}

/** Günlük menüdeki bugünün ürünleri. */
export function gunlukMenu(veri: unknown): MenuUrunu[] {
  const liste = (veri as { today_items?: unknown } | null)?.today_items;
  if (!Array.isArray(liste)) return [];
  return liste.map((u, i) => urun(u, i)).filter((u): u is MenuUrunu => u !== null);
}

// ─── Yorumlar ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Yorumların ortalaması (bir ondalık, Türkçe) ve sayısı; yorum yoksa null. */
export function yorumOzeti(yorumlar: Array<{ puan: number }>): { ortalama: string; sayi: number } | null {
  if (yorumlar.length === 0) return null;
  const ortalama = yorumlar.reduce((toplam, y) => toplam + y.puan, 0) / yorumlar.length;
  return {
    ortalama: ortalama.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    sayi: yorumlar.length,
  };
}

// ─── Kampanyalar ─────────────────────────────────────────────────────────────────────────────────────────────────

export interface Kampanya {
  id: string;
  ad: string;
  gorsel: string | null;
  eskiFiyat: string | null;
  yeniFiyat: string | null;
  /** Uygulamada PuanLand puanıyla alınabiliyorsa gereken puan */
  puan: number | null;
}

/** /businesses/<no>/campaigns yanıtı → sayfada gösterilecek kampanyalar (en çok 6). */
export function kampanyalar(ham: unknown): Kampanya[] {
  if (!Array.isArray(ham)) return [];
  return ham
    .map((k): Kampanya | null => {
      if (!k || typeof k !== 'object') return null;
      const kayit = k as Record<string, unknown>;
      if (kayit.is_active !== undefined && kayit.is_active !== null && !evet(kayit.is_active)) return null;
      const ad = metinVeyaNull(kayit.product_name) || metinVeyaNull(kayit.title);
      if (!ad) return null;
      const gorsel = metinVeyaNull(kayit.image_url);
      const eski = Number(kayit.current_price);
      const yeni = Number(kayit.discounted_price);
      const indirimli = Number.isFinite(eski) && Number.isFinite(yeni) && yeni > 0 && yeni < eski;
      const puan = Number(kayit.puan_required);
      return {
        id: String(kayit.id ?? ad),
        ad,
        gorsel: gorsel && /^https:\/\//i.test(gorsel) ? gorsel : null,
        eskiFiyat: indirimli ? fiyatMetni(eski) : null,
        yeniFiyat: fiyatMetni(indirimli ? yeni : Number.isFinite(yeni) && yeni > 0 ? yeni : eski),
        puan: evet(kayit.puan_enabled) && Number.isFinite(puan) && puan > 0 ? Math.round(puan) : null,
      };
    })
    .filter((k): k is Kampanya => k !== null)
    .slice(0, 6);
}
