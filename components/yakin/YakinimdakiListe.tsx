'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, LocateFixed, MapPin, RotateCw, ShoppingBag, Utensils } from 'lucide-react';
import { getBusinessUrl } from '@/lib/utils';
import { kusUcusuKm, mesafeMetni, yakinIstekAdresi } from '@/lib/yakinimdaki';
import { SADE_CIP_NORMAL, SADE_CIP_SECILI, SADE_CIP_SINIFI } from '@/components/SadeCipler';

/**
 * Konum izniyle en yakın işletmeler (14.12.2026). Ayrıntılar lib/yakinimdaki.ts'te.
 *
 * Konum yalnızca ziyaretçi düğmeye basınca istenir. Tek istisna: /yakinimdaki sayfasında (otomatikBasla) tarayıcı izni
 * daha önce verilmişse liste kendiliğinden yüklenir; izin penceresi çıkmaz. Konum bileşenin belleğinde durur, hiçbir yere
 * yazılmaz.
 *
 * İki görünüm:
 * - sayfa: /yakinimdaki sayfasının asıl içeriği, kategori düğmeleriyle.
 * - serit: şehir ve kategori sayfalarındaki tek düğme; basınca liste aynı yerde açılır.
 */

type Durum = 'bekliyor' | 'konum' | 'yukleniyor' | 'hazir' | 'izin-yok' | 'konum-yok' | 'desteklenmiyor' | 'hata';

interface YakinIsletme {
  id: number;
  ad: string;
  slug: string | null;
  km: number;
  sehirId: number | null;
  kategoriler: string[];
  gorsel: string | null;
  menulu: boolean;
  rezervasyon: boolean;
  gelAl: boolean;
}

type Ham = Record<string, unknown>;

function evet(deger: unknown): boolean {
  return deger === 1 || deger === '1' || deger === true;
}

function sayi(deger: unknown): number | null {
  if (deger === null || deger === undefined || deger === '') return null;
  const n = Number(deger);
  return Number.isFinite(n) ? n : null;
}

/** API satırlarını tam konuma göre yeniden sıralanmış listeye çevirir; konumu olmayan işletme listeye girmez. */
function listeyiKur(veri: unknown, enlem: number, boylam: number): YakinIsletme[] {
  const satirlar = Array.isArray(veri) ? veri : Array.isArray((veri as Ham | null)?.data) ? ((veri as Ham).data as unknown[]) : [];
  const liste: YakinIsletme[] = [];
  for (const s of satirlar) {
    if (!s || typeof s !== 'object') continue;
    const b = s as Ham;
    const id = Number(b.id);
    if (!id || !b.name) continue;
    const e = sayi(b.latitude);
    const bo = sayi(b.longitude);
    const km = e !== null && bo !== null && e !== 0 && bo !== 0 ? kusUcusuKm(enlem, boylam, e, bo) : sayi(b.mesafe_km);
    if (km === null) continue;
    const kategoriler = Array.isArray(b.categories)
      ? (b.categories as Ham[]).map((k) => String(k?.name || '')).filter(Boolean).slice(0, 2)
      : [];
    liste.push({
      id,
      ad: String(b.name),
      slug: b.slug ? String(b.slug) : null,
      km,
      sehirId: sayi(b.city_id),
      kategoriler,
      gorsel: String(b.image_url_thumb || b.image_url_medium || b.image_url_1 || '') || null,
      menulu: evet(b.menulu),
      rezervasyon: evet(b.accepts_reservations),
      gelAl: evet(b.has_takeaway),
    });
  }
  return liste.sort((a, b) => a.km - b.km);
}

const ILK_GOSTERIM = { sayfa: 20, serit: 6 } as const;
const EK_GOSTERIM = 20;
/** Kategori düğmelerinden ilk bu kadarı görünür (Tümü dahil); kalanı "+N kategori" ile açılır. */
const ILK_KATEGORI = 9;
/** İlk sonuç bundan uzaksa ziyaretçiye Menuland'in Türkiye'deki mekânları listelediği söylenir. */
const UZAK_KM = 100;

