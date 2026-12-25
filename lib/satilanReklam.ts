/**
 * Menuland'in kendi sattığı site reklamları (k118, 25.12.2026).
 *
 * Reklamlar api.isletme'den tarayıcıda okunur: reklam başlayınca ya da bitince sayfaların yeniden üretilmesi gerekmez.
 * Çerez, cihaz kimliği ya da IP adresi kullanılmaz; bu yüzden çerez onayı gerekmez. Sayaca yalnızca reklam yeri, il
 * numarası ve reklam numarası gider. NEXT_PUBLIC_REKLAM_API_URL ile başka bir adres verilebilir (yerel deneme).
 */
import type { ReklamYeri } from './reklam';

const API = process.env.NEXT_PUBLIC_REKLAM_API_URL || 'https://prod.api.isletme.menuland.net';
const REKLAM_API_URL = `${API}/reklam`;
/** Fiyat kataloğu ve talep formu ayrı klasörde: reklam engelleyiciler "/reklam/" geçen adresleri kesiyor. */
export const TANITIM_API_URL = `${API}/tanitim`;

export interface SatilanReklam {
  id: number;
  reklam_veren: string;
  baslik: string;
  metin: string;
  gorsel: string;
  hedef: string;
  dugme: string;
  imza: string;
}

const SAKLAMA_MS = 60_000;
const istekler = new Map<number, { an: number; soz: Promise<SatilanReklam[]> }>();

function reklamlariGetir(il: number): Promise<SatilanReklam[]> {
  const eski = istekler.get(il);
  if (eski && Date.now() - eski.an < SAKLAMA_MS) return eski.soz;
  const soz = fetch(`${REKLAM_API_URL}/goster.php${il ? `?il=${il}` : ''}`)
    .then((y) => (y.ok ? y.json() : null))
    .then((v) => (Array.isArray(v?.reklamlar) ? (v.reklamlar as SatilanReklam[]) : []))
    .catch(() => []);
  istekler.set(il, { an: Date.now(), soz });
  return soz;
}

function karistir<T>(liste: T[]): T[] {
  const k = [...liste];
  for (let i = k.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [k[i], k[j]] = [k[j], k[i]];
  }
  return k;
}

/** Bir sayfa açılışında aynı reklam bir kez çıkar: her kutu sıradakini alır, reklam biterse kutu kendi içeriğine döner. */
let sayfa: { yol: string; sira: Promise<SatilanReklam[]>; alinan: Map<string, number> } = { yol: '', sira: Promise.resolve([]), alinan: new Map() };

export async function kutuyaReklam(yol: string, yer: ReklamYeri, il: number): Promise<SatilanReklam | null> {
  if (sayfa.yol !== yol) sayfa = { yol, sira: reklamlariGetir(il).then(karistir), alinan: new Map() };
  const bu = sayfa;
  if (!bu.alinan.has(yer)) bu.alinan.set(yer, bu.alinan.size);
  const liste = await bu.sira;
  return liste[bu.alinan.get(yer) ?? 0] ?? null;
}

export function reklamSay(olay: 'g' | 't', yer: ReklamYeri, il: number, reklam: SatilanReklam | null) {
  try {
    const govde = new URLSearchParams({ o: olay, yer, il: String(il) });
    if (reklam) {
      govde.set('r', String(reklam.id));
      govde.set('i', reklam.imza);
    }
    if (typeof navigator.sendBeacon === 'function') navigator.sendBeacon(`${REKLAM_API_URL}/sayac.php`, govde);
    else fetch(`${REKLAM_API_URL}/sayac.php`, { method: 'POST', body: govde, keepalive: true, mode: 'no-cors' }).catch(() => {});
  } catch {
    // Sayım olmasa da sayfa etkilenmez
  }
}
