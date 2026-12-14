import type { MenuKategorisi, MenuUrunu } from '@/lib/isletmeSayfasi';

/**
 * İşletmenin Menuland menüsü. Sunucuda çizilir: arama motorları bütün ürünleri ve fiyatları görür.
 *
 * 14.12.2026 (Akın, örnek OpenTable menüsü): menü açılır kapanır bir pencerede, kategoriler sade düğmelerle ayrılır.
 * Aynı anda tek kategori görünür; ilki açık gelir, diğerleri `hidden` ile HTML'de durur. Kategori düğmeleri, arama,
 * aç-kapa ve fotoğraf penceresi components/isletme/MenuAraclari.tsx içinde; bu bileşen yalnızca onların okuduğu
 * işaretleri (data-kategori, data-urun, data-foto) taşır.
 *
 * Düzen sade: kutu ve noktalı çizgi yok. Geniş ekranda ürünler iki sütun; ad solda, fiyat sağda, açıklama altında gri.
 * Fotoğrafı olan ürünün adının yanında küçük bir fotoğraf makinesi simgesi durur (görünümü app/globals.css .urun-foto).
 */

function UrunSatiri({ urun }: { urun: MenuUrunu }) {
  const altBilgiVar = Boolean(urun.kalori || urun.alerjenler || urun.alkol || urun.domuz);
  return (
    <li data-urun="" className="flex min-w-0 flex-col gap-1 py-3.5">
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex min-w-0 items-baseline gap-1">
          <h4 className="min-w-0 text-[0.95rem] font-bold leading-snug text-[#1C1917]">{urun.ad}</h4>
          {urun.foto && (
            <a href={urun.foto} data-foto="" target="_blank" rel="noopener" aria-label={`${urun.ad} fotoğrafı`} className="urun-foto" />
          )}
        </div>
        {urun.fiyat && <span className="shrink-0 text-[0.95rem] font-bold tabular-nums text-[#1C1917]">{urun.fiyat}</span>}
      </div>
      {urun.aciklama && <p className="text-sm leading-relaxed text-zinc-500">{urun.aciklama}</p>}
      {urun.icindekiler && (
        <p className="text-sm leading-relaxed text-zinc-500">
          <span className="font-semibold text-zinc-600">İçindekiler:</span> {urun.icindekiler}
        </p>
      )}
      {urun.secenekler.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600">
          {urun.secenekler.map((s, i) => (
            <li key={`${s.ad}-${i}`}>
              {s.ad}
              {s.fiyat && <span className="ml-1.5 font-semibold tabular-nums text-[#1C1917]">{s.fiyat}</span>}
            </li>
          ))}
        </ul>
      )}
      {altBilgiVar && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
          {urun.kalori && <span>{urun.kalori} kcal</span>}
          {urun.alerjenler && <span>Alerjen: {urun.alerjenler}</span>}
          {urun.alkol && <span className="font-semibold text-amber-800">Alkol içerir</span>}
          {urun.domuz && <span className="font-semibold text-red-700">Domuz ürünü içerir</span>}
        </div>
      )}
    </li>
  );
}

const IZGARA = 'grid grid-cols-1 gap-x-10 sm:grid-cols-2';

export function SabitMenuListesi({ id, kategoriler }: { id: string; kategoriler: MenuKategorisi[] }) {
  return (
    <div id={id} className="flex flex-col">
      {kategoriler.map((k, sira) => (
        <section
          key={k.id}
          id={`menu-k-${k.id}`}
          data-kategori={k.id}
          data-kategori-adi={k.ad}
          aria-labelledby={`menu-k-${k.id}-baslik`}
          hidden={sira > 0}
          className="flex scroll-mt-32 flex-col pt-4"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h3 id={`menu-k-${k.id}-baslik`} className="min-w-0 text-lg font-black tracking-tight text-[#1C1917] sm:text-xl">
              {k.ad}
            </h3>
            <span data-kategori-sayi={k.urunler.length} className="shrink-0 text-xs font-semibold text-zinc-500">
              {k.urunler.length} ürün
            </span>
          </div>
          {k.aciklama && <p className="pt-1 text-sm leading-relaxed text-zinc-500">{k.aciklama}</p>}
          <ul className={IZGARA}>
            {k.urunler.map((u) => (
              <UrunSatiri key={u.anahtar} urun={u} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function GunlukMenuListesi({ id, urunler }: { id: string; urunler: MenuUrunu[] }) {
  return (
    <div id={id}>
      <ul className={IZGARA}>
        {urunler.map((u) => (
          <UrunSatiri key={u.anahtar} urun={u} />
        ))}
      </ul>
    </div>
  );
}

/**
 * Betik çalışmayan tarayıcıda menünün tamamı görünür: gizli kategoriler açılır, pencere kısaltılmaz ve aç-kapa
 * düğmeleri saklanır.
 */
export function MenuBetiksizGorunum() {
  return (
    <noscript
      dangerouslySetInnerHTML={{
        __html:
          '<style>[data-menu-govde]{max-height:none!important;overflow:visible!important}[data-menu-govde] [data-kategori][hidden]{display:flex!important}[data-menu-betikli]{display:none!important}</style>',
      }}
    />
  );
}
