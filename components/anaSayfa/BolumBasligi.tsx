import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';

/**
 * Ana sayfa bölüm başlığı (5.12.2026): çizgili küçük etiket, büyük başlık, sağda "Tümünü gör" türü bağlantı ve
 * altında ince çizgi. Blogdaki bölüm sıralarının (components/blog/YaziSirasi.tsx) başlığıyla aynı görünür.
 */
export default function BolumBasligi({
  id,
  etiket,
  baslik,
  baglanti,
}: {
  id: string;
  etiket?: string;
  baslik: string;
  baglanti?: { href: string; metin: string };
}) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-zinc-200 pb-4">
      <div className="flex min-w-0 flex-col gap-2">
        {etiket && <CizgiliEtiket>{etiket}</CizgiliEtiket>}
        <h2 id={id} className="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl">
          {baslik}
        </h2>
      </div>
      {baglanti && (
        <Link
          href={baglanti.href}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm text-sm font-bold text-[#D63F00] transition-colors hover:text-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
        >
          {baglanti.metin} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
