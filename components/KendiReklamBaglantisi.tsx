'use client';

import type { ReactNode } from 'react';
import type { ReklamYeri } from '../lib/reklam';

/**
 * Kendi reklamımızdaki mağaza düğmelerine basılınca kaç kez basıldığını kişisel bilgi olmadan sayan uç
 * (api.isletme menu/kendi-reklam-sayac.php, k104). Yerel denemede NEXT_PUBLIC_KENDI_REKLAM_SAYAC_URL ile
 * başka bir adres verilebilir.
 */
const KENDI_REKLAM_SAYAC_URL =
  process.env.NEXT_PUBLIC_KENDI_REKLAM_SAYAC_URL ||
  'https://prod.api.isletme.menuland.net/menu/kendi-reklam-sayac.php';

/**
 * Mağaza bağlantısı. Basılınca yalnızca reklam yeri ve mağaza (ios | android) gönderilir; çerez yazılmaz,
 * ziyaretçiyi tanıtan hiçbir bilgi eklenmez. Sayım başarısız olsa da bağlantı her zamanki gibi açılır.
 */
export default function KendiReklamBaglantisi({
  yer,
  hedef,
  href,
  className,
  children,
}: {
  yer: ReklamYeri;
  hedef: 'ios' | 'android';
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const say = () => {
    try {
      const govde = new URLSearchParams({ yer, hedef });
      if (typeof navigator.sendBeacon === 'function') {
        navigator.sendBeacon(KENDI_REKLAM_SAYAC_URL, govde);
      } else {
        fetch(KENDI_REKLAM_SAYAC_URL, { method: 'POST', body: govde, keepalive: true, mode: 'no-cors' }).catch(() => {});
      }
    } catch {
      // Sayım olmasa da mağaza açılır
    }
  };

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={say}>
      {children}
    </a>
  );
}
