import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import Telefonlar from './Telefonlar';
import { APP_STORE_URL, GOOGLE_PLAY_URL } from '@/lib/site';

/**
 * Uygulama bandı (5.12.2026): açık şeftali zeminde başlık, dört numaralı özellik, mağaza rozetleri ve sağda (telefonda
 * altta) uygulamanın iki gerçek ekranı. Özellik metinleri uygulamada bugün çalışanları anlatır: rezervasyon ve Gel-Al
 * yalnızca bu hizmetleri açan işletmelerde vardır; PuanLand puanı yorumla ve onaylanan rezervasyonla kazanılır.
 */
const OZELLIKLER = [
  { baslik: 'Güncel menüler', metin: 'Gideceğiniz işletmenin menüsüne ve fiyatlarına önceden bakın.' },
  { baslik: 'Rezervasyon', metin: 'Rezervasyon alan işletmelerde masanızı uygulamadan ayırın.' },
  { baslik: 'Gel-Al sipariş', metin: 'Siparişinizi önceden verin, hazır olduğunda gidip alın.' },
  { baslik: 'PuanLand', metin: 'Yorumlarınız ve onaylanan rezervasyonlarınızla puan biriktirin.' },
];

const iki = (s: number) => String(s).padStart(2, '0');

export default function UygulamaBandi() {
  const rozetSinifi =
    'koyu-mod-muaf inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';
  return (
    <section aria-labelledby="uygulama-baslik" className="relative isolate overflow-hidden rounded-[2rem] bg-[#FFF4ED]">
      <div className="grid gap-8 px-6 pt-10 sm:px-10 sm:pt-12 lg:grid-cols-12 lg:gap-6 lg:px-14 lg:pt-14">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-6 lg:pb-14">
          <CizgiliEtiket>Menuland uygulaması</CizgiliEtiket>
          <h2
            id="uygulama-baslik"
            className="text-3xl font-black leading-[1.05] tracking-tight text-[#1C1917] sm:text-4xl lg:text-5xl"
          >
            Menüye bakın, masanızı ayırın, puan kazanın.
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-zinc-700">
            Menuland uygulaması iPhone ve Android telefonlarda çalışır. Rezervasyon ve Gel-Al, bu hizmetleri sunan
            işletmelerde kullanılabilir.
          </p>
          <ol className="grid gap-x-8 gap-y-5 border-t border-[#FDCEAC] pt-6 sm:grid-cols-2">
            {OZELLIKLER.map((ozellik, i) => (
              <li key={ozellik.baslik} className="flex gap-3">
                <span aria-hidden="true" className="pt-1 text-xs font-black tabular-nums tracking-[0.12em] text-[#D63F00]">
                  {iki(i + 1)}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-base font-extrabold text-[#1C1917]">{ozellik.baslik}</h3>
                  <p className="text-sm leading-relaxed text-zinc-600">{ozellik.metin}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3 pt-1">
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={rozetSinifi}>
              <img
                src="/images/app-store-badge.svg"
                alt="Menuland'i App Store'dan indirin"
                width={135}
                height={40}
                loading="lazy"
                className="h-11 w-auto"
              />
            </a>
            <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer" className={rozetSinifi}>
              <img
                src="/images/google-play-badge.svg"
                alt="Menuland'i Google Play'den indirin"
                width={135}
                height={40}
                loading="lazy"
                className="h-11 w-auto"
              />
            </a>
          </div>
        </div>
        <div className="relative h-[330px] sm:h-[440px] lg:col-span-6 lg:h-auto lg:min-h-[460px]">
          <Telefonlar />
        </div>
      </div>
    </section>
  );
}
