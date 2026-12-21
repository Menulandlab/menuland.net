import type { Metadata } from 'next';
import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, MapPin } from 'lucide-react';
import { extractIdFromSlug, getBusinessUrl } from '@/lib/utils';
import { isletmeKaydiniGetir } from '@/lib/isletmeKaydi';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import RezervasyonSihirbazi from '@/components/rezervasyon/RezervasyonSihirbazi';

/**
 * İşletmenin paylaşılabilir rezervasyon sayfası (k105, c133, 21.12.2026): /business/<no>/rezervasyon.
 * İşletmeler bu adresi Instagram ve Google profillerine koyar; ziyaretçi hesap açmadan rezervasyon yapabilir.
 * Sayfanın kendisi (işletme adı, fotoğraf) işletme sayfasıyla aynı önbellek kuralıyla bir gün saklanır; takvim, saatler
 * ve müsaitlik tarayıcıda her açılışta API'den canlı okunur. Arama motorlarına kapalıdır (karar 8).
 */

export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{ id: string }>;
}

const getBusinessData = cache(async (id: string) => isletmeKaydiniGetir(id));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const business = await getBusinessData(extractIdFromSlug(id));
  const baslik = business ? `${business.name} rezervasyon` : 'Rezervasyon';
  return {
    title: baslik,
    description: business
      ? `${business.name} için tarih, saat ve kişi sayısı seçerek Menuland üzerinden rezervasyon talebi gönderin.`
      : 'Menuland üzerinden rezervasyon talebi.',
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function RezervasyonSayfasi({ params }: PageProps) {
  const { id: urlParam } = await params;
  const business = await getBusinessData(extractIdFromSlug(urlParam));
  if (!business) {
    notFound();
  }

  const isletmeYolu = getBusinessUrl(business);
  const gorsel: string | null = [business.image_url_1, business.image_url_medium, business.image_url].find(
    (adres: unknown): adres is string => typeof adres === 'string' && /^https?:\/\//i.test(adres),
  ) ?? null;
  const adres = String(business.adres || business.address || '').trim();
  const telefon = String(business.phone || '').trim() || null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <Link href={isletmeYolu} className="inline-flex items-center gap-1 self-start text-sm font-bold text-zinc-500 transition-colors hover:text-[#1C1917]">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> İşletme sayfası
      </Link>

      <header className="flex items-center gap-4">
        {gorsel && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={gorsel} alt="" width={72} height={72} className="h-16 w-16 shrink-0 rounded-2xl object-cover sm:h-[72px] sm:w-[72px]" />
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <CizgiliEtiket kucuk>Rezervasyon</CizgiliEtiket>
          <h1 className="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl">{business.name}</h1>
          {adres && (
            <p className="flex items-start gap-1 text-sm text-zinc-500">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="line-clamp-2">{adres}</span>
            </p>
          )}
        </div>
      </header>

      <RezervasyonSihirbazi
        isletmeNo={Number(business.id)}
        isletmeAdi={String(business.name)}
        isletmeYolu={isletmeYolu}
        yedekTelefon={telefon}
      />

    </div>
  );
}
