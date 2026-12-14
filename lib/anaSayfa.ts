import type { BusinessResponse, CategoryResponse } from '@/src/api/businessService';
import { getBusinessUrl } from './utils';
import type { Sehir } from './sehirSayfalari';

/**
 * Ana sayfanın veri yardımcıları (5.12.2026 yenilemesi).
 *
 * Ana sayfa eskiden olduğu gibi tek işletme isteği yapar (alanlar=liste, hafif yanıt). API öne çıkan işletmeleri
 * başa, diğerlerini en yeniden eskiye sıralar. Aynı listeden iki bölüm çıkar: başlıktaki karusele görseli olan ilk
 * işletmeler (önce öne çıkanlar), "Yeni eklenen mekanlar" sırasına öne çıkan olmayan kalanlar; böylece sıranın
 * başlığı doğru kalır.
 */

/** Hafif liste yanıtındaki, BusinessResponse'ta tanımlı olmayan alanlar. */
export type AnaSayfaHamIsletmesi = BusinessResponse & {
  adres?: string | null;
  city_id?: number | string | null;
  is_featured?: number | string | boolean | null;
  menulu?: number | string | boolean | null;
  accepts_reservations?: number | string | boolean | null;
  has_takeaway?: number | string | boolean | null;
};

/** Karuselin ve kartların ihtiyaç duyduğu alanlar; tarayıcıya yalnızca bunlar gider. */
export type AnaSayfaIsletmesi = {
  id: number;
  ad: string;
  yol: string;
  gorsel: string | null;
  kategori: string | null;
  konum: string | null;
  /** "Menü", "Rezervasyon", "Gel-Al": işletmenin Menuland'de açık olan hizmetleri. */
  hizmetler: string[];
  menulu: boolean;
  oneCikan: boolean;
};

/** Başlıktaki karuselde en çok bu kadar işletme döner. */
export const KARUSEL_ADEDI = 5;
/** "Yeni eklenen mekanlar" sırasında en çok bu kadar işletme durur. */
export const SIRA_ADEDI = 10;
/** Şehir dizininde gösterilen il sayısı; hepsi /sehirler sayfasında. */
export const DIZINDEKI_SEHIR_ADEDI = 12;

/**
 * Arama kutusunun altındaki kısa kategori bağlantıları ve kategori dizini. Adlar API'deki kategori adlarıyla
 * eşleştirilir; yönetim panelinden adı değişen ya da silinen kategori sessizce atlanır.
 */
export const HIZLI_KATEGORI_ADLARI = ['Kahvaltı', 'Burger', 'Pizza', 'Döner & Kebap', 'Kahve', 'Tatlı'];

/**
 * Ana sayfadaki "Sık aranan listeler" (14.12.2026): Google'da en çok aranan il × kategori listelerine bağlantı (Search
 * Console 15.11–12.12: "istanbul kahvaltı mekanları", "bursa kahvaltı mekanları", "antalya kahvaltı mekanları"…).
 * Hepsi 14.12'de canlıda 200 döndü. Yalnızca il açıksa gösterilir; kategori sayfası ilin verisinden üretildiği için ana
 * sayfa ayrıca il verisi okumaz (her istekte büyük önbellek okuması olmasın).
 */
export const SIK_ARANAN_LISTELER: Array<{ ad: string; yol: string }> = [
  { ad: 'İstanbul kahvaltı mekanları', yol: '/istanbul/kahvalti' },
  { ad: 'Bursa kahvaltı mekanları', yol: '/bursa/kahvalti' },
  { ad: 'Antalya kahvaltı mekanları', yol: '/antalya/kahvalti' },
  { ad: 'Ankara kahvaltı mekanları', yol: '/ankara/kahvalti' },
  { ad: 'İzmir kahvaltı mekanları', yol: '/izmir/kahvalti' },
  { ad: 'Samsun kahvaltı mekanları', yol: '/samsun/kahvalti' },
  { ad: 'Ordu kahvaltı mekanları', yol: '/ordu/kahvalti' },
  { ad: 'Trabzon kahvaltı mekanları', yol: '/trabzon/kahvalti' },
  { ad: 'Konya kahvaltı mekanları', yol: '/konya/kahvalti' },
  { ad: 'İstanbul serpme kahvaltı', yol: '/istanbul/serpme-kahvalti' },
  { ad: 'İstanbul tatlı mekanları', yol: '/istanbul/tatli' },
  { ad: 'Ankara akşam yemeği mekanları', yol: '/ankara/aksam-yemegi' },
  { ad: 'İstanbul 24 saat açık mekanlar', yol: '/istanbul/24-saat-acik' },
  { ad: 'Ankara kafeler', yol: '/ankara/kafe' },
];
export const DIZIN_KATEGORI_ADLARI = [
  'Kahvaltı',
  'Burger',
  'Pizza',
  'Döner & Kebap',
  'Lahmacun & Pide',
  'Ev Yemekleri',
  'Balık Ürünler',
  'Kahve',
  'Tatlı',
  'Fast Food',
  'Dünya Mutfağı',
  'Teras / Manzaralı',
];

/**
 * Kartta kategori olarak gösterilmeyecek kadar genel adlar. İşletmenin başka bir kategorisi varsa o yazılır
 * ("Akşam Yemeği" yerine "Balık Ürünler"); yalnızca bunlardan biri varsa yine de o gösterilir.
 */