export default function YakinimdakiListe({
  gorunum = 'sayfa',
  kategoriler = [],
  sabitKategori = null,
  sehirAdlari = {},
  otomatikBasla = false,
}: {
  gorunum?: 'sayfa' | 'serit';
  /** Seçilebilen kategoriler (yalnızca sayfa görünümünde) */
  kategoriler?: Array<{ id: number; ad: string }>;
  /** Değişmeyen kategori (kategori sayfasında) */
  sabitKategori?: { id: number; ad: string } | null;
  /** Kartta il adını yazmak için, il numarasına göre */
  sehirAdlari?: Record<number, string>;
  otomatikBasla?: boolean;
}) {
  const [durum, setDurum] = useState<Durum>('bekliyor');
  const [liste, setListe] = useState<YakinIsletme[]>([]);
  const [gosterilen, setGosterilen] = useState<number>(ILK_GOSTERIM[gorunum]);
  const [secili, setSecili] = useState<number | null>(sabitKategori?.id ?? null);
  const [tumKategoriler, setTumKategoriler] = useState(false);
  const konum = useRef<{ enlem: number; boylam: number } | null>(null);
  const istek = useRef<AbortController | null>(null);
  const kategoriAdi = sabitKategori?.ad ?? kategoriler.find((k) => k.id === secili)?.ad ?? null;

  const yukle = useCallback(async (kategoriId: number | null) => {
    const k = konum.current;
    if (!k) return;
    istek.current?.abort();
    const denetci = new AbortController();
    istek.current = denetci;
    setDurum('yukleniyor');
    try {
      const yanit = await fetch(yakinIstekAdresi(k.enlem, k.boylam, kategoriId), { signal: denetci.signal });
      if (!yanit.ok) throw new Error(String(yanit.status));
      // API bazen JSON yerine HTML döndürüyor (c120); ayrıştırma hatası da "yüklenemedi" sayılır.
      const veri: unknown = await yanit.json();
      if (denetci.signal.aborted) return;
      setListe(listeyiKur(veri, k.enlem, k.boylam));
      setGosterilen(ILK_GOSTERIM[gorunum]);
      setDurum('hazir');
    } catch (hata) {
      if ((hata as { name?: string })?.name === 'AbortError') return;
      setDurum('hata');
    }
  }, [gorunum]);

  const konumIste = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setDurum('desteklenmiyor');
      return;
    }
    setDurum('konum');
    navigator.geolocation.getCurrentPosition(
      (konumBilgisi) => {
        konum.current = { enlem: konumBilgisi.coords.latitude, boylam: konumBilgisi.coords.longitude };
        void yukle(secili);
      },
      (hata) => {
        setDurum(hata.code === hata.PERMISSION_DENIED ? 'izin-yok' : 'konum-yok');
      },
      // Yüksek doğruluk istenmez (telefonda daha hızlı, pil dostu); 5 dakikalık konum yeniden kullanılabilir.
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
    );
  }, [secili, yukle]);

  // İzin daha önce verilmişse /yakinimdaki sayfası listeyi kendiliğinden getirir (izin penceresi çıkmaz).
  useEffect(() => {
    if (!otomatikBasla || typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    let iptal = false;
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((izin) => {
        if (!iptal && izin.state === 'granted') konumIste();
      })
      .catch(() => {});
    return () => {
      iptal = true;
    };
    // Yalnızca ilk açılışta bakılır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => istek.current?.abort(), []);

  function kategoriSec(id: number | null) {
    setSecili(id);
    if (konum.current) void yukle(id);
  }

  const calisiyor = durum === 'konum' || durum === 'yukleniyor';
  const ilk = liste[0];
  const gorunenler = liste.slice(0, gosterilen);
  const ifade = kategoriAdi ? `${kategoriAdi.toLocaleLowerCase('tr')} mekânları` : 'mekânları';

  const durumMetni =
    durum === 'konum'
      ? 'Konumunuz alınıyor…'
      : durum === 'yukleniyor'
        ? 'Size en yakın mekânlar bulunuyor…'
        : durum === 'izin-yok'
          ? 'Konum izni verilmedi. İzin vermek için tarayıcınızın adres çubuğundaki konum ya da kilit simgesine dokunup sayfayı yenileyin. İsterseniz şehir sayfalarından da arayabilirsiniz.'
          : durum === 'konum-yok'
            ? 'Konumunuz alınamadı. Konum servislerinin açık olduğundan emin olup yeniden deneyin.'
            : durum === 'desteklenmiyor'
              ? 'Tarayıcınız konum özelliğini desteklemiyor. Şehir sayfalarından arayabilirsiniz.'
              : durum === 'hata'
                ? 'Mekânlar yüklenemedi. Birazdan yeniden deneyin.'
                : '';

  const anaDugme =
    'inline-flex items-center justify-center gap-2 rounded-full bg-[#D63F00] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#AD3300] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';
  const ikinciDugme =
    'inline-flex items-center justify-center gap-2 rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-bold text-[#1C1917] transition-colors hover:border-[#D63F00] hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';

  const baslatmaDugmesi = (
    <button type="button" onClick={konumIste} disabled={calisiyor} className={anaDugme}>
      <LocateFixed className={`h-4 w-4 ${calisiyor ? 'animate-pulse' : ''}`} aria-hidden="true" />
      {gorunum === 'sayfa'
        ? 'Konumumu kullan'
        : sabitKategori
          ? `Yakınımdaki ${sabitKategori.ad.toLocaleLowerCase('tr')} mekânları`
          : 'Yakınımdaki mekânları göster'}
    </button>
  );

  const gizlilikNotu = (
    <p className="text-xs leading-relaxed text-zinc-500">
      Konumunuz tarayıcınızda kalır; en yakın mekânları bulmak için sunucuya yalnızca yaklaşık bölgeniz (yaklaşık 1 km) gider
      ve kaydedilmez.
    </p>
  );

  return (
    <div className="flex flex-col gap-5">
      {durum !== 'hazir' && (
        <div className="flex flex-col items-start gap-3">
          {baslatmaDugmesi}
          {durum === 'bekliyor' && gizlilikNotu}
        </div>
      )}

      {gorunum === 'sayfa' && kategoriler.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-zinc-500">Ne arıyorsunuz?</p>
          <div role="group" aria-label="Kategori" className="flex flex-wrap gap-2">
            {[{ id: null as number | null, ad: 'Tümü' }, ...kategoriler]
              .filter((k, sira) => tumKategoriler || sira < ILK_KATEGORI || k.id === secili)
              .map((k) => (
                <button
                  key={k.id ?? 'tumu'}
                  type="button"
                  onClick={() => kategoriSec(k.id)}
                  aria-pressed={secili === k.id}
                  disabled={durum === 'yukleniyor' && secili !== k.id}
                  className={`${SADE_CIP_SINIFI} ${secili === k.id ? SADE_CIP_SECILI : SADE_CIP_NORMAL}`}
                >
                  {k.ad}
                </button>
              ))}
            {kategoriler.length + 1 > ILK_KATEGORI && (
              <button
                type="button"
                onClick={() => setTumKategoriler((acik) => !acik)}
                aria-expanded={tumKategoriler}
                className="rounded-sm px-1 py-2 text-sm font-bold text-[#D63F00] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
              >
                {tumKategoriler ? 'Daha az göster' : `+${kategoriler.length + 1 - ILK_KATEGORI} kategori`}
              </button>
            )}
          </div>
        </div>
      )}

      <p aria-live="polite" className={durumMetni ? 'text-sm leading-relaxed text-zinc-600' : 'sr-only'}>
        {durumMetni}
      </p>

      {(durum === 'konum-yok' || durum === 'hata') && (
        <div>
          <button type="button" onClick={durum === 'hata' ? () => void yukle(secili) : konumIste} className={ikinciDugme}>
            <RotateCw className="h-4 w-4" aria-hidden="true" /> Yeniden dene
          </button>
        </div>
      )}
      {(durum === 'izin-yok' || durum === 'desteklenmiyor') && (
        <div>
          <Link href="/sehirler" className={ikinciDugme}>
            <MapPin className="h-4 w-4" aria-hidden="true" /> Şehirlere göz atın
          </Link>
        </div>
      )}

      {durum === 'hazir' && (
        <section aria-label={`Size en yakın ${ifade}`} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 className="text-lg font-black tracking-tight text-[#1C1917] sm:text-xl">{`Size en yakın ${ifade}`}</h2>
            <button
              type="button"
              onClick={konumIste}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D63F00] hover:underline"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Konumu yenile
            </button>
          </div>

          {liste.length === 0 ? (
            <p className="text-sm text-zinc-600">
              {kategoriAdi ? `Yakınınızda “${kategoriAdi}” kategorisinde mekân bulunamadı.` : 'Yakınınızda mekân bulunamadı.'}
            </p>
          ) : (
            <>
              {ilk && ilk.km > UZAK_KM && (
                <p className="rounded-xl bg-[#FFF4ED] px-4 py-3 text-sm leading-relaxed text-[#7C2D12]">
                  {`Size en yakın mekân yaklaşık ${mesafeMetni(ilk.km)} uzakta. Menuland şu an Türkiye'deki mekânları listeliyor.`}
                </p>
              )}
              <ol className="flex flex-col">
                {gorunenler.map((i) => {
                  const il = i.sehirId ? sehirAdlari[i.sehirId] : '';
                  return (
                    <li key={i.id} className="border-b border-zinc-200 last:border-b-0">
                      <Link
                        href={getBusinessUrl({ id: i.id, slug: i.slug, name: i.ad })}
                        className="group flex items-center gap-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#FFF4ED]">
                          {i.gorsel ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={i.gorsel} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#FDCEAC]">
                              <Utensils className="h-6 w-6" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 truncate text-base font-bold text-[#1C1917] transition-colors group-hover:text-[#D63F00]">
                              {i.ad}
                            </span>
                            <span className="shrink-0 text-sm font-bold tabular-nums text-[#D63F00]">{mesafeMetni(i.km)}</span>
                          </div>
                          <span className="truncate text-xs text-zinc-500">
                            {[...i.kategoriler, il].filter(Boolean).join(' · ')}
                          </span>
                          {(i.menulu || i.rezervasyon || i.gelAl) && (
                            <span className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-[#C2410C]">
                              {i.menulu && (
                                <span className="inline-flex items-center gap-1">
                                  <Utensils className="h-3 w-3" aria-hidden="true" /> Menü
                                </span>
                              )}
                              {i.rezervasyon && (
                                <span className="inline-flex items-center gap-1">
                                  <CalendarCheck className="h-3 w-3" aria-hidden="true" /> Rezervasyon
                                </span>
                              )}
                              {i.gelAl && (
                                <span className="inline-flex items-center gap-1">
                                  <ShoppingBag className="h-3 w-3" aria-hidden="true" /> Gel-Al
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
              {gosterilen < liste.length && (
                <div className="flex justify-center">
                  <button type="button" onClick={() => setGosterilen((n) => n + EK_GOSTERIM)} className={ikinciDugme}>
                    Daha fazla göster
                  </button>
                </div>
              )}
              <p className="text-xs text-zinc-500">Mesafeler kuş uçuşudur.</p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
