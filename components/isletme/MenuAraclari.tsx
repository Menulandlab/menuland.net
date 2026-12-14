'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { SADE_CIP_NORMAL, SADE_CIP_SECILI, SADE_CIP_SINIFI } from '@/components/SadeCipler';

/**
 * Menü penceresi (14.12.2026, Akın: "üyelerimizin menülerini opentable.com gibi açılır kapanır pencerede yapalım,
 * kategorileri ayıralım, sade olsun").
 *
 * - Kategoriler sade düğmelerle ayrılır; aynı anda tek kategori görünür. Düğmeye basınca o kategori açılır ve tamamı
 *   gösterilir.
 * - Uzun kategori önce kısaltılmış gelir (alt kenarı beyaza solar); "Tamamını gör" açar, "Küçült" kapatır. Kategorinin
 *   sonunda "Sonraki" düğmesi bir sonraki kategoriye geçer.
 * - Arama bütün kategorilerde arar; arama sürerken kısaltma ve kategori seçimi devre dışıdır.
 * - Ürün fotoğrafları büyük dosyalar olduğundan listede gösterilmez; ürün adının yanındaki simgeye dokunulunca bu
 *   pencerede açılır (betik yoksa bağlantı fotoğrafı yeni sekmede açar).
 *
 * Menünün kendisi sunucuda çizilir (components/isletme/MenuListesi.tsx) ve buraya `children` olarak gelir; bu bileşen
 * menü verisini ayrıca taşımaz. Gizleme ve gösterme sunucunun çizdiği öğelerin `hidden` niteliğiyle yapılır. İlk
 * kategori sunucuda açık, diğerleri gizli çizilir; böylece sayfa açılırken kayma olmaz.
 */

const HARFLER: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Kısaltılmış pencerenin yüksekliği: Tailwind max-h-[26rem] ile aynı (416 px). */
const KISA_YUKSEKLIK = 416;
/** Kategori düğmelerinden ilk bu kadarı görünür; kalanı "+N kategori" ile açılır. */
const ILK_KATEGORI = 8;

/** Kategori başlığındaki ürün sayısı: aramada kaç ürünün eşleştiğini gösterir, arama bitince toplama döner. */
function sayiyiYaz(kutu: HTMLElement, arama: boolean) {
  const yazi = kutu.querySelector<HTMLElement>('[data-kategori-sayi]');
  if (!yazi) return;
  const toplam = yazi.dataset.kategoriSayi || '';
  yazi.textContent = arama ? `${kutu.querySelectorAll('[data-urun]:not([hidden])').length} / ${toplam} ürün` : `${toplam} ürün`;
}

