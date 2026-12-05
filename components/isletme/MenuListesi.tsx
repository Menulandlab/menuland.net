import type { MenuKategorisi, MenuUrunu } from '@/lib/isletmeSayfasi';

/**
 * İşletmenin Menuland menüsü (5.12.2026). Sunucuda çizilir: arama motorları bütün ürünleri ve fiyatları görür.
 * Arama, kategori şeridi ve fotoğraf penceresi components/isletme/MenuAraclari.tsx içinde; bu bileşen yalnızca
 * onların okuduğu işaretleri (data-kategori, data-urun, data-foto) taşır.
 *
 * Dergi düzeni: kutu yok. Kategori adı kalın çizginin üstünde, ürünler ince çizgilerle ayrılır; ad ile fiyat arasını
 * menü kartlarındaki gibi noktalı çizgi doldurur. Fotoğrafı olan ürünün adının yanında küçük bir fotoğraf makinesi
 * simgesi durur; ayrı satır açmaz, böylece uzun menüler telefonda gereksiz uzamaz.
 */

function UrunSatiri({ urun }: { urun: MenuUrunu }) {
  const altBilgiVar = Boolean(urun.kalori || urun.alerjenler || urun.alkol || urun.domuz);
  return (
    <li data-urun="" className="flex flex-col gap-1.5 border-b border-zinc-200 py-4 last:border-b-0">
      <div className="flex items-baseline gap-2">
        <h4 className="min-w-0 text-base font-bold leading-snug text-[#1C1917]">{urun.ad}</h4>
        {/* Simge ve görünüm app/globals.css'teki .urun-foto sınıfında (öğe sayısını azaltmak için SVG değil). */}
        {urun.foto && (
          <a href={urun.foto} data-foto="" target="_blank" rel="noopener" aria-label={`${urun.ad} fotoğrafı`} className="urun-foto" />
        )}
        {urun.fiyat && (
          <>
            <span aria-hidden="true" className="min-w-6 flex-1 border-b border-dotted border-zinc-300" />
            <span className="shrink-0 text-base font-black tabular-nums text-[#1C1917]">{urun.fiyat}</span>
          </>
        )}
      </div>
      {urun.aciklama && <p className="text-sm leading-relaxed text-zinc-600">{urun.aciklama}</p>}
      {urun.icindekiler && (
        <p className="text-xs leading-relaxed text-zinc-500">
          <span className="font-semibold text-zinc-600">İçindekiler:</span> {urun.icindekiler}
        </p>
      )}
      {urun.secenekler.length > 0 && (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-700">
          {urun.secenekler.map((s, i) => (
            <li key={`${s.ad}-${i}`}>
              {s.ad}
              {s.fiyat && <span className="ml-1.5 font-bold tabular-nums text-[#1C1917]">{s.fiyat}</span>}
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

export function SabitMenuListesi({ id, kategoriler }: { id: string; kategoriler: MenuKategorisi[] }) {
  return (
    <div id={id} className="flex flex-col gap-10">
      {kategoriler.map((k) => (
        <section
          key={k.id}
          id={`menu-k-${k.id}`}
          data-kategori={k.id}
          data-kategori-adi={k.ad}
          aria-labelledby={`menu-k-${k.id}-baslik`}
          className="flex scroll-mt-32 flex-col"
        >
          <div className="flex items-baseline justify-between gap-3 border-b-2 border-[#1C1917] pb-2">
            <h3 id={`menu-k-${k.id}-baslik`} className="min-w-0 text-xl font-black tracking-tight text-[#1C1917] sm:text-2xl">
              {k.ad}
            </h3>
            <span data-kategori-sayi={k.urunler.length} className="shrink-0 text-xs font-semibold text-zinc-500">
              {k.urunler.length} ürün
            </span>
          </div>
          {k.aciklama && <p className="pt-3 text-sm leading-relaxed text-zinc-500">{k.aciklama}</p>}
          <ul className="flex flex-col">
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
    <ul id={id} className="flex flex-col border-t-2 border-[#1C1917]">
      {urunler.map((u) => (
        <UrunSatiri key={u.anahtar} urun={u} />
      ))}
    </ul>
  );
}
