/**
 * Uygulamanın iki gerçek ekranı, hafif eğik iki telefonda ve arkalarında yumuşak şeftali ışıkla (5.12.2026).
 *
 * Ekranlar kurumsal sitedeki uygulama ekran görüntüleridir (Gel-Al sepeti ve PuanLand), 600 piksel genişlikte WebP.
 * Telefonlar bulundukları alanın altından taşar; alanı kesen öğe (overflow-hidden) taşan kısmı gizler. Çerçeve
 * açık renktir: Menuland görsellerinde koyu zemin kullanılmaz.
 */
export default function Telefonlar() {
  return (
    <div className="relative mx-auto h-full w-full max-w-[600px]">
      <div aria-hidden="true" className="absolute left-1/2 top-[14%] h-[72%] w-[82%] -translate-x-1/2 rounded-full bg-[#FDCEAC] blur-3xl" />
      <Telefon
        src="/images/ana-sayfa/uygulama-gel-al.webp"
        alt="Menuland uygulamasında Gel-Al sipariş sepeti"
        className="absolute left-[2%] top-[13%] w-[46%] -rotate-[7deg]"
      />
      <Telefon
        src="/images/ana-sayfa/uygulama-puanland.webp"
        alt="Menuland uygulamasında PuanLand puan ekranı"
        className="absolute right-[3%] top-[3%] w-[52%] rotate-[5deg]"
      />
    </div>
  );
}

function Telefon({ src, alt, className }: { src: string; alt: string; className: string }) {
  return (
    <div
      className={`rounded-[2.1rem] bg-white p-[3.5%] shadow-[0_40px_80px_-30px_rgba(120,40,0,0.45)] ring-1 ring-[#1C1917]/10 ${className}`}
    >
      <img
        src={src}
        alt={alt}
        width={600}
        height={1299}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full rounded-[1.75rem]"
      />
    </div>
  );
}
