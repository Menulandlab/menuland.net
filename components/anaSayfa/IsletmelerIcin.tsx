import { ArrowRight } from 'lucide-react';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import { KURUMSAL_URL, whatsappBaglantisi } from '@/lib/site';

/**
 * İşletme sahiplerine kısa davet (5.12.2026). Başlık, sahadaki teklif kağıdıyla aynıdır. Maddeler doğrulanmış teklif
 * bilgileridir: QR menü altı dilde açılır (Türkçe, İngilizce, Almanca, Fransızca, Rusça, Arapça), menü uygulamada
 * ve menuland.net'te de yayınlanır, menü girişi şu an ücretsizdir. WhatsApp mesajı WEB-ANASAYFA koduyla gelir;
 * böylece mesajın ana sayfadan geldiği anlaşılır.
 */
const MADDELER = [
  {
    baslik: 'Altı dilde QR menü',
    metin: 'Menünüz Türkçe, İngilizce, Almanca, Fransızca, Rusça ve Arapça açılır.',
  },
  {
    baslik: 'Uygulamada ve sitede yayın',
    metin: "Menünüz Menuland uygulamasında ve menuland.net'te de görünür.",
  },
  {
    baslik: 'Menü girişi şu an ücretsiz',
    metin: 'Menünüzü bize gönderin, sisteme biz girelim.',
  },
];

export default function IsletmelerIcin() {
  return (
    <section aria-labelledby="isletmeler-baslik" className="grid gap-8 border-t border-zinc-200 pt-10 lg:grid-cols-12 lg:gap-12">
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
        <CizgiliEtiket>İşletmeler için</CizgiliEtiket>
        <h2
          id="isletmeler-baslik"
          className="text-3xl font-black leading-[1.05] tracking-tight text-[#1C1917] sm:text-4xl"
        >
          Menünüz masada, işletmeniz cepte.
        </h2>
        <p className="max-w-md text-base leading-relaxed text-zinc-600">
          Menuland; QR menünüzü, uygulamadaki ve menuland.net&apos;teki işletme sayfanızı ve Gel-Al siparişlerinizi
          tek panelden yönetmenizi sağlar.
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
        <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
          {MADDELER.map((madde) => (
            <li key={madde.baslik} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-6">
              <h3 className="text-base font-extrabold text-[#1C1917] sm:w-64 sm:shrink-0">{madde.baslik}</h3>
              <p className="text-sm leading-relaxed text-zinc-600">{madde.metin}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <a
            href={whatsappBaglantisi("Merhaba, işletmemi Menuland'e eklemek istiyorum.", 'WEB-ANASAYFA')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#D63F00] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
          >
            WhatsApp&apos;tan yazın <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href={KURUMSAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-bold text-[#1C1917] underline decoration-[#FDCEAC] decoration-2 underline-offset-[6px] transition-colors hover:text-[#D63F00] hover:decoration-[#FF4D00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
          >
            Paketleri ve ayrıntıları görün
          </a>
        </div>
      </div>
    </section>
  );
}
