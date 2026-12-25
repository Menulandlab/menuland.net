import Link from 'next/link';
import Image from 'next/image';
import CookiePreferencesButton from './CookiePreferencesButton';
import { KURUMSAL_URL } from '@/lib/site';

// Alt bilgideki bağlantılar (6.12.2026): keşif ve kurumsal bağlantılar ayrı sütunlarda, yasal metinler telif satırında.
// Tek bir ile ait bağlantı ("Ordu Mekanları") kaldırıldı; site Türkiye geneline hitap ediyor, iller /sehirler'de.
const BAGLANTI = 'text-zinc-600 hover:text-[#FF4D00] transition-colors';

const KESFET: Array<{ ad: string; yol: string }> = [
  { ad: 'Şehrini Keşfet', yol: '/kesfet' },
  { ad: 'Şehirler', yol: '/sehirler' },
  { ad: 'Yakınımdaki Mekanlar', yol: '/yakinimdaki' },
  { ad: 'Tüm Restoran ve Kafeler', yol: '/all-businesses' },
  { ad: 'Kategoriler', yol: '/all-categories' },
  { ad: 'Blog', yol: '/blog' },
];

const KURUMSAL: Array<{ ad: string; yol: string }> = [
  { ad: 'Hakkımızda', yol: '/hakkimizda' },
  { ad: 'İletişim', yol: '/iletisim' },
  { ad: 'İşletmeler İçin', yol: KURUMSAL_URL },
  { ad: 'Reklam Verin', yol: '/menulandda-reklam' },
  { ad: 'Kullanım Kılavuzu', yol: '/docs' },
];

const YASAL: Array<{ ad: string; yol: string }> = [
  { ad: 'Kullanım Koşulları', yol: '/kullanim-kosullari' },
  { ad: 'Gizlilik Politikası', yol: '/gizlilik-politikasi' },
  { ad: 'KVKK Aydınlatma Metni', yol: '/kvkk' },
];

export default function Footer() {
  return (
    <footer className="w-full border-t border-gray-200 bg-zinc-50 mt-auto">
      {/* Alttaki geniş boşluk (pb-24), sağ alttaki sabit WhatsApp düğmesine yer bırakır; yoksa sayfanın sonunda düğme
          telif satırındaki yasal bağlantıların üstüne biner. */}
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          
          {/* Brand */}
          <div className="flex flex-col gap-4">
            <Link href="/" className="flex items-center self-start koyu-mod-muaf">
              <Image
                src="/images/menuland-600x200.png"
                alt="Menuland Logo"
                width={120}
                height={40}
                className="object-contain"
              />
            </Link>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Çevrenizdeki restoranların en güncel menülerini, fiyatlarını ve rezervasyon fırsatlarını keşfedin.
            </p>
          </div>

          {/* Keşfet */}
          <nav aria-label="Keşfet">
            <h3 className="text-sm font-semibold text-zinc-900">Keşfet</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {KESFET.map((b) => (
                <li key={b.yol}>
                  <Link href={b.yol} className={BAGLANTI}>
                    {b.ad}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Kurumsal */}
          <nav aria-label="Kurumsal">
            <h3 className="text-sm font-semibold text-zinc-900">Kurumsal</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {KURUMSAL.map((b) => (
                <li key={b.yol}>
                  {b.yol.startsWith('http') ? (
                    <a href={b.yol} className={BAGLANTI}>
                      {b.ad}
                    </a>
                  ) : (
                    <Link href={b.yol} className={BAGLANTI}>
                      {b.ad}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact Details */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">İletişim</h3>
            <ul className="mt-4 space-y-3 text-xs text-zinc-600">
              <li className="flex flex-col gap-0.5">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Kullanıcı Destek</span>
                <a href="mailto:info@menuland.net" className="hover:text-[#FF4D00] font-semibold transition-colors text-sm text-zinc-800">
                  info@menuland.net
                </a>
              </li>
              <li className="flex flex-col gap-0.5">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">İşletme Destek</span>
                <a href="mailto:destek@menuland.net" className="hover:text-[#FF4D00] font-semibold transition-colors text-sm text-zinc-800">
                  destek@menuland.net
                </a>
              </li>
              <li className="flex flex-col gap-0.5">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">WhatsApp Destek & İletişim</span>
                <a
                  href="https://wa.me/908508401302?text=Merhaba,%20Menuland%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.%0A%0A(Kod%3A%20WEB-ALT)"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#25D366] font-semibold transition-colors text-sm text-zinc-800 flex items-center gap-1.5"
                >
                  <span className="text-[#25D366] font-bold">WhatsApp:</span> 0850 840 13 02
                </a>
              </li>
            </ul>
          </div>

          {/* Download App Badges */}
          <div id="download-app-footer">
            <h3 className="text-sm font-semibold text-zinc-900">Mobil Uygulamamız</h3>
            <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
              Puan kazanmak ve rezervasyon yapmak için mobil uygulamamızı kullanabilirsiniz.
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href="https://apps.apple.com/tr/app/menuland/id6618147785?l=tr"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block transition-transform hover:scale-102 active:scale-98 koyu-mod-muaf"
              >
                <Image
                  src="/images/app-store-badge.svg"
                  alt="Download on the App Store"
                  width={135}
                  height={40}
                  className="h-10 w-auto object-contain"
                />
              </a>
              <a
                href="https://play.google.com/store/apps/details?id=com.mycompany.menuland"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block transition-transform hover:scale-102 active:scale-98 koyu-mod-muaf"
              >
                <Image
                  src="/images/google-play-badge.svg"
                  alt="Get it on Google Play"
                  width={135}
                  height={40}
                  className="h-10 w-auto object-contain"
                />
              </a>
            </div>
          </div>

        </div>

        <div className="mt-8 border-t border-gray-200 pt-8 flex flex-col gap-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Menuland. Tüm hakları saklıdır.</p>
          <ul aria-label="Yasal metinler" className="flex flex-wrap gap-x-5 gap-y-2">
            {YASAL.map((b) => (
              <li key={b.yol}>
                <Link href={b.yol} className="hover:text-[#FF4D00] transition-colors">
                  {b.ad}
                </Link>
              </li>
            ))}
            <li>
              <CookiePreferencesButton />
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
