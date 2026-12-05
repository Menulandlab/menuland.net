import type { ReactNode } from 'react';
import Link from 'next/link';
import CizgiliEtiket from './CizgiliEtiket';
import { isoGun, kisaTarih } from '@/lib/blogBolumleri';

export type KartYazisi = {
  slug: string;
  title: string;
  excerpt?: string;
  image: string;
  category: string;
  date: string;
  readTime: string;
};

/**
 * Kutusuz yazı kartı: görsel, çizgili kategori etiketi, başlık, tarih ve okuma süresi (5.12.2026).
 *
 * Kartın tamamı tek bağlantıdır: başlıktaki bağlantının ::after katmanı kartı kaplar. Böylece klavyede her kart tek
 * durak olur ve ekran okuyucu başlığı bir kez okur (görsel süs olarak işaretli). Blog listesinde, bölüm sıralarında
 * ve yazı sayfasının altındaki "Diğer yazılar"da aynı kart kullanılır.
 */
export default function YaziKarti({
  yazi,
  ozetGoster = false,
  buyuk = false,
}: {
  yazi: KartYazisi;
  ozetGoster?: boolean;
  buyuk?: boolean;
}) {
  const tarih = kisaTarih(yazi.date);
  return (
    <article className="group relative flex min-w-0 flex-col gap-3 rounded-2xl outline-offset-[6px] outline-[#FF4D00] has-[a:focus-visible]:outline-2">
      <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#FFF4ED]">
        <img
          src={yazi.image}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </div>
      <CizgiliEtiket kucuk>{yazi.category}</CizgiliEtiket>
      <h3
        className={`font-extrabold leading-snug tracking-tight text-[#1C1917] transition-colors group-hover:text-[#D63F00] ${
          buyuk ? 'text-xl sm:text-2xl line-clamp-3' : 'text-lg line-clamp-3'
        }`}
      >
        <Link href={`/blog/${yazi.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
          {yazi.title}
        </Link>
      </h3>
      {ozetGoster && yazi.excerpt && <p className="text-sm leading-relaxed text-zinc-600 line-clamp-2">{yazi.excerpt}</p>}
      <p className="text-xs text-zinc-500">
        {tarih && <time dateTime={isoGun(yazi.date)}>{tarih}</time>}
        {tarih && yazi.readTime && <span aria-hidden="true"> · </span>}
        {yazi.readTime && <span>{yazi.readTime} okuma</span>}
      </p>
    </article>
  );
}

/**
 * Yatay sıradaki (YaziSirasi) bir kartın genişliği. Telefonda bir sonraki kartın ucu görünür; böylece sıranın
 * kaydırılabildiği anlaşılır.
 */
export function SiraOgesi({ children }: { children: ReactNode }) {
  return <div className="w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-[40%]">{children}</div>;
}
