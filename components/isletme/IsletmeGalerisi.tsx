'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSayfaYuklendi } from '@/components/anaSayfa/SonraYuklenenGorsel';

/**
 * İşletme sayfasının fotoğraf şeridi (5.12.2026).
 *
 * Telefonda parmakla kaydırılır ve bir sonraki fotoğrafın ucu görünür; geniş ekranda okla geçilir. İlk fotoğraf sayfanın
 * en büyük öğesidir (LCP): hemen ve yüksek öncelikle iner, telefonda varsa 900 piksellik kopyası kullanılır. Diğer
 * fotoğraflar sayfa yüklendikten sonra iner (SonraYuklenenGorsel ile aynı kural); asıl dosyalar 1600 piksel olduğu için
 * ilk fotoğrafla bağlantıyı paylaşmasınlar.
 */
export default function IsletmeGalerisi({
  ad,
  gorseller,
  ilkKopya,
}: {
  ad: string;
  gorseller: string[];
  /** İlk fotoğrafın küçük kopyası (lib/isletmeSayfasi.ts → ilkFotografinKopyasi) */
  ilkKopya: string | null;
}) {
  const serit = useRef<HTMLUListElement>(null);
  const [sira, setSira] = useState(0);
  const sayfaYuklendi = useSayfaYuklendi();
  const coklu = gorseller.length > 1;

  useEffect(() => {
    const kok = serit.current;
    if (!kok || !coklu) return;
    const gozlemci = new IntersectionObserver(
      (girdiler) => {
        for (const girdi of girdiler) {
          if (girdi.isIntersecting) setSira(Number((girdi.target as HTMLElement).dataset.sira) || 0);
        }
      },
      { root: kok, threshold: 0.6 }
    );
    kok.querySelectorAll('li').forEach((li) => gozlemci.observe(li));
    return () => gozlemci.disconnect();
  }, [coklu]);

  function git(yeni: number) {
    const kok = serit.current;
    if (!kok) return;
    const hedef = kok.children[(yeni + gorseller.length) % gorseller.length] as HTMLElement | undefined;
    if (!hedef) return;
    const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pay = parseFloat(getComputedStyle(kok).scrollPaddingLeft) || 0;
    kok.scrollTo({ left: hedef.offsetLeft - pay, behavior: azHareket ? 'auto' : 'smooth' });
  }

  return (
    <div className="relative">
      <ul
        ref={serit}
        id="isletme-fotograflari"
        aria-label={`${ad} fotoğrafları`}
        className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {gorseller.map((adres, i) => (
          <li key={adres} data-sira={i} className={`${coklu ? 'w-[88%] sm:w-full' : 'w-full'} shrink-0 snap-start`}>
            <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#FFF4ED] lg:aspect-[3/2]">
              {i === 0 ? (
                <picture>
                  {ilkKopya && <source media="(max-width: 1023px)" srcSet={ilkKopya} />}
                  <img src={adres} alt={ad} fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
                </picture>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- görsel API sunucusundan; next/image yapılandırılmadı
                <img
                  src={sayfaYuklendi ? adres : undefined}
                  alt={`${ad} fotoğrafı ${i + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </li>
        ))}
      </ul>

      {coklu && (
        <>
          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold tabular-nums text-[#1C1917]"
          >
            {sira + 1} / {gorseller.length}
          </p>
          <div className="absolute bottom-3 right-3 hidden gap-2 sm:flex">
            <button
              type="button"
              onClick={() => git(sira - 1)}
              aria-controls="isletme-fotograflari"
              aria-label="Önceki fotoğraf"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#1C1917] transition-colors hover:bg-white hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => git(sira + 1)}
              aria-controls="isletme-fotograflari"
              aria-label="Sonraki fotoğraf"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#1C1917] transition-colors hover:bg-white hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
