'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import CizgiliEtiket from './CizgiliEtiket';

/** Karuselin ihtiyaç duyduğu alanlar; sayfa yalnızca bunları gönderir (yazı içeriği tarayıcıya gitmez). */
export type KaruselYazisi = {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  /** "5 Aralık 2026": sunucuda hazırlanır, tarayıcının saat dilimine göre değişmez. */
  tarihMetni: string;
  /** <time dateTime> için "2026-12-05". */
  tarihIso?: string;
  readTime: string;
};

/** Otomatik geçiş aralığı. */
const GECIS_SURESI_MS = 7000;

const iki = (s: number) => String(s).padStart(2, '0');

/**
 * Blog sayfasının başındaki öne çıkan yazılar karuseli (5.12.2026).
 *
 * Bütün slaytlar sunucuda çizilir (arama motorları hepsini görür, sayfa açılırken yer değiştirmez). Kaydırma CSS
 * scroll-snap ile yapılır: JavaScript yüklenmese de telefonda parmakla, bilgisayarda dokunmatik yüzeyle geçilir.
 * JavaScript okları, ilerleme çizgilerini, sayacı ve otomatik geçişi ekler.
 *
 * Otomatik geçiş yedi saniyede bir olur ve şu durumlarda durur: fare karuselin üstündeyken, klavye odağı içindeyken,
 * parmakla dokunulduktan sonraki birkaç saniye, karusel ekranda değilken, sekme arka plandayken ve ziyaretçi durdur
 * düğmesine bastığında (WCAG 2.2.2). İşletim sisteminde "hareketi azalt" açıksa otomatik geçiş hiç başlamaz.
 */