const GENEL_KATEGORILER = new Set(
  [
    'Akşam Yemeği',
    'Öğle Yemeği',
    'Aileye Uygun',
    'Arkadaşlarla Buluşmalık',
    'Rezervasyon Gerekli',
    'Paket Servis',
    'Gel-Al',
    '24 Saat Açık',
    'Sadece Hafta Sonu Açık',
    'Franchising İşletmeler',
    'Self Servis',
    'Evcil Hayvan Dostu',
    'Çocuk Oyun Alanlı',
  ].map((ad) => ad.toLocaleLowerCase('tr')),
);

function evet(deger: unknown): boolean {
  return deger === 1 || deger === '1' || deger === true;
}

function kucuk(metin: string): string {
  return metin.trim().toLocaleLowerCase('tr');
}

function kategoriAdi(ham: AnaSayfaHamIsletmesi): string | null {
  const adlar = (ham.categories || ham.business_listing_categories || [])
    .map((k) => (k?.name || '').trim())
    .filter(Boolean);
  const ozel = adlar.find((ad) => !GENEL_KATEGORILER.has(kucuk(ad)));
  return ozel || adlar[0] || ham.category_text?.trim() || null;
}

/**
 * "Muratpaşa, Antalya" ya da yalnızca "Antalya". İl adı il listesinden gelir; ilçe, adresin il adından önceki
 * parçasından okunur ve yalnızca adres il adıyla bitiyorsa kullanılır (adres yazımı işletmeden işletmeye değişiyor).
 */
function konumMetni(ham: AnaSayfaHamIsletmesi, ilAdlari: Map<number, string>): string | null {
  const il = ilAdlari.get(Number(ham.city_id)) || null;
  if (!il) return null;
  const parcalar = String(ham.adres || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parcalar.length >= 2 && kucuk(parcalar[parcalar.length - 1]) === kucuk(il)) {
    const ilce = parcalar[parcalar.length - 2];
    if (ilce && !/\d/.test(ilce) && ilce.length <= 30 && kucuk(ilce) !== 'merkez') {
      return `${ilce}, ${il}`;
    }
  }
  return il;
}

function donustur(ham: AnaSayfaHamIsletmesi, ilAdlari: Map<number, string>): AnaSayfaIsletmesi {
  const menulu = evet(ham.menulu);
  const hizmetler: string[] = [];
  if (menulu) hizmetler.push('Menü');
  if (evet(ham.accepts_reservations)) hizmetler.push('Rezervasyon');
  if (evet(ham.has_takeaway)) hizmetler.push('Gel-Al');
  return {
    id: ham.id,
    ad: ham.name,
    yol: getBusinessUrl(ham),
    gorsel: ham.image_url_medium || ham.image_url_1 || null,
    kategori: kategoriAdi(ham),
    konum: konumMetni(ham, ilAdlari),
    hizmetler,
    menulu,
    oneCikan: evet(ham.is_featured),
  };
}

/**
 * İşletme listesini ikiye ayırır: karusel (görseli olan ilk KARUSEL_ADEDI işletme) ve sıra (karuselde olmayan ve öne
 * çıkan olmayan işletmeler; görseli olanlar önce, API sırası korunarak).
 */
export function anaSayfaIsletmeleri(
  hamlar: AnaSayfaHamIsletmesi[],
  iller: Sehir[],
): { karusel: AnaSayfaIsletmesi[]; sira: AnaSayfaIsletmesi[] } {
  const ilAdlari = new Map(iller.map((il) => [il.id, il.ad]));
  const isletmeler = hamlar.filter((ham) => ham && ham.id && ham.name).map((ham) => donustur(ham, ilAdlari));
  const karusel = isletmeler.filter((i) => i.gorsel).slice(0, KARUSEL_ADEDI);
  const karuseldekiler = new Set(karusel.map((i) => i.id));
  const kalanlar = isletmeler.filter((i) => !karuseldekiler.has(i.id) && !i.oneCikan);
  const sira = [...kalanlar.filter((i) => i.gorsel), ...kalanlar.filter((i) => !i.gorsel)].slice(0, SIRA_ADEDI);
  return { karusel, sira };
}

/** Verilen adlardaki kategorileri bu sırayla döndürür; listede olmayan ad atlanır. */
export function kategorileriSec(kategoriler: CategoryResponse[], adlar: string[]): CategoryResponse[] {
  const adaGore = new Map(kategoriler.filter((k) => k?.id && k?.name).map((k) => [kucuk(k.name), k]));
  return adlar.map((ad) => adaGore.get(kucuk(ad))).filter((k): k is CategoryResponse => Boolean(k));
}

/** Şehir dizini: en çok işletmesi olan açık iller. Sayılar sayfada yazılmaz; yalnızca sıralamada kullanılır. */
export function dizindekiSehirler(iller: Sehir[]): Sehir[] {
  return iller
    .filter((il) => il.acik)
    .sort((a, b) => b.isletmeSayisi - a.isletmeSayisi || a.ad.localeCompare(b.ad, 'tr'))
    .slice(0, DIZINDEKI_SEHIR_ADEDI);
}

/** Görseli olmayan işletmenin kartında görselin yerine yazılan baş harfler ("Naya Restaurant" → "NR"). */
export function basHarfler(ad: string): string {
  return ad
    .split(/\s+/)
    .filter((kelime) => /[\p{L}\p{N}]/u.test(kelime))
    .slice(0, 2)
    .map((kelime) => (kelime.match(/[\p{L}\p{N}]/u)?.[0] || '').toLocaleUpperCase('tr'))
    .join('');
}
