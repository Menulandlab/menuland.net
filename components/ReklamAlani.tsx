'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useCerezTercihi } from '../lib/cerezTercihi';
import { KENDI_REKLAM_YERLERI, REKLAM_YERLERI, yandexReklaminiCiz, yeniKutuKimligi, type ReklamYeri, type YandexHata } from '../lib/reklam';
import KendiReklamimiz from './KendiReklamimiz';

interface ReklamAlaniProps {
  yer: ReklamYeri;
  className?: string;
  /**
   * Yalnızca geniş ekranda (1024 px ve üstü) göster (24.11.2026). Kutu ziyaretçinin onayı okunduktan sonra
   * eklendiği için ilk ekrandaki bir yere eklenirse altındaki içeriği aşağı iter; Google bunu sayfa kayması (CLS)
   * sayar. Telefonda ilk ekrana düşen yerler (işletme sayfasının yan sütunu, blog listesinin başı) bu yüzden
   * telefonda reklamsızdır.
   */
  yalnizGenisEkran?: boolean;
}

/**
 * Reklam yeri. Yandex kutusu yalnızca ziyaretçi reklam çerezlerine onay verdiyse çizilir; Yandex betiği ancak o zaman
 * yüklenir (KVKK çerez rehberi reklam çerezleri için açık rıza ister; onay penceresi bu yüzden kaldırılmaz, k103).
 * Onay vermeyen ya da henüz seçim yapmayan ziyaretçi, KENDI_REKLAM_YERLERI'ndeki yerlerde (sayfa başına bir yer)
 * Menuland'in kendi reklamını görür (uygulama tanıtımı, çerezsiz); diğer yerler ona boş kalır. Yandex reklam bulamazsa
 * ya da blok yüklenemezse o yerlerde kutunun yerine de kendi reklamımız gelir.
 * Sayfa değişince (aynı türden başka bir işletmeye geçince de) kutu yeniden kurulur ve yeni reklam istenir.
 */
export default function ReklamAlani({ yer, className = '', yalnizGenisEkran = false }: ReklamAlaniProps) {
  const { tercih } = useCerezTercihi();
  const yol = usePathname();
  const [genis, setGenis] = useState(false);
  useEffect(() => {
    if (!yalnizGenisEkran) return;
    const sorgu = window.matchMedia('(min-width: 1024px)');
    const guncelle = () => setGenis(sorgu.matches);
    guncelle();
    sorgu.addEventListener('change', guncelle);
    return () => sorgu.removeEventListener('change', guncelle);
  }, [yalnizGenisEkran]);

  if (tercih?.reklam === true && (!yalnizGenisEkran || genis)) {
    // Anahtar sayfa adresi: başka bir sayfaya geçilince kutu sıfırdan kurulur.
    return <ReklamKutusu key={`${yol}-${yer}`} yer={yer} className={className} />;
  }
  if (!KENDI_REKLAM_YERLERI.has(yer)) return null;
  // Sunucuda ve ilk boyamada da bu çizilir; telefonda ilk ekrana düşen yerler yalnızca CSS ile gizlenir.
  if (yalnizGenisEkran) {
    return (
      <div className={`hidden w-full lg:block ${className}`}>
        <KendiReklamimiz yer={yer} />
      </div>
    );
  }
  return <KendiReklamimiz yer={yer} className={className} />;
}

type Durum = 'bekliyor' | 'dolu' | 'bos';

function ReklamKutusu({ yer, className }: { yer: ReklamYeri; className: string }) {
  const { blok, raporNo } = REKLAM_YERLERI[yer];
  // Kimlik ilk çizimde bir kez üretilir ve kutu yaşadıkça değişmez.
  const [kutuKimligi] = useState(() => yeniKutuKimligi(blok));
  const [durum, setDurum] = useState<Durum>('bekliyor');
  const istendi = useRef(false);

  useEffect(() => {
    // Geliştirme kipinde React efektleri iki kez çalıştırır; aynı kutu için Yandex'ten ikinci reklam istenmez.
    if (istendi.current) return;
    istendi.current = true;
    yandexReklaminiCiz(
      { blok, kutuKimligi, raporNo },
      {
        reklamVar: () => setDurum('dolu'),
        reklamYok: () => setDurum('bos'),
        hata: (h: YandexHata) => {
          // "warning" türü (ör. kutu o an görünmüyor) reklamı engellemez; yalnızca "error" kutuyu kaldırır.
          if (h.type === 'error') setDurum('bos');
        },
      },
    );
  }, [blok, kutuKimligi, raporNo]);

  // Yandex reklam vermediyse (yerel denemede ve önizleme adreslerinde "WRONG_DOMAIN" de buraya düşer) yer boş kalmaz.
  if (durum === 'bos') return KENDI_REKLAM_YERLERI.has(yer) ? <KendiReklamimiz yer={yer} className={className} /> : null;

  return (
    <aside
      aria-label="Reklam"
      data-reklam-yeri={yer}
      data-reklam-durumu={durum}
      className={`flex w-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-zinc-50/50 p-3 ${className}`}
    >
      <span className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Reklam</span>
      {/* Yandex en az 160 × 50 piksellik kutu istiyor; yükseklik reklam gelene kadar yer tutar. */}
      <div id={kutuKimligi} className="block min-h-[100px] w-full overflow-hidden text-center" />
    </aside>
  );
}
