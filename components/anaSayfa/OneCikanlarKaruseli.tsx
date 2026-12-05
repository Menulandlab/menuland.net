'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import type { AnaSayfaIsletmesi } from '@/lib/anaSayfa';
import { useSayfaYuklendi } from './SonraYuklenenGorsel';

/** Otomatik geçiş aralığı. */
const GECIS_SURESI_MS = 6000;

const iki = (s: number) => String(s).padStart(2, '0');

/**
 * Ana sayfanın başındaki öne çıkan mekanlar karuseli (5.12.2026).
 *
 * Blog karuseliyle (components/blog/BlogKarusel.tsx) aynı ilkelerle çalışır. Bütün slaytlar sunucuda çizilir; arama
 * motorları hepsini görür ve sayfa açılırken yerleşim kaymaz. Kaydırma CSS scroll-snap ile yapılır, JavaScript
 * yüklenmese de parmakla geçilir. JavaScript okları, ilerleme çizgilerini, sayacı ve otomatik geçişi ekler.
 *
 * Otomatik geçiş altı saniyede bir olur ve şu durumlarda durur: fare karuselin üstündeyken, klavye odağı içindeyken,
 * parmakla dokunulduktan sonraki birkaç saniye, karusel ekranda değilken, sekme arka plandayken ve ziyaretçi durdur
 * düğmesine bastığında (WCAG 2.2.2). İşletim sisteminde "hareketi azalt" açıksa otomatik geçiş hiç başlamaz.
 *
 * Hız: Yalnızca ilk slaytın görseli hemen iner; diğerleri sayfa yüklendikten sonra iner (SonraYuklenenGorsel).
 * Telefonda karuselin üstünde görünür bir bölüm başlığı vardır; ilk ekranda fotoğrafın yalnızca ucu görünür ve sayfanın
 * en büyük öğesi (LCP) ilk anda çizilen ana başlık olur. Ölçüm (5.12.2026, telefon ayarları, 390x844 ekran): başlık
 * olmadan fotoğrafın görünen kısmı 68 bin piksel kare, ana başlık 47 bin piksel kareydi ve LCP 2,8 sn çıkıyordu.
 */
export default function OneCikanlarKaruseli({ isletmeler }: { isletmeler: AnaSayfaIsletmesi[] }) {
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
  const sayfaYuklendi = useSayfaYuklendi();

  const adet = isletmeler.length;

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

  // Karusel ekranda değilken geçiş yapılmaz (aşağıdaki bölümlere bakan ziyaretçinin dikkati dağılmasın).
  useEffect(() => {
    const kok = kokRef.current;
    if (!kok || typeof IntersectionObserver === 'undefined') return;
    const gozcu = new IntersectionObserver(([girdi]) => setEkranda(girdi.isIntersecting), { threshold: 0.35 });
    gozcu.observe(kok);
    return () => gozcu.disconnect();
  }, []);

  // Hangi slaytın görünür olduğu kaydırmadan okunur; ok, çizgi ya da parmakla geçişin hepsi aynı yoldan sayılır.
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
      aria-labelledby="one-cikanlar-baslik"
      className="flex flex-col gap-5"
      onMouseEnter={() => setFareUstunde(true)}
      onMouseLeave={() => setFareUstunde(false)}
      onFocus={odaklaninca}
      onBlur={odakGidince}
      onTouchStart={dokununca}
      onTouchEnd={dokunmaBitince}
      onKeyDown={tusaBasinca}
    >
      {/* Telefonda karusel kendi bölüm başlığıyla ayrı bir bölüm olarak durur (sayfadaki diğer bölümler gibi). Geniş
          ekranda karusel üst bölümün sağ sütunudur; başlık yalnızca ekran okuyucular için kalır. */}
      <div className="flex flex-col gap-2 border-b border-zinc-200 pb-4 lg:sr-only">
        <CizgiliEtiket>Vitrin</CizgiliEtiket>
        <h2 id="one-cikanlar-baslik" className="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl">
          Öne çıkan mekanlar
        </h2>
      </div>
      <div
        ref={izRef}
        aria-live={oynuyor ? 'off' : 'polite'}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {isletmeler.map((isletme, i) => (
          <div
            key={isletme.id}
            ref={(el) => {
              slaytlar.current[i] = el;
            }}
            data-sira={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${adet}: ${isletme.ad}`}
            className="flex w-full shrink-0 snap-start snap-always flex-col gap-5 rounded-[2rem] outline-[#FF4D00] -outline-offset-2 has-[a:focus-visible]:outline-2"
          >
            <Link
              href={isletme.yol}
              tabIndex={-1}
              aria-hidden="true"
              className="block overflow-hidden rounded-[2rem] bg-[#FFF4ED]"
            >
              <img
                // İlk slaytın görseli sayfanın en büyük öğesidir ve hemen, öncelikle iner. Diğer slaytların görselleri
                // sayfa yüklendikten sonra iner; yavaş bağlantıda ilk görselle bağlantıyı paylaşmasınlar.
                src={i === 0 || sayfaYuklendi ? isletme.gorsel || undefined : undefined}
                alt=""
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'low'}
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </Link>
            <div className="relative flex min-w-0 flex-col gap-2.5 px-1 pb-1">
              {isletme.kategori && <CizgiliEtiket kucuk>{isletme.kategori}</CizgiliEtiket>}
              <h3 className="text-2xl font-black leading-tight tracking-tight text-[#1C1917] line-clamp-2 sm:text-3xl">
                <Link
                  href={isletme.yol}
                  className="transition-colors after:absolute after:inset-0 hover:text-[#D63F00] focus-visible:outline-none"
                >
                  {isletme.ad}
                </Link>
              </h3>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-600">
                {isletme.konum && <span>{isletme.konum}</span>}
                {isletme.konum && isletme.hizmetler.length > 0 && <span aria-hidden="true">·</span>}
                {isletme.hizmetler.length > 0 && (
                  <span className="font-semibold text-[#AD3300]">{isletme.hizmetler.join(' · ')}</span>
                )}
              </p>
              <span aria-hidden="true" className="inline-flex items-center gap-2 pt-1 text-sm font-bold text-[#D63F00]">
                {isletme.menulu ? 'Menüyü gör' : 'İşletmeyi gör'} <ArrowRight className="h-4 w-4" />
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
            {isletmeler.map((isletme, i) => (
              <button
                key={isletme.id}
                type="button"
                onClick={() => git(i)}
                aria-label={`${i + 1}. mekan: ${isletme.ad}`}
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
            <button type="button" onClick={() => git(aktif - 1)} aria-label="Önceki mekan" className={okSinifi}>
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => git(aktif + 1)} aria-label="Sonraki mekan" className={okSinifi}>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
