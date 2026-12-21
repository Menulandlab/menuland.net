import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';

interface ReservationSectionProps {
  businessId: number;
}

/**
 * İşletme sayfasındaki rezervasyon bölümü. 21.12.2026'dan beri (k105, c133) form burada değil: düğme işletmenin
 * dört adımlı rezervasyon sayfasına (/business/<no>/rezervasyon) gider. O sayfada hesap açmadan da rezervasyon
 * yapılabilir; eskiden bu bölüm giriş istiyordu.
 */
export default function ReservationSection({ businessId }: ReservationSectionProps) {
  return (
    <section id="rezervasyon" aria-label="Rezervasyon" className="flex scroll-mt-24 flex-col gap-4 border-t-2 border-[#1C1917] pt-5">
      <div className="flex flex-col gap-2">
        <CizgiliEtiket kucuk>Rezervasyon</CizgiliEtiket>
        <h2 className="text-2xl font-black tracking-tight text-[#1C1917]">Masa ayırtın</h2>
      </div>
      <p className="text-sm leading-relaxed text-zinc-600">
        Bu işletme Menuland üzerinden rezervasyon talebi alıyor. Tarih, saat ve kişi sayısını seçin; talebiniz doğrudan
        işletmeye iletilir. Hesap açmanız gerekmez.
      </p>
      <Link
        href={`/business/${businessId}/rezervasyon`}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D63F00] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
      >
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        Rezervasyon yapın
      </Link>
    </section>
  );
}
