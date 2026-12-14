import Link from 'next/link';

/**
 * Sade bağlantı düğmeleri (14.12.2026, Akın: "kategorileri ayıralım, ekteki gibi sade olsun"; örnek OpenTable menü
 * sekmeleri): ince çerçeveli, köşesi az yuvarlak dikdörtgenler, kısa ad; bulunulan sayfa turuncu çerçeveyle işaretlenir.
 *
 * Uzun listede ilk `ilkGosterilen` düğme görünür, kalanı yerel <details> içinde "Tümünü göster" ile açılır. Betik
 * gerekmez, sayfa açılırken kayma olmaz; kapalı bölümdeki bağlantılar da HTML'de olduğu için arama motorları onları görür.
 */

export interface SadeCip {
  ad: string;
  yol: string;
  sayi?: number;
  /** Bağlantının uzun adı (ekran okuyucu ve fare üstü ipucu), ör. "İstanbul Kahvaltı Mekanları" */
  uzunAd?: string;
  /** Bulunulan sayfa */
  secili?: boolean;
}

export const SADE_CIP_SINIFI =
  'inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';
export const SADE_CIP_NORMAL = 'border-zinc-300 bg-white text-[#1C1917] hover:border-[#D63F00] hover:text-[#D63F00]';
export const SADE_CIP_SECILI = 'border-[#D63F00] font-semibold text-[#D63F00] shadow-[inset_0_0_0_1px_#D63F00]';

function Cip({ cip }: { cip: SadeCip }) {
  return (
    <li>
      <Link
        href={cip.yol}
        title={cip.uzunAd}
        aria-current={cip.secili ? 'page' : undefined}
        className={`${SADE_CIP_SINIFI} ${cip.secili ? SADE_CIP_SECILI : SADE_CIP_NORMAL}`}
      >
        {cip.ad}
        {typeof cip.sayi === 'number' && <span className="text-xs tabular-nums text-zinc-400">{cip.sayi}</span>}
      </Link>
    </li>
  );
}

export default function SadeCipler({
  baslik,
  aciklama,
  cipler,
  ilkGosterilen = 12,
  baslikSeviyesi = 2,
}: {
  baslik: string;
  aciklama?: string;
  cipler: SadeCip[];
  ilkGosterilen?: number;
  baslikSeviyesi?: 2 | 3;
}) {
  if (cipler.length === 0) return null;
  // Kalan bir ya da iki düğme için açılır bölüm açılmaz.
  const sinir = cipler.length - ilkGosterilen <= 2 ? cipler.length : ilkGosterilen;
  const ilkler = cipler.slice(0, sinir);
  const kalanlar = cipler.slice(sinir);
  const Baslik = baslikSeviyesi === 3 ? 'h3' : 'h2';
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Baslik className="text-lg font-bold text-zinc-900">{baslik}</Baslik>
        {aciklama && <p className="text-sm text-zinc-500">{aciklama}</p>}
      </div>
      <ul className="flex flex-wrap gap-2">
        {ilkler.map((c) => (
          <Cip key={c.yol} cip={c} />
        ))}
      </ul>
      {kalanlar.length > 0 && (
        <details className="group flex flex-col">
          <summary className="w-fit cursor-pointer list-none rounded-sm text-sm font-bold text-[#D63F00] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00] [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">{`Tümünü göster (${kalanlar.length} daha)`}</span>
            <span className="hidden group-open:inline">Daha az göster</span>
          </summary>
          <ul className="mt-3 flex flex-wrap gap-2">
            {kalanlar.map((c) => (
              <Cip key={c.yol} cip={c} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
