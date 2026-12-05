import type { ReactNode } from 'react';
import Link from 'next/link';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import { basHarfler, type AnaSayfaIsletmesi } from '@/lib/anaSayfa';
import SonraYuklenenGorsel from './SonraYuklenenGorsel';

/**
 * Kutusuz işletme kartı (5.12.2026, ana sayfa): görsel, çizgili kategori etiketi, ad, konum ve işletmenin Menuland'de
 * açık hizmetleri (Menü, Rezervasyon, Gel-Al).
 *
 * Blogdaki yazı kartı gibi kartın tamamı tek bağlantıdır: addaki bağlantının ::after katmanı kartı kaplar, görsel
 * süstür. Görseli olmayan işletmede görselin yerine adın baş harfleri yazılır (eskiden gri bir çatal bıçak simgesi
 * vardı). Görsel, sayfa yüklendikten sonra iner (SonraYuklenenGorsel); en üstteki büyük fotoğrafın önüne geçmez.
 */
export default function IsletmeKarti({ isletme }: { isletme: AnaSayfaIsletmesi }) {
  return (
    <article className="group relative flex min-w-0 flex-col gap-3 rounded-2xl outline-offset-[6px] outline-[#FF4D00] has-[a:focus-visible]:outline-2">
      <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#FFF4ED]">
        {isletme.gorsel ? (
          <SonraYuklenenGorsel
            src={isletme.gorsel}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <div aria-hidden="true" className="flex h-full w-full items-end bg-gradient-to-br from-[#FFF4ED] to-[#FDCEAC] p-5">
            <span className="text-5xl font-black tracking-tight text-[#D63F00]">{basHarfler(isletme.ad)}</span>
          </div>
        )}
      </div>
      {isletme.kategori && <CizgiliEtiket kucuk>{isletme.kategori}</CizgiliEtiket>}
      <h3 className="text-lg font-extrabold leading-snug tracking-tight text-[#1C1917] transition-colors line-clamp-2 group-hover:text-[#D63F00]">
        <Link href={isletme.yol} className="after:absolute after:inset-0 focus-visible:outline-none">
          {isletme.ad}
        </Link>
      </h3>
      {(isletme.konum || isletme.hizmetler.length > 0) && (
        <p className="flex flex-col gap-1 text-xs">
          {isletme.konum && <span className="text-zinc-500">{isletme.konum}</span>}
          {isletme.hizmetler.length > 0 && (
            <span className="font-semibold text-[#AD3300]">{isletme.hizmetler.join(' · ')}</span>
          )}
        </p>
      )}
    </article>
  );
}

/**
 * Yatay sıradaki bir işletme kartının genişliği. Telefonda bir sonraki kartın ucu görünür (sıranın kaydırılabildiği
 * anlaşılsın); geniş ekranda dört kart yan yana durur (20 piksellik üç boşluk düşülür).
 */
export function IsletmeSiraOgesi({ children }: { children: ReactNode }) {
  return <div className="w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[calc(25%-15px)]">{children}</div>;
}
