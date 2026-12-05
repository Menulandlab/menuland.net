/**
 * Blog sayfasının bölümleri ve tarih yardımcıları (5.12.2026, karuselli blog tasarımı).
 *
 * Yönetim panelinde ve blog görevinde kategori serbest metin olarak yazıldığı için zamanla aynı konuya farklı adlar
 * verilmiş (ör. "Gastronomi" ve "Gastronomi Kültürü"). /blog sayfası yazıları bu dört bölümde toplar. Tanınmayan bir
 * kategori "Gastronomi ve kültür" bölümüne düşer; yeni bir kategori açılırsa aşağıdaki listeye eklenmesi yeterlidir.
 */
export type BolumKimligi = 'gundem' | 'sehir-rehberi' | 'gastronomi' | 'isletmeler-icin';

export type BlogBolumu = {
  /** Sayfadaki çapa (/blog#gundem) ve bölümün kimliği. */
  id: BolumKimligi;
  /** Bölüm başlığı (h2). */
  baslik: string;
  /** Başlığın üstündeki küçük, çizgiyle başlayan etiket. */
  etiket: string;
  /** Bu bölüme giren kategoriler (yönetim panelinde yazıldığı biçimiyle). */
  kategoriler: string[];
};

export const BLOG_BOLUMLERI: BlogBolumu[] = [
  { id: 'gundem', baslik: 'Gündem', etiket: 'Gastronomi gündemi', kategoriler: ['Gündem'] },
  { id: 'sehir-rehberi', baslik: 'Şehir rehberi', etiket: 'Gezi ve rotalar', kategoriler: ['Şehir Rehberi'] },
  {
    id: 'gastronomi',
    baslik: 'Gastronomi ve kültür',
    etiket: 'Mutfak ve kültür',
    kategoriler: ['Gastronomi', 'Gastronomi Kültürü', 'Trendler & Gastronomi', 'Kahve & Kafe Kültürü'],
  },
  {
    id: 'isletmeler-icin',
    baslik: 'İşletmeler için',
    etiket: 'İşletme rehberi',
    kategoriler: ['İşletme Rehberi', 'Pazarlama Stratejileri', 'Restoran Teknolojisi', 'Teknoloji', 'Güvenlik & Teknoloji'],
  },
];

const VARSAYILAN_BOLUM: BolumKimligi = 'gastronomi';

function sade(metin: string) {
  return (metin || '').trim().toLocaleLowerCase('tr-TR');
}

const KATEGORI_BOLUM = new Map<string, BolumKimligi>(
  BLOG_BOLUMLERI.flatMap((b) => b.kategoriler.map((k) => [sade(k), b.id] as const)),
);

/** Kategorinin hangi bölümde gösterileceği; tanınmayan kategori "Gastronomi ve kültür" bölümüne düşer. */
export function bolumBul(kategori: string): BolumKimligi {
  return KATEGORI_BOLUM.get(sade(kategori)) ?? VARSAYILAN_BOLUM;
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const AYLAR_KISA = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

type TarihParcasi = { yil: number; ay: number; gun: number };

/**
 * Yayın tarihinin gün, ay ve yılı. API tarihi saat dilimi olmadan ("2026-12-05 15:49:45"), sabit yazılar ISO
 * biçiminde verir. Tarih Date'e çevrilmeden metinden okunur: sunucunun saat dilimi (Vercel'de UTC) gece yarısına
 * yakın yazılarda günü kaydırmasın ve sayfa her yenilemede aynı çıktıyı versin.
 */
export function tarihParcalari(tarih?: string): TarihParcasi | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((tarih || '').trim());
  if (!m) return null;
  const parca = { yil: Number(m[1]), ay: Number(m[2]), gun: Number(m[3]) };
  return parca.ay >= 1 && parca.ay <= 12 ? parca : null;
}

/** "5 Ara 2026" */
export function kisaTarih(tarih?: string): string {
  const p = tarihParcalari(tarih);
  return p ? `${p.gun} ${AYLAR_KISA[p.ay - 1]} ${p.yil}` : '';
}

/** "5 Aralık 2026" */
export function uzunTarih(tarih?: string): string {
  const p = tarihParcalari(tarih);
  return p ? `${p.gun} ${AYLAR[p.ay - 1]} ${p.yil}` : '';
}

/** "5 Ara" (arşiv listesinde ay başlığının altında yıl tekrar edilmez). */
export function gunAy(tarih?: string): string {
  const p = tarihParcalari(tarih);
  return p ? `${p.gun} ${AYLAR_KISA[p.ay - 1]}` : '';
}

/** <time dateTime> için "2026-12-05". */
export function isoGun(tarih?: string): string | undefined {
  const p = tarihParcalari(tarih);
  return p ? `${p.yil}-${String(p.ay).padStart(2, '0')}-${String(p.gun).padStart(2, '0')}` : undefined;
}

/**
 * Arama motorları ve site haritası için yayın zamanı: "2026-12-05 20:44:03" → "2026-12-05T20:44:03+03:00".
 *
 * API zamanı Türkiye saatiyle ve saat dilimi yazmadan verir (6.12.2026'da 20.43 çalışmasında yayınlanan yazı
 * "20:44:03" taşıyor). Önceden bu metin olduğu gibi JSON-LD'ye yazılıyordu (ISO 8601 değil) ve site haritasında
 * Vercel'in UTC saatine göre okunup üç saat ileri kayıyordu. Saat dilimi yazan değer olduğu gibi kalır; yalnızca
 * tarih varsa yalnızca tarih döner.
 */
export function isoZaman(tarih?: string): string | undefined {
  const metin = (tarih || '').trim();
  if (!metin) return undefined;
  if (/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/.test(metin)) return metin;
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(metin);
  if (m) return `${m[1]}T${m[2]}:${m[3]}:${m[4] || '00'}+03:00`;
  return isoGun(metin);
}

/** Yazıları yayın ayına göre gruplar ("Aralık 2026"); sıra korunur, tarihi okunamayan yazılar en sona gider. */
export function aylaraGore<T extends { date: string }>(yazilar: T[]): Array<{ anahtar: string; baslik: string; yazilar: T[] }> {
  const gruplar = new Map<string, { anahtar: string; baslik: string; yazilar: T[] }>();
  for (const yazi of yazilar) {
    const p = tarihParcalari(yazi.date);
    const anahtar = p ? `${p.yil}-${String(p.ay).padStart(2, '0')}` : 'diger';
    const baslik = p ? `${AYLAR[p.ay - 1]} ${p.yil}` : 'Diğer yazılar';
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, { anahtar, baslik, yazilar: [] });
    gruplar.get(anahtar)!.yazilar.push(yazi);
  }
  const liste = [...gruplar.values()];
  return [...liste.filter((g) => g.anahtar !== 'diger'), ...liste.filter((g) => g.anahtar === 'diger')];
}
