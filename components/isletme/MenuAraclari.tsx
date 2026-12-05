'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

/**
 * Menünün arama kutusu, yapışkan kategori şeridi ve ürün fotoğrafı penceresi (5.12.2026).
 *
 * Menünün kendisi sunucuda çizilir (components/isletme/MenuListesi.tsx); arama motorları bütün ürünleri ve fiyatları
 * görür. Bu bileşen menü verisini ayrıca taşımaz: arama, ürün satırlarının yazısını ilk kullanımda bir kez okur ve
 * eşleşmeyen satırları gizler. Ürün fotoğrafları büyük dosyalar olduğundan listede gösterilmez; ürün adının yanındaki
 * fotoğraf simgesine dokunulunca bu pencerede açılır (betik yoksa bağlantı fotoğrafı yeni sekmede açar).
 *
 * Bileşen parça (fragment) döndürür: kategori şeridinin menü bölümü boyunca yapışkan kalması için şerit, menü
 * listesiyle aynı kapsayıcının içinde olmalı.
 */

const HARFLER: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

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

type Kategori = { id: string; ad: string };

export default function MenuAraclari({
  listeId,
  kategoriler,
  aramaAcik,
}: {
  /** Sunucuda çizilen menü listesinin kimliği */
  listeId: string;
  kategoriler: Kategori[];
  /** Arama kutusu yalnızca uzun menülerde gösterilir. */
  aramaAcik: boolean;
}) {
  const [sorgu, setSorgu] = useState('');
  const [bulunan, setBulunan] = useState<number | null>(null);
  const [gorunenler, setGorunenler] = useState<Set<string> | null>(null);
  const [etkin, setEtkin] = useState<string | null>(kategoriler[0]?.id ?? null);
  const [foto, setFoto] = useState<{ adres: string; ad: string } | null>(null);
  const serit = useRef<HTMLUListElement>(null);
  const pencere = useRef<HTMLDialogElement>(null);
  const dizin = useRef<Array<{ urun: HTMLElement; metin: string }> | null>(null);
  const seritVar = kategoriler.length > 1;

  function dizinHazirla() {
    if (dizin.current) return dizin.current;
    const liste = document.getElementById(listeId);
    dizin.current = liste
      ? Array.from(liste.querySelectorAll<HTMLElement>('[data-urun]')).map((urun) => {
          const kategoriAdi = urun.closest<HTMLElement>('[data-kategori]')?.dataset.kategoriAdi || '';
          return { urun, metin: sadelestir(`${urun.textContent || ''} ${kategoriAdi}`) };
        })
      : [];
    return dizin.current;
  }

  function ara(yeni: string) {
    setSorgu(yeni);
    const liste = document.getElementById(listeId);
    if (!liste) return;
    const kelimeler = sadelestir(yeni).split(' ').filter(Boolean);
    const kategoriKutulari = Array.from(liste.querySelectorAll<HTMLElement>('[data-kategori]'));
    if (kelimeler.length === 0) {
      for (const { urun } of dizinHazirla()) urun.hidden = false;
      for (const kutu of kategoriKutulari) {
        kutu.hidden = false;
        sayiyiYaz(kutu, false);
      }
      setBulunan(null);
      setGorunenler(null);
      return;
    }
    let adet = 0;
    for (const { urun, metin } of dizinHazirla()) {
      const uyuyor = kelimeler.every((k) => metin.includes(k));
      urun.hidden = !uyuyor;
      if (uyuyor) adet += 1;
    }
    const acik = new Set<string>();
    for (const kutu of kategoriKutulari) {
      kutu.hidden = !kutu.querySelector('[data-urun]:not([hidden])');
      sayiyiYaz(kutu, true);
      if (!kutu.hidden && kutu.dataset.kategori) acik.add(kutu.dataset.kategori);
    }
    setBulunan(adet);
    setGorunenler(acik);
  }

  // Ekrandaki kategori şeritte işaretlenir ve şerit o kategoriyi gösterecek kadar kayar.
  useEffect(() => {
    if (!seritVar) return;
    const liste = document.getElementById(listeId);
    if (!liste) return;
    const kutular = Array.from(liste.querySelectorAll<HTMLElement>('[data-kategori]'));
    const gorunur = new Map<string, boolean>();
    const gozlemci = new IntersectionObserver(
      (girdiler) => {
        for (const girdi of girdiler) gorunur.set((girdi.target as HTMLElement).dataset.kategori || '', girdi.isIntersecting);
        const ilk = kutular.find((k) => gorunur.get(k.dataset.kategori || ''));
        if (ilk?.dataset.kategori) setEtkin(ilk.dataset.kategori);
      },
      // Üstteki başlık çubuğu ve şerit (yaklaşık 120 px) ile ekranın alt yarısı sayılmaz.
      { rootMargin: '-120px 0px -55% 0px' }
    );
    kutular.forEach((k) => gozlemci.observe(k));
    return () => gozlemci.disconnect();
  }, [listeId, seritVar]);

  useEffect(() => {
    const kok = serit.current;
    const baglanti = etkin ? kok?.querySelector<HTMLElement>(`[data-hedef="${CSS.escape(etkin)}"]`) : null;
    if (!kok || !baglanti) return;
    const hedef = baglanti.offsetLeft - kok.clientWidth / 2 + baglanti.clientWidth / 2;
    kok.scrollTo({ left: Math.max(0, hedef), behavior: 'smooth' });
  }, [etkin]);

  // Ürün fotoğrafı bağlantıları: sayfada pencere açılır. Ctrl/Cmd ile tıklama yeni sekmede açmaya devam eder.
  useEffect(() => {
    const liste = document.getElementById(listeId);
    if (!liste) return;
    const tikla = (olay: MouseEvent) => {
      const baglanti = (olay.target as Element | null)?.closest<HTMLAnchorElement>('a[data-foto]');
      if (!baglanti || olay.button !== 0 || olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey) return;
      olay.preventDefault();
      const urunAdi = baglanti.closest('[data-urun]')?.querySelector('h4')?.textContent?.trim() || '';
      setFoto({ adres: baglanti.href, ad: urunAdi });
    };
    liste.addEventListener('click', tikla);
    return () => liste.removeEventListener('click', tikla);
  }, [listeId]);

  useEffect(() => {
    if (foto && pencere.current && !pencere.current.open) pencere.current.showModal();
  }, [foto]);

  function kategoriyeGit(olay: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const hedef = document.getElementById(`menu-k-${id}`);
    if (!hedef) return;
    olay.preventDefault();
    const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    hedef.scrollIntoView({ behavior: azHareket ? 'auto' : 'smooth', block: 'start' });
    setEtkin(id);
  }

  return (
    <>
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
            {bulunan === null ? '' : bulunan === 0 ? 'Aramanızla eşleşen ürün yok.' : `${bulunan} ürün bulundu.`}
          </p>
        </div>
      )}

      {seritVar && (
        <nav
          aria-label="Menü kategorileri"
          hidden={gorunenler !== null && gorunenler.size === 0}
          className="sticky top-16 z-30 -mx-4 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-sm sm:mx-0 sm:px-0"
        >
          <ul ref={serit} className="relative flex gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {kategoriler.map((k) => (
              <li key={k.id} hidden={gorunenler !== null && !gorunenler.has(k.id)} className="shrink-0">
                <a
                  href={`#menu-k-${k.id}`}
                  data-hedef={k.id}
                  onClick={(olay) => kategoriyeGit(olay, k.id)}
                  aria-current={etkin === k.id ? 'location' : undefined}
                  className={`block whitespace-nowrap border-b-2 py-3 text-sm font-bold transition-colors ${
                    etkin === k.id ? 'border-[#FF4D00] text-[#1C1917]' : 'border-transparent text-zinc-500 hover:text-[#1C1917]'
                  }`}
                >
                  {k.ad}
                </a>
              </li>
            ))}
          </ul>
        </nav>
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
    </>
  );
}
