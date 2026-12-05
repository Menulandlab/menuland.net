'use client';

import { useSyncExternalStore, type ImgHTMLAttributes } from 'react';

/**
 * Ana sayfada ilk ekranın altında kalan görseller sayfa yüklendikten sonra iner (5.12.2026).
 *
 * Neden: Telefonda tarayıcı, "tembel" (loading="lazy") görselleri de ekranın bir iki ekran altına kadar hemen indirir.
 * Ana sayfada bu, işletme sırasındaki dört fotoğrafın en üstteki büyük fotoğrafla aynı anda inmesi demekti; yavaş
 * bağlantıda bağlantı paylaşılıyor ve en üstteki fotoğraf geç görünüyordu. Ölçüm: telefon ayarlarıyla (150 ms gecikme,
 * 1,6 Mbit/sn, dört kat yavaş işlemci) en büyük öğe 5,9 saniyede görünüyordu.
 *
 * Çözüm: Bu bileşenle çizilen görselin adresi, sayfanın yükleme olayı (window load) gelene kadar verilmez; böylece
 * önce en üstteki fotoğraf, yazı tipleri ve kod iner. Yükleme olayı bir reklam ya da başka bir dış kaynak yüzünden
 * gecikirse görseller en geç YEDEK_SURE_MS sonra yine iner. Yerleşim kaymaz: görselin yeri onu saran kutunun en boy
 * oranıyla (ya da sınıflarıyla) baştan ayrılmıştır, yalnızca içi sonradan dolar.
 */
const YEDEK_SURE_MS = 5000;

let acik = false;
let kuruldu = false;
const dinleyiciler = new Set<() => void>();

function ac() {
  if (acik) return;
  acik = true;
  for (const dinleyici of dinleyiciler) dinleyici();
}

function abone(dinleyici: () => void) {
  dinleyiciler.add(dinleyici);
  if (!kuruldu) {
    kuruldu = true;
    if (document.readyState === 'complete') ac();
    else {
      window.addEventListener('load', ac, { once: true });
      window.setTimeout(ac, YEDEK_SURE_MS);
    }
  }
  return () => {
    dinleyiciler.delete(dinleyici);
  };
}

/** Sayfa yüklendi mi (ya da yedek süre doldu mu)? Sunucuda ve sayfa ilk canlanırken her zaman false döner. */
export function useSayfaYuklendi() {
  return useSyncExternalStore(
    abone,
    () => acik || document.readyState === 'complete',
    () => false,
  );
}

type Ozellikler = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src: string };

/** Adresi sayfa yüklendikten sonra verilen görsel. Diğer bütün özellikler olduğu gibi <img>'e geçer. */
export default function SonraYuklenenGorsel({ src, alt = '', ...ozellikler }: Ozellikler) {
  const yuklendi = useSayfaYuklendi();
  return <img {...ozellikler} alt={alt} src={yuklendi ? src : undefined} />;
}
