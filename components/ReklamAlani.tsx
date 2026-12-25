'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useCerezTercihi } from '../lib/cerezTercihi';
import { KENDI_REKLAM_YERLERI, REKLAM_YERLERI, yandexReklaminiCiz, yeniKutuKimligi, type ReklamYeri, type YandexHata } from '../lib/reklam';
import { kutuyaReklam, reklamSay, type SatilanReklam } from '../lib/satilanReklam';
import KendiReklamimiz from './KendiReklamimiz';
import SatilanReklamKarti from './SatilanReklamKarti';

interface ReklamAlaniProps {
  yer: ReklamYeri;
  /** Sayfanın ili (plaka kodu). O ile satılmış reklam varsa o çıkar; verilmezse Türkiye geneli reklamlar. */
  il?: number;
  /** Satılmış reklam yokken Yandex ya da uygulama tanıtımı yerine gösterilecek içerik. */
  yedek?: ReactNode;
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
 * Reklam yeri. Önce Menuland'in kendi sattığı reklam aranır (k118; çerezsiz, onay gerektirmez); yoksa aşağıdaki sıra
 * geçerlidir. Kutu ekranda en az yarısı görünür halde bir saniye kalınca bir kez sayılır (lib/satilanReklam.ts).
 *
 * Yandex kutusu yalnızca ziyaretçi reklam çerezlerine onay verdiyse çizilir; Yandex betiği ancak o zaman
 * yüklenir (KVKK çerez rehberi reklam çerezleri için açık rıza ister; onay penceresi bu yüzden kaldırılmaz, k103).
 * Onay vermeyen ya da henüz seçim yapmayan ziyaretçi, KENDI_REKLAM_YERLERI'ndeki yerlerde (sayfa başına bir yer)
 * Menuland'in kendi reklamını görür (uygulama tanıtımı, çerezsiz); diğer yerler ona boş kalır. Yandex reklam bulamazsa
 * ya da blok yüklenemezse o yerlerde kutunun yerine de kendi reklamımız gelir.
 * Sayfa değişince (aynı türden başka bir işletmeye geçince de) kutu yeniden kurulur ve yeni reklam istenir.
 */
export default function ReklamAlani({ yer, il = 0, yedek, className = '', yalnizGenisEkran = false }: ReklamAlaniProps) {
  const { tercih } = useCerezTercihi();
  const yol = usePathname();
  const [genis, setGenis] = useState(false);
  const [satilan, setSatilan] = useState<{ yol: string; reklam: SatilanReklam | null } | null>(null);
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!yalnizGenisEkran) return;
    const sorgu = window.matchMedia('(min-width: 1024px)');
    const guncelle = () => setGenis(sorgu.matches);
    guncelle();
    sorgu.addEventListener('change', guncelle);
    return () => sorgu.removeEventListener('change', guncelle);
  }, [yalnizGenisEkran]);

  const gorunur = !yalnizGenisEkran || genis;
  useEffect(() => {
    if (!gorunur) return;
    let iptal = false;
    kutuyaReklam(yol, yer, il).then((reklam) => {
      if (!iptal) setSatilan({ yol, reklam });
    });
    return () => {
      iptal = true;
    };
  }, [gorunur, yol, yer, il]);

  // Sayfa değişince önceki sayfanın reklamı gösterilmez
  const bakildi = satilan?.yol === yol;
  const reklam = bakildi ? satilan.reklam : null;

  // Görülme sayımı: hangi içerik çıkarsa çıksın yer sayılır; satılmış reklam varsa onun gösterimi de artar.
  useEffect(() => {
    const oge = kutu.current;
    if (!oge || !bakildi || typeof IntersectionObserver === 'undefined') return;
    let sure: ReturnType<typeof setTimeout> | undefined;
    const gozlemci = new IntersectionObserver(
      ([g]) => {
        clearTimeout(sure);
        if (g.isIntersecting) {
          sure = setTimeout(() => {
            gozlemci.disconnect();
            reklamSay('g', yer, il, reklam);
          }, 1000);
        }
      },
      { threshold: 0.5 },
    );
    gozlemci.observe(oge);
    return () => {
      clearTimeout(sure);
      gozlemci.disconnect();
    };
  }, [bakildi, reklam, yer, il]);

  let icerik: ReactNode = null;
  if (reklam) {
    icerik = <SatilanReklamKarti reklam={reklam} onTikla={() => reklamSay('t', yer, il, reklam)} />;
  } else if (yedek) {
    icerik = yedek;
  } else if (tercih?.reklam === true && gorunur) {
    // Yandex, sattığımız reklam olmadığı anlaşılınca istenir. Anahtar sayfa adresi: başka sayfada kutu sıfırdan kurulur.
    if (bakildi) icerik = <ReklamKutusu key={`${yol}-${yer}`} yer={yer} />;
  } else if (KENDI_REKLAM_YERLERI.has(yer)) {
    // Sunucuda ve ilk boyamada da bu çizilir; telefonda ilk ekrana düşen yerler yalnızca CSS ile gizlenir.
    icerik = <KendiReklamimiz yer={yer} />;
  }
  if (!icerik) return null;
  return (
    <div ref={kutu} data-reklam-yeri={yer} data-satilan={reklam?.id} className={`w-full empty:hidden ${yalnizGenisEkran ? 'hidden lg:block' : ''} ${className}`}>
      {icerik}
    </div>
  );
}

type Durum = 'bekliyor' | 'dolu' | 'bos';

function ReklamKutusu({ yer }: { yer: ReklamYeri }) {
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
  if (durum === 'bos') return KENDI_REKLAM_YERLERI.has(yer) ? <KendiReklamimiz yer={yer} /> : null;

  return (
    <aside
      aria-label="Reklam"
      data-reklam-durumu={durum}
      className="flex w-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-zinc-50/50 p-3"
    >
      <span className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Reklam</span>
      {/* Yandex en az 160 × 50 piksellik kutu istiyor; yükseklik reklam gelene kadar yer tutar. */}
      <div id={kutuKimligi} className="block min-h-[100px] w-full overflow-hidden text-center" />
    </aside>
  );
}
