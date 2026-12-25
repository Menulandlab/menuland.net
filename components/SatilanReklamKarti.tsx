import type { SatilanReklam } from '../lib/satilanReklam';

/**
 * Satılan reklamın kartı. "Reklam" yazısı ve reklam verenin adı her zaman görünür (Ticari Reklam Yönetmeliği m. 6 ve
 * m. 28/A: reklam olduğu açıkça anlaşılmalı). Bağlantı arama motorlarına ücretli olduğunu söyler (rel="sponsored").
 */
export default function SatilanReklamKarti({ reklam, onTikla }: { reklam: SatilanReklam; onTikla?: () => void }) {
  const kendiSitemiz = reklam.hedef.startsWith('https://www.menuland.net/');
  return (
    <a
      href={reklam.hedef}
      rel="sponsored noopener"
      target={kendiSitemiz ? undefined : '_blank'}
      onClick={onTikla}
      className="group flex min-h-[128px] w-full items-stretch gap-4 overflow-hidden rounded-2xl bg-[#FFF4ED] sm:min-h-[104px]"
    >
      <img src={reklam.gorsel} alt="" loading="lazy" decoding="async" className="w-28 shrink-0 object-cover sm:w-40" />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-3 pr-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-[11px] font-semibold text-[#AD3300]">Reklam · {reklam.reklam_veren}</span>
          <span className="text-base font-bold leading-snug text-[#1C1917] text-balance">{reklam.baslik}</span>
          <span className="text-sm leading-snug text-zinc-600">{reklam.metin}</span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-[#D63F00] group-hover:underline">{reklam.dugme} →</span>
      </span>
    </a>
  );
}