/** "Çay", "çay", "CAY" ve "cay" aynı aranır. */
function sadelestir(metin: string): string {
  return metin
    .toLocaleLowerCase('tr')
    .normalize('NFC')
    .replace(/[çğıöşüâîû]/g, (harf) => HARFLER[harf] || harf)
    .replace(/̇/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

type Kategori = { id: string; ad: string; sayi: number };

export default function MenuAraclari({
  listeId,
  kategoriler,
  toplamUrun,
  aramaAcik,
  children,
}: {
  /** Sunucuda çizilen menü listesinin kimliği */
  listeId: string;
  /** Sabit menünün kategorileri; günlük menüde boş */
  kategoriler: Kategori[];
  /** Günlük menüde ürün sayısı (sabit menüde kategori sayıları kullanılır) */
  toplamUrun: number;
  /** Arama kutusu yalnızca uzun menülerde gösterilir. */
  aramaAcik: boolean;
  children: ReactNode;
}) {
  const ilkSayi = kategoriler[0]?.sayi ?? toplamUrun;
  const [secili, setSecili] = useState<string | null>(kategoriler[0]?.id ?? null);
  const [acik, setAcik] = useState(false);
  // Sunucudaki ilk tahmin ürün sayısından; tarayıcıda gerçek yükseklik ölçülür.
  const [tasiyor, setTasiyor] = useState(ilkSayi > 6);
  const [tumKategoriler, setTumKategoriler] = useState(false);
  const [sorgu, setSorgu] = useState('');
  const [bulunan, setBulunan] = useState<number | null>(null);
  const [foto, setFoto] = useState<{ adres: string; ad: string } | null>(null);
  const govde = useRef<HTMLDivElement>(null);
  const ust = useRef<HTMLDivElement>(null);
  const pencere = useRef<HTMLDialogElement>(null);
  const dizin = useRef<Array<{ urun: HTMLElement; metin: string }> | null>(null);
  const aramada = sorgu.trim() !== '';
  const kategoriVar = kategoriler.length > 1;
  const siradaki = secili ? kategoriler[kategoriler.findIndex((k) => k.id === secili) + 1] : undefined;
  const seciliKategori = kategoriler.find((k) => k.id === secili);
  const gorunenSayi = seciliKategori?.sayi ?? toplamUrun;

  function liste() {
    return document.getElementById(listeId);
  }

  function dizinHazirla() {
    if (dizin.current) return dizin.current;
    const kok = liste();
    dizin.current = kok
      ? Array.from(kok.querySelectorAll<HTMLElement>('[data-urun]')).map((urun) => {
          const kategoriAdi = urun.closest<HTMLElement>('[data-kategori]')?.dataset.kategoriAdi || '';
          return { urun, metin: sadelestir(`${urun.textContent || ''} ${kategoriAdi}`) };
        })
      : [];
    return dizin.current;
  }

  /**
   * Görünen kategori ve arama sonucu: sunucunun çizdiği bölümlerin ve ürünlerin hidden niteliği. Yalnızca ziyaretçinin
   * işleminden (düğme, arama) çağrılır; ilk görünüm sunucuda zaten böyle çizilir. Aramada eşleşen ürün sayısını döndürür.
   */
  function gorunumuUygula(kategoriId: string | null, aranan: string): number | null {
    const kok = liste();
    if (!kok) return null;
    const kelimeler = sadelestir(aranan).split(' ').filter(Boolean);
    const kutular = Array.from(kok.querySelectorAll<HTMLElement>('[data-kategori]'));
    if (kelimeler.length === 0) {
      for (const { urun } of dizin.current || []) urun.hidden = false;
      for (const kutu of kutular) {
        kutu.hidden = kutu.dataset.kategori !== kategoriId;
        sayiyiYaz(kutu, false);
      }
      return null;
    }
    let adet = 0;
    for (const { urun, metin } of dizinHazirla()) {
      const uyuyor = kelimeler.every((k) => metin.includes(k));
      urun.hidden = !uyuyor;
      if (uyuyor) adet += 1;
    }
    for (const kutu of kutular) {
      kutu.hidden = !kutu.querySelector('[data-urun]:not([hidden])');
      sayiyiYaz(kutu, true);
    }
    return adet;
  }

  function ara(yeni: string) {
    setSorgu(yeni);
    setBulunan(gorunumuUygula(secili, yeni));
  }

  // Pencerenin kısaltılması gerekiyor mu: görünen içeriğin gerçek yüksekliği ölçülür. ResizeObserver ilk ölçümü
  // gözlem başlarken yapar; kategori değişince, arama sonucunda, yazı tipi inince ve ekran genişliği değişince yeniden.
  useEffect(() => {
    const kutu = govde.current;
    const ic = kutu?.firstElementChild;
    if (!kutu || !ic) return;
    const gozlemci = new ResizeObserver(() => setTasiyor(kutu.scrollHeight > KISA_YUKSEKLIK + 24));
    gozlemci.observe(ic);
    return () => gozlemci.disconnect();
  }, []);

  // Ürün fotoğrafı bağlantıları: sayfada pencere açılır. Ctrl/Cmd ile tıklama yeni sekmede açmaya devam eder.
  useEffect(() => {
    const kok = liste();
    if (!kok) return;
    const tikla = (olay: MouseEvent) => {
      const baglanti = (olay.target as Element | null)?.closest<HTMLAnchorElement>('a[data-foto]');
      if (!baglanti || olay.button !== 0 || olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey) return;
      olay.preventDefault();
      const urunAdi = baglanti.closest('[data-urun]')?.querySelector('h4')?.textContent?.trim() || '';
      setFoto({ adres: baglanti.href, ad: urunAdi });
    };
    kok.addEventListener('click', tikla);
    return () => kok.removeEventListener('click', tikla);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listeId]);

  useEffect(() => {
    if (foto && pencere.current && !pencere.current.open) pencere.current.showModal();
  }, [foto]);

  /** Pencerenin üstü ekranın üstünde kaldıysa oraya kaydırır (başlık çubuğunun altına). */
  function usteGit() {
    const kutu = ust.current;
    if (!kutu || kutu.getBoundingClientRect().top >= 64) return;
    const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    kutu.scrollIntoView({ behavior: azHareket ? 'auto' : 'smooth', block: 'start' });
  }

  function kategoriSec(id: string) {
    setSecili(id);
    setAcik(true);
    setSorgu('');
    setBulunan(gorunumuUygula(id, ''));
  }

  function sonrakineGec() {
    if (!siradaki) return;
    setSecili(siradaki.id);
    gorunumuUygula(siradaki.id, '');
    setAcik(false);
    if (kategoriler.findIndex((k) => k.id === siradaki.id) >= ILK_KATEGORI) setTumKategoriler(true);
    usteGit();
  }

  function kucult() {
    setAcik(false);
    usteGit();
  }

  const kisaltilmis = !acik && tasiyor && !aramada;
  const ikinciDugme =
    'inline-flex items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-bold text-[#1C1917] transition-colors hover:border-[#D63F00] hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';

  return (
    <div ref={ust} className="flex scroll-mt-24 flex-col gap-4">
      {aramaAcik && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 rounded-full border border-zinc-300 bg-white pl-4 pr-1.5 transition-colors focus-within:border-[#FF4D00]">
            <Search className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
            <label htmlFor="menu-arama" className="sr-only">
              Menüde ara
            </label>
            <input
              id="menu-arama"
              type="search"
              value={sorgu}
              onChange={(olay) => ara(olay.target.value)}
              placeholder="Menüde ara: ürün ya da malzeme"
              enterKeyHint="search"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-[#1C1917] outline-none placeholder:text-zinc-400 [&::-webkit-search-cancel-button]:hidden"
            />
            {sorgu && (
              <button
                type="button"
                onClick={() => ara('')}
                aria-label="Aramayı temizle"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <p className="min-h-4 px-1 text-xs font-semibold text-zinc-500" aria-live="polite">
            {bulunan === null ? '' : bulunan === 0 ? 'Aramanızla eşleşen ürün yok.' : `${bulunan} ürün bulundu, bütün kategorilerde.`}
          </p>
        </div>
      )}

      {kategoriVar && (
        <div role="group" aria-label="Menü kategorileri" className={`flex flex-wrap gap-2 ${aramada ? 'opacity-50' : ''}`}>
          {kategoriler
            .filter((k, sira) => tumKategoriler || sira < ILK_KATEGORI || k.id === secili)
            .map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => kategoriSec(k.id)}
                aria-pressed={!aramada && secili === k.id}
                aria-controls={`menu-k-${k.id}`}
                className={`${SADE_CIP_SINIFI} ${!aramada && secili === k.id ? SADE_CIP_SECILI : SADE_CIP_NORMAL}`}
              >
                {k.ad}
              </button>
            ))}
          {kategoriler.length > ILK_KATEGORI + 1 && (
            <button
              type="button"
              onClick={() => setTumKategoriler((a) => !a)}
              aria-expanded={tumKategoriler}
              className="rounded-sm px-1 py-2 text-sm font-bold text-[#D63F00] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
            >
              {tumKategoriler ? 'Daha az göster' : `+${kategoriler.length - ILK_KATEGORI} kategori`}
            </button>
          )}
        </div>
      )}

      <div className="relative border-t border-zinc-200">
        <div ref={govde} data-menu-govde="" className={kisaltilmis ? 'max-h-[26rem] overflow-hidden' : undefined}>
          {children}
        </div>
        {kisaltilmis && (
          <div
            aria-hidden="true"
            data-menu-betikli=""
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/85 to-transparent"
          />
        )}
      </div>

      {!aramada && (tasiyor || siradaki) && (
        <div data-menu-betikli="" className="flex flex-wrap items-center justify-center gap-3">
          {tasiyor &&
            (acik ? (
              <button type="button" onClick={kucult} aria-controls={listeId} className={ikinciDugme}>
                <ChevronUp className="h-4 w-4" aria-hidden="true" /> Küçült
              </button>
            ) : (
              <button type="button" onClick={() => setAcik(true)} aria-controls={listeId} className={ikinciDugme}>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                {kategoriVar ? `Tamamını gör (${gorunenSayi} ürün)` : `Tüm menüyü gör (${gorunenSayi} ürün)`}
              </button>
            ))}
          {siradaki && (acik || !tasiyor) && (
            <button type="button" onClick={sonrakineGec} className={ikinciDugme}>
              {`Sonraki: ${siradaki.ad}`} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Ortalama ve arka plan app/globals.css'teki dialog kurallarından gelir (data-kaydirma-kilidi="kok"). */}
      <dialog
        ref={pencere}
        data-kaydirma-kilidi="kok"
        aria-label={foto ? `${foto.ad} fotoğrafı` : 'Ürün fotoğrafı'}
        onClose={() => setFoto(null)}
        onClick={(olay) => {
          if (olay.target === pencere.current) pencere.current?.close();
        }}
        className="w-[min(92vw,720px)] rounded-2xl bg-white p-0 text-[#1C1917] shadow-[0_24px_60px_-24px_rgba(28,25,23,0.35)]"
      >
        {foto && (
          <figure className="flex flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto.adres} alt={foto.ad} className="max-h-[72vh] w-full bg-[#FFF4ED] object-contain" />
            <figcaption className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0 text-sm font-bold">{foto.ad}</span>
              <button
                type="button"
                onClick={() => pencere.current?.close()}
                className="shrink-0 rounded-full border border-zinc-300 px-4 py-2 text-sm font-bold transition-colors hover:border-[#D63F00] hover:text-[#D63F00]"
              >
                Kapat
              </button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </div>
  );
}
