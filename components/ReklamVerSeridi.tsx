import Link from 'next/link';

/** Satılmış reklam yokken liste içindeki yeri işletmelere tanıtan tek satırlık çağrı (k118). İl, sayfaya # ile taşınır. */
export default function ReklamVerSeridi({ sehirAdi, il }: { sehirAdi: string; il: number }) {
  return (
    <p className="border-y border-orange-100 py-3 text-sm text-zinc-600">
      İşletmeniz {sehirAdi} listesinde burada görünebilir.{' '}
      <Link href={`/menulandda-reklam#il-${il}`} className="font-semibold text-[#D63F00] hover:underline">
        Reklam verin
      </Link>
    </p>
  );
}
