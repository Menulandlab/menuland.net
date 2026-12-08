import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

/**
 * API'den JSON yerine HTML sayfası gelmesine karşı koruma (c120, 8.12.2026).
 *
 * 8 Aralık 2026'daki yayında Vercel derlemesi site haritasını hazırlarken düştü: API (ya da sunucunun önündeki koruma
 * katmanı) eşzamanlı isteklerden birine 200 durum koduyla bir HTML sayfası döndürdü ve JSON okunurken
 * "Unexpected token '<'" hatası çıktı. Aynı commit yeniden yayımlanınca derleme geçti; durum geçiciydi.
 *
 * Böyle bir yanıt gelince istek kısa bir beklemeden sonra bir kez daha denenir. Yine HTML gelirse sayfanın başlığını da
 * yazan anlaşılır bir hata fırlatılır. Hata bilerek fırlatılır: HTML sessizce boş liste, "bulunamadı" sayfası ya da
 * örnek yazılar olarak önbelleğe yazılmaz; Next.js son sağlam kopyayı sunmaya devam eder, derlemede de hatanın nedeni
 * günlükte okunur.
 */

/** İkinci denemeden önceki bekleme (ms). Koruma katmanının kısa süreli sınırının geçmesine zaman tanır. */
export const HTML_YENIDEN_DENEME_MS = 2000;

/** API bir isteğe JSON yerine HTML sayfası döndürdü. */
export class ApiHtmlYaniti extends Error {
  readonly yol: string;
  readonly durum: number | null;
  readonly baslik: string;

  constructor(yol: string, durum: number | null, baslik: string) {
    super(
      `API ${yol} isteğine JSON yerine HTML sayfası döndürdü (HTTP ${durum ?? '?'}` +
        `${baslik ? `, sayfa başlığı: "${baslik}"` : ', sayfa başlığı yok'}).`,
    );
    this.name = 'ApiHtmlYaniti';
    this.yol = yol;
    this.durum = durum;
    this.baslik = baslik;
  }
}

/** Gövde bir HTML sayfası mı? JSON yanıtı "<" ile başlamaz. */
export function htmlMi(govde: unknown): govde is string {
  return typeof govde === 'string' && govde.trimStart().startsWith('<');
}

/** HTML sayfasının <title> metni, günlüğe yazmak için kısaltılmış. */
export function htmlBasligi(govde: string): string {
  const eslesme = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(govde);
  return (eslesme?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
}

function bekle(ms: number): Promise<void> {
  return new Promise((coz) => setTimeout(coz, ms));
}

/** fetch yanıtının gövdesini JSON olarak okur; gövde HTML ise ApiHtmlYaniti fırlatır. */
export async function jsonOku(yanit: Response, yol: string): Promise<unknown> {
  const metin = await yanit.text();
  if (htmlMi(metin)) {
    throw new ApiHtmlYaniti(yol, yanit.status, htmlBasligi(metin));
  }
  return JSON.parse(metin);
}

/**
 * İsteği çalıştırır; API HTML döndürürse beklemeden sonra bir kez daha dener. İlk denemeye 0, ikinciye 1 verilir.
 * Başka hatalar olduğu gibi yukarı iletilir.
 */
export async function htmlGelirseYenidenDene<T>(is: (deneme: number) => Promise<T>): Promise<T> {
  try {
    return await is(0);
  } catch (hata) {
    if (!(hata instanceof ApiHtmlYaniti)) throw hata;
    console.warn(`[api] ${hata.message} ${HTML_YENIDEN_DENEME_MS / 1000} sn sonra bir kez daha deneniyor.`);
    await bekle(HTML_YENIDEN_DENEME_MS);
    return is(1);
  }
}

/**
 * İkinci denemenin adresi. Next.js veri önbelleği 200 dönen yanıtı içeriğine bakmadan saklar; ilk denemedeki HTML
 * önbelleğe yazılmış olabilir. Adrese eklenen değişken önbellekteki kopyayı atlar (API tanımadığı değişkeni yok sayar).
 */
export function onbellegiAtlayanAdres(adres: string): string {
  return `${adres}${adres.includes('?') ? '&' : '?'}_yeniden=${Date.now()}`;
}

type KorumaliAyar = InternalAxiosRequestConfig & { _htmlYenidenDenendi?: boolean };

/** Günlük için isteğin yolu ve sorgusu (axios değişkenleri ayrı tuttuğu için adres istemciden kurulur). */
function axiosIstekYolu(istemci: AxiosInstance, ayar: KorumaliAyar): string {
  try {
    const adres = new URL(istemci.getUri(ayar), 'http://yerel');
    return adres.pathname + adres.search;
  } catch {
    return ayar.url ?? '';
  }
}

/**
 * axios istemcisine aynı korumayı ekler. axios, JSON olarak okuyamadığı gövdeyi hata vermeden düz metin olarak
 * döndürür; koruma olmadan HTML sayfası çağıranlara veri gibi ulaşır ve sessizce boş liste olur.
 */
export function axiosHtmlKorumasiEkle<T extends AxiosInstance>(istemci: T): T {
  istemci.interceptors.response.use(async (yanit) => {
    if (!htmlMi(yanit.data)) return yanit;
    const ayar = yanit.config as KorumaliAyar;
    const hata = new ApiHtmlYaniti(axiosIstekYolu(istemci, ayar), yanit.status, htmlBasligi(yanit.data));
    if (ayar._htmlYenidenDenendi) throw hata;
    ayar._htmlYenidenDenendi = true;
    console.warn(`[api] ${hata.message} ${HTML_YENIDEN_DENEME_MS / 1000} sn sonra bir kez daha deneniyor.`);
    await bekle(HTML_YENIDEN_DENEME_MS);
    return istemci.request(ayar);
  });
  return istemci;
}