export default function BlogKarusel({ yazilar }: { yazilar: KaruselYazisi[] }) {
  const kokRef = useRef<HTMLElement>(null);
  const izRef = useRef<HTMLDivElement>(null);
  const slaytlar = useRef<Array<HTMLDivElement | null>>([]);
  const dokunmaZamanlayicisi = useRef<number | undefined>(undefined);

  const [aktif, setAktif] = useState(0);
  const [durduruldu, setDurduruldu] = useState(false);
  const [fareUstunde, setFareUstunde] = useState(false);
  const [odakIcinde, setOdakIcinde] = useState(false);
  const [dokunuldu, setDokunuldu] = useState(false);
  // Sunucuda bilinmez; tarayıcı söyleyene kadar otomatik geçiş başlamaz.
  const [azHareket, setAzHareket] = useState(true);
  const [ekranda, setEkranda] = useState(false);
  const [sekmeAcik, setSekmeAcik] = useState(true);

  const adet = yazilar.length;

  useEffect(() => {
    const sorgu = window.matchMedia('(prefers-reduced-motion: reduce)');
    const guncelle = () => setAzHareket(sorgu.matches);
    guncelle();
    sorgu.addEventListener('change', guncelle);
    return () => sorgu.removeEventListener('change', guncelle);
  }, []);

  useEffect(() => {
    const guncelle = () => setSekmeAcik(document.visibilityState === 'visible');
    guncelle();
    document.addEventListener('visibilitychange', guncelle);
    return () => document.removeEventListener('visibilitychange', guncelle);
  }, []);

  // Karusel ekranda değilken geçiş yapılmaz (aşağıdaki yazıları okuyan ziyaretçinin dikkatini dağıtmasın).
  useEffect(() => {
    const kok = kokRef.current;
    if (!kok || typeof IntersectionObserver === 'undefined') return;
    const gozcu = new IntersectionObserver(([girdi]) => setEkranda(girdi.isIntersecting), { threshold: 0.35 });
    gozcu.observe(kok);
    return () => gozcu.disconnect();
  }, []);

  // Hangi slaytın görünür olduğu kaydırmadan okunur; ok, nokta ya da parmakla geçişin hepsi aynı yoldan sayılır.
  useEffect(() => {
    const iz = izRef.current;
    if (!iz || typeof IntersectionObserver === 'undefined') return;
    const gozcu = new IntersectionObserver(
      (girdiler) => {
        for (const girdi of girdiler) {
          if (girdi.isIntersecting && girdi.intersectionRatio >= 0.6) {
            const sira = Number((girdi.target as HTMLElement).dataset.sira);
            if (!Number.isNaN(sira)) setAktif(sira);
          }
        }
      },
      { root: iz, threshold: [0.6] },
    );
    slaytlar.current.forEach((slayt) => slayt && gozcu.observe(slayt));
    return () => gozcu.disconnect();
  }, [adet]);

  useEffect(() => () => window.clearTimeout(dokunmaZamanlayicisi.current), []);

  const git = useCallback(
    (sira: number) => {
      const iz = izRef.current;
      const hedef = ((sira % adet) + adet) % adet;
      const slayt = slaytlar.current[hedef];
      if (!iz || !slayt) return;
      // Yalnızca karuselin kendi şeridi kaydırılır; sayfa yukarı aşağı oynamaz.
      iz.scrollTo({ left: slayt.offsetLeft, behavior: azHareket ? 'auto' : 'smooth' });
    },
    [adet, azHareket],
  );

  const oynuyor =
    adet > 1 && !azHareket && !durduruldu && !fareUstunde && !odakIcinde && !dokunuldu && ekranda && sekmeAcik;

  useEffect(() => {
    if (!oynuyor) return;
    const zamanlayici = window.setTimeout(() => git(aktif + 1), GECIS_SURESI_MS);
    return () => window.clearTimeout(zamanlayici);
  }, [oynuyor, aktif, git]);

  if (adet === 0) return null;

  const odaklaninca = (e: FocusEvent<HTMLElement>) => {
    // Fareyle tıklanan düğme odak alır ama bu, klavyeyle gezinme değildir; yalnızca görünür odak geçişi durdurur.
    if ((e.target as HTMLElement).matches?.(':focus-visible')) setOdakIcinde(true);
  };
  const odakGidince = (e: FocusEvent<HTMLElement>) => {
    if (!kokRef.current?.contains(e.relatedTarget as Node | null)) setOdakIcinde(false);
  };
  const tusaBasinca = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      git(aktif + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      git(aktif - 1);
    }
  };
  const dokununca = () => {
    window.clearTimeout(dokunmaZamanlayicisi.current);
    setDokunuldu(true);
  };
  const dokunmaBitince = () => {
    window.clearTimeout(dokunmaZamanlayicisi.current);
    dokunmaZamanlayicisi.current = window.setTimeout(() => setDokunuldu(false), 8000);
  };

  const okSinifi =
    'flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-800 transition-colors hover:border-[#FF4D00] hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';

  return (
    <section
      ref={kokRef}
      aria-roledescription="carousel"
      aria-label="Öne çıkan yazılar"
      className="flex flex-col gap-4"
      onMouseEnter={() => setFareUstunde(true)}
      onMouseLeave={() => setFareUstunde(false)}
      onFocus={odaklaninca}
      onBlur={odakGidince}
      onTouchStart={dokununca}
      onTouchEnd={dokunmaBitince}
      onKeyDown={tusaBasinca}
    >
      <h2 className="sr-only">Öne çıkan yazılar</h2>
      <div
        ref={izRef}
        aria-live={oynuyor ? 'off' : 'polite'}
        className="relative flex snap-x snap-mandatory overflow-x-auto rounded-[2rem] bg-[#FFF4ED] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {yazilar.map((yazi, i) => (
          <div
            key={yazi.slug}
            ref={(el) => {
              slaytlar.current[i] = el;
            }}
            data-sira={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${adet}`}
            // Telefonda ve tablette görsel üstte, yazı altta (flex sütun): slaytlar en uzun yazılı slayt kadar uzar ve
            // artan yer yazının altına gider, görselin oranı bozulmaz. Geniş ekranda görsel solda 7/12, yazı sağda.
            className="flex w-full shrink-0 snap-start snap-always flex-col outline-[#FF4D00] -outline-offset-4 has-[a:focus-visible]:outline-2 lg:grid lg:grid-cols-12"
          >
            <Link href={`/blog/${yazi.slug}`} tabIndex={-1} aria-hidden="true" className="block overflow-hidden lg:col-span-7">
              <img
                src={yazi.image}
                alt=""
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'auto'}
                decoding="async"
                className="aspect-[4/3] h-full w-full object-cover sm:aspect-[16/10]"
              />
            </Link>
            <div className="relative flex min-w-0 flex-1 flex-col gap-4 p-6 sm:p-10 lg:col-span-5 lg:justify-center lg:p-12">
              <CizgiliEtiket>{yazi.category}</CizgiliEtiket>
              <h3 className="text-2xl font-black leading-[1.1] tracking-tight text-[#1C1917] line-clamp-3 sm:text-3xl lg:text-4xl">
                <Link
                  href={`/blog/${yazi.slug}`}
                  className="transition-colors after:absolute after:inset-0 hover:text-[#D63F00] focus-visible:outline-none"
                >
                  {yazi.title}
                </Link>
              </h3>
              {yazi.excerpt && <p className="text-base leading-relaxed text-zinc-600 line-clamp-2">{yazi.excerpt}</p>}
              <p className="text-xs font-medium text-zinc-500">
                {yazi.tarihMetni && <time dateTime={yazi.tarihIso}>{yazi.tarihMetni}</time>}
                {yazi.tarihMetni && yazi.readTime && <span aria-hidden="true"> · </span>}
                {yazi.readTime && <span>{yazi.readTime} okuma</span>}
              </p>
              <span aria-hidden="true" className="inline-flex items-center gap-2 text-sm font-bold text-[#D63F00]">
                Yazıyı oku <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {adet > 1 && (
        <div className="flex items-center gap-4">
          <p className="shrink-0 text-xs font-bold tabular-nums text-zinc-800" aria-hidden="true">
            {iki(aktif + 1)} <span className="font-medium text-zinc-400">/ {iki(adet)}</span>
          </p>
          <div className="flex flex-1 items-center gap-2">
            {yazilar.map((yazi, i) => (
              <button
                key={yazi.slug}
                type="button"
                onClick={() => git(i)}
                aria-label={`${i + 1}. yazı: ${yazi.title}`}
                aria-current={i === aktif ? 'true' : undefined}
                className="relative h-6 max-w-16 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
              >
                <span className="absolute inset-x-0 top-1/2 block h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-zinc-200">
                  <span
                    // Anahtar değişince çizgi baştan dolmaya başlar (yeni slayt ya da duraklamadan dönüş).
                    key={i === aktif ? `${aktif}-${oynuyor ? 'oynuyor' : 'durdu'}` : 'bos'}
                    className="block h-full w-full origin-left rounded-full bg-[#FF4D00]"
                    style={
                      i === aktif
                        ? oynuyor
                          ? { animation: `karusel-ilerle ${GECIS_SURESI_MS}ms linear forwards` }
                          : { transform: 'scaleX(1)' }
                        : { transform: 'scaleX(0)' }
                    }
                  />
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setDurduruldu((d) => !d)}
            aria-label={durduruldu ? 'Otomatik geçişi başlat' : 'Otomatik geçişi durdur'}
            // Hareketi azalt açıkken otomatik geçiş olmadığı için düğme gizlenir ama yerini korur (yerleşim kaymasın).
            className={`${okSinifi} h-9 w-9 shrink-0 ${azHareket ? 'invisible' : ''}`}
          >
            {durduruldu ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" onClick={() => git(aktif - 1)} aria-label="Önceki yazı" className={okSinifi}>
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => git(aktif + 1)} aria-label="Sonraki yazı" className={okSinifi}>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
