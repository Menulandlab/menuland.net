import Image from 'next/image';
import { APP_STORE_URL, GOOGLE_PLAY_URL } from '../lib/site';
import type { ReklamYeri } from '../lib/reklam';
import KendiReklamBaglantisi from './KendiReklamBaglantisi';

/**
 * Menuland'in kendi reklamı: uygulama tanıtımı (k103, 19.12.2026).
 *
 * Reklam yerlerinde, Yandex reklamına onay vermeyen ziyaretçilere ve Yandex'in reklam bulamadığı kutularda gösterilir.
 * Hiçbir dış betik yüklemez ve çerez yazmaz; bu yüzden çerez onayı gerektirmez (KVKK çerez rehberi açık rızayı
 * reklam ve analiz çerezleri için ister). Sunucuda çizilir: sayfa açılışında yeri hazırdır ve içeriği aşağı itmez.
 *
 * Mağaza düğmesine basılınca yalnızca reklam yeri ve mağaza bizim sayacımıza gider (k104, KendiReklamBaglantisi);
 * ziyaretçiyi tanıtan bilgi gönderilmez. Google Play bağlantısı ayrıca Play Console'un edinme raporunda yer adını
 * kampanya olarak gösterir (çerez kullanmaz).
 */
function googlePlayBaglantisi(yer: ReklamYeri): string {
  const kaynak = `utm_source=menuland.net&utm_medium=reklam-alani&utm_campaign=${yer}`;
  return `${GOOGLE_PLAY_URL}&referrer=${encodeURIComponent(kaynak)}`;
}

export default function KendiReklamimiz({ yer, className = '' }: { yer: ReklamYeri; className?: string }) {
  return (
    <aside
      aria-label="Menuland uygulaması"
      data-reklam-yeri={yer}
      data-reklam-durumu="kendi"
      className={`flex w-full flex-col gap-4 rounded-2xl bg-[#FFF4ED] px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#AD3300]">Menuland uygulaması</p>
        <p className="mt-1.5 text-base font-bold leading-snug text-[#1C1917] text-balance">
          Yakınınızdaki işletmeler cebinizde
        </p>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600">
          Keşfedin, rezervasyon yapın, PuanLand puanı kazanın.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2.5">
        <KendiReklamBaglantisi
          yer={yer}
          hedef="ios"
          href={APP_STORE_URL}
          className="inline-block transition-transform hover:scale-102 active:scale-98 koyu-mod-muaf"
        >
          <Image
            src="/images/app-store-badge.svg"
            alt="App Store'dan indirin"
            width={135}
            height={40}
            className="h-10 w-auto object-contain"
          />
        </KendiReklamBaglantisi>
        <KendiReklamBaglantisi
          yer={yer}
          hedef="android"
          href={googlePlayBaglantisi(yer)}
          className="inline-block transition-transform hover:scale-102 active:scale-98 koyu-mod-muaf"
        >
          <Image
            src="/images/google-play-badge.svg"
            alt="Google Play'den indirin"
            width={135}
            height={40}
            className="h-10 w-auto object-contain"
          />
        </KendiReklamBaglantisi>
      </div>
    </aside>
  );
}
