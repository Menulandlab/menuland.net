import type { ReactNode } from 'react';

/**
 * İnce turuncu çizgiyle başlayan, harf aralıklı küçük etiket (5.12.2026, blog tasarımı).
 * Kurucunun beğendiği düzende hap biçimli etiket yerine bu kullanılır. Turuncu (#FF4D00) açık zeminde küçük yazı için
 * yeterli karşıtlık vermediğinden yazı koyu turuncudur (#AD3300); çizgi yalnızca süstür.
 */
export default function CizgiliEtiket({
  children,
  kucuk = false,
  className = '',
}: {
  children: ReactNode;
  kucuk?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-bold uppercase text-[#AD3300] ${
        kucuk ? 'text-[10px] tracking-[0.16em]' : 'text-[11px] tracking-[0.2em]'
      } ${className}`}
    >
      <span aria-hidden="true" className={`h-px shrink-0 bg-[#FF4D00] ${kucuk ? 'w-4' : 'w-6'}`} />
      {children}
    </span>
  );
}
