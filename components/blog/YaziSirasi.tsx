'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import CizgiliEtiket from './CizgiliEtiket';

/**
 * Yatay kaydırılan yazı sırası (5.12.2026, blog tasarımı).
 *
 * Sıra JavaScript olmadan da çalışır: kartlar CSS scroll-snap ile parmakla ya da dokunmatik yüzeyle kaydırılır.
 * Geniş ekranda başlığın yanındaki oklar sırayı bir ekran genişliği kadar kaydırır; sıranın başında ve sonunda ilgili
 * ok pasifleşir. Kartlar sunucuda çizilip children olarak gelir; bu bileşen yalnızca kaydırmayı yönetir.
 */
export default function YaziSirasi({
  id,
  baslik,
  etiket,
  children,
}: {
  id: string;
  baslik: string;
  etiket?: string;
  children: ReactNode;
}) {
  const izRef = useRef<HTMLDivElement>(null);
  const [basta, setBasta] = useState(true);
  const [sonda, setSonda] = useState(false);

  const guncelle = useCallback(() => {
    const iz = izRef.current;
    if (!iz) return;
    setBasta(iz.scrollLeft <= 4);
    setSonda(iz.scrollLeft + iz.clientWidth >= iz.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const iz = izRef.current;
    if (!iz) return;
    guncelle();
    iz.addEventListener('scroll', guncelle, { passive: true });
    window.addEventListener('resize', guncelle);
    return () => {
      iz.removeEventListener('scroll', guncelle);
      window.removeEventListener('resize', guncelle);
    };
  }, [guncelle]);

  const kaydir = (yon: 1 | -1) => {
    const iz = izRef.current;
    if (!iz) return;
    const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    iz.scrollBy({ left: yon * iz.clientWidth * 0.85, behavior: azHareket ? 'auto' : 'smooth' });
  };

  const okSinifi =
    'flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 text-zinc-800 transition-colors hover:border-[#FF4D00] hover:text-[#D63F00] disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';

  return (
    <section id={id} aria-labelledby={`${id}-baslik`} className="flex scroll-mt-28 flex-col gap-5">
      <div className="flex items-end justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="flex min-w-0 flex-col gap-2">
          {etiket && <CizgiliEtiket>{etiket}</CizgiliEtiket>}
          <h2 id={`${id}-baslik`} className="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl">
            {baslik}
          </h2>
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button type="button" onClick={() => kaydir(-1)} disabled={basta} aria-label={`${baslik}: önceki yazılar`} className={okSinifi}>
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => kaydir(1)} disabled={sonda} aria-label={`${baslik}: sonraki yazılar`} className={okSinifi}>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        ref={izRef}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}
