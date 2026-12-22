/**
 * Rezervasyon sihirbazı (k105, c133, 21.12.2026): API yanıt türleri ve takvim yardımcıları.
 * Bütün kurallar API'de (service.menuland.net, App\Support\Rezervasyon); site yalnızca gösterir.
 * Tarihler "YYYY-MM-DD" metni olarak tutulur ve hesaplar UTC üzerinden yapılır; böylece ziyaretçinin saat dilimi
 * (ör. yurt dışından bakan biri) takvimi kaydırmaz. "Bugün" API'den, İstanbul saatine göre gelir.
 */

export interface FormBilgisi {
  isletme: { id: number; ad: string };
  bugun: string;
  son_tarih: string;
  kapali_hafta_gunleri: number[]; // 1 = Pazartesi … 7 = Pazar
  kapali_tarihler: { baslangic: string; bitis: string; aciklama: string }[];
  tatiller: { tarih: string; ad: string; yarim_gun: boolean }[];
  en_fazla_kisi: number;
  alanlar: { kod: string; ad: string }[];
  buyuk_grup: { telefon: string; eposta: string };
  /** İşletme talepleri WhatsApp'tan yanıtlıyor: son adımda hazır mesaj açılır, e-posta istenmez (k114). */
  whatsapp?: boolean;
  bilgi_kutulari: { baslik: string; metin: string }[];
  kurallar: string[];
  sorular: { alerji: boolean; ozel_gun: boolean; fatura: boolean; eposta: boolean };
  ozel_gun_secenekleri: { kod: string; ad: string }[];
}

export interface SaatDurumu {
  saat: string;
  musait: boolean;
  en_fazla: number;
  alanlar: { kod: string; musait: boolean; en_fazla: number }[];
}

export interface SaatlerYaniti {
  tarih: string;
  acik: boolean;
  neden: null | 'gecmis' | 'ileri' | 'kapali_tarih' | 'kapali_gun' | 'saat_kalmadi';
  donemler: { ad: string; saatler: SaatDurumu[] }[];
}

export const KAPALI_NEDENLERI: Record<string, string> = {
  gecmis: 'Bu gün geçti.',
  ileri: 'Bu gün için henüz rezervasyon alınmıyor.',
  kapali_tarih: 'İşletme bu gün rezervasyon almıyor.',
  kapali_gun: 'İşletme bu gün kapalı.',
  saat_kalmadi: 'Bu gün için seçilebilecek saat kalmadı.',
};

export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const AYLAR_KISA = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const GUNLER_KISA = ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cmt', 'Paz'];

/** "2026-12-30" → UTC gece yarısı. */
export function tarihDegeri(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function ymd(t: Date): string {
  return t.toISOString().slice(0, 10);
}

export function gunEkle(gun: string, n: number): string {
  const t = tarihDegeri(gun);
  t.setUTCDate(t.getUTCDate() + n);
  return ymd(t);
}

/** 1 = Pazartesi … 7 = Pazar */
export function haftaGunu(gun: string): number {
  const g = tarihDegeri(gun).getUTCDay();
  return g === 0 ? 7 : g;
}

/** "30 Ara Çrş" */
export function kisaTarih(gun: string): string {
  const t = tarihDegeri(gun);
  return `${t.getUTCDate()} ${AYLAR_KISA[t.getUTCMonth()]} ${GUNLER_KISA[haftaGunu(gun) - 1]}`;
}

/** "30 Aralık 2026 Çarşamba" */
export function uzunTarih(gun: string): string {
  const t = tarihDegeri(gun);
  return `${t.getUTCDate()} ${AYLAR[t.getUTCMonth()]} ${t.getUTCFullYear()} ${GUNLER[haftaGunu(gun) - 1]}`;
}

/** Ayın takvim satırları (Pazartesi başlar); ay dışındaki hücreler null. */
export function ayTablosu(yil: number, ay: number): (string | null)[][] {
  const ilk = new Date(Date.UTC(yil, ay, 1));
  const gunSayisi = new Date(Date.UTC(yil, ay + 1, 0)).getUTCDate();
  const bosluk = (ilk.getUTCDay() + 6) % 7;
  const hucreler: (string | null)[] = Array(bosluk).fill(null);
  for (let g = 1; g <= gunSayisi; g++) hucreler.push(ymd(new Date(Date.UTC(yil, ay, g))));
  while (hucreler.length % 7 !== 0) hucreler.push(null);
  const satirlar: (string | null)[][] = [];
  for (let i = 0; i < hucreler.length; i += 7) satirlar.push(hucreler.slice(i, i + 7));
  return satirlar;
}

/** Takvimde günün durumu: seçilemezse nedeni; seçilebilirse null. Kesin karar saatler ucundan gelir. */
export function gunKapaliMi(form: FormBilgisi, gun: string): string | null {
  if (gun < form.bugun) return 'gecmis';
  if (gun > form.son_tarih) return 'ileri';
  if (form.kapali_tarihler.some((k) => gun >= k.baslangic && gun <= k.bitis)) return 'kapali_tarih';
  if (form.kapali_hafta_gunleri.includes(haftaGunu(gun))) return 'kapali_gun';
  return null;
}

export const ULKE_KODLARI: { kod: string; ad: string }[] = [
  { kod: '+90', ad: 'Türkiye' },
  { kod: '+49', ad: 'Almanya' },
  { kod: '+44', ad: 'Birleşik Krallık' },
  { kod: '+31', ad: 'Hollanda' },
  { kod: '+33', ad: 'Fransa' },
  { kod: '+32', ad: 'Belçika' },
  { kod: '+43', ad: 'Avusturya' },
  { kod: '+41', ad: 'İsviçre' },
  { kod: '+46', ad: 'İsveç' },
  { kod: '+45', ad: 'Danimarka' },
  { kod: '+47', ad: 'Norveç' },
  { kod: '+39', ad: 'İtalya' },
  { kod: '+34', ad: 'İspanya' },
  { kod: '+1', ad: 'ABD / Kanada' },
  { kod: '+7', ad: 'Rusya / Kazakistan' },
  { kod: '+380', ad: 'Ukrayna' },
  { kod: '+994', ad: 'Azerbaycan' },
  { kod: '+995', ad: 'Gürcistan' },
  { kod: '+993', ad: 'Türkmenistan' },
  { kod: '+996', ad: 'Kırgızistan' },
  { kod: '+998', ad: 'Özbekistan' },
  { kod: '+359', ad: 'Bulgaristan' },
  { kod: '+30', ad: 'Yunanistan' },
  { kod: '+40', ad: 'Romanya' },
  { kod: '+98', ad: 'İran' },
  { kod: '+964', ad: 'Irak' },
  { kod: '+963', ad: 'Suriye' },
  { kod: '+962', ad: 'Ürdün' },
  { kod: '+961', ad: 'Lübnan' },
  { kod: '+966', ad: 'Suudi Arabistan' },
  { kod: '+971', ad: 'Birleşik Arap Emirlikleri' },
  { kod: '+974', ad: 'Katar' },
  { kod: '+965', ad: 'Kuveyt' },
  { kod: '+20', ad: 'Mısır' },
  { kod: '+86', ad: 'Çin' },
  { kod: '+81', ad: 'Japonya' },
  { kod: '+82', ad: 'Güney Kore' },
];
