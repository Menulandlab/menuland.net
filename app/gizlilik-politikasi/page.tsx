import Link from 'next/link';
import { ArrowLeft, FileKey } from 'lucide-react';

export const metadata = {
  title: 'Gizlilik Politikası',
  description: 'Menuland web sitesi ve mobil uygulamasında hangi verilerin neden işlendiği, çerezler ve haklarınız.',
  alternates: { canonical: '/gizlilik-politikasi' },
};

export default function PrivacyPage() {
  return (
    <div className="flex flex-col gap-8 py-4 max-w-4xl mx-auto">
      <div>
        <Link href="/" className="text-sm font-semibold text-[#FF4D00] flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Ana Sayfaya Dön
        </Link>
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-black text-zinc-900 tracking-tight flex items-center gap-2">
          <FileKey className="h-8 w-8 text-[#FF4D00]" /> Gizlilik Politikası
        </h1>
        <p className="text-sm text-zinc-500">Verilerinizin nasıl korunduğunu ve işlendiğini şeffaflıkla açıklıyoruz.</p>
      </div>

      <article className="prose prose-zinc max-w-none bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 flex flex-col gap-6 text-zinc-700 leading-relaxed text-sm">
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">1. Veri Gizliliği Taahhüdümüz</h2>
          <p>
            MLD Yazılım ("Menuland") olarak, platformumuzu ziyaret eden tüm kullanıcıların kişisel gizlilik haklarına azami saygı gösteriyor ve bu hakları hukuki güvence altına alıyoruz. Web sitemizi ziyaretiniz sırasında veya mobil uygulamamızı kullanımınızda paylaştığınız tüm kişisel veriler, en yüksek uluslararası güvenlik standartlarına sahip sunucularda depolanmakta ve yetkisiz erişimlere karşı şifrelenmektedir.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">2. Hangi Verileri Topluyoruz ve Neden?</h2>
          <p>
            Deneyiminizi özelleştirmek amacıyla aşağıdaki sınırlı verileri topluyoruz:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Konum Bilgisi:</strong> Size en yakın restoranları, popüler mekanları ve kültürel etkinlikleri gösterebilmemiz için konum seçiminize (şehir/ilçe) izin vermeniz halinde lokasyon verileriniz işlenir.</li>
            <li><strong>Web Sitesinde &quot;Yakınımdaki Mekânlar&quot;:</strong> Bu özellik yalnızca ilgili düğmeye bastığınızda ve tarayıcınız sorduğunda izin verirseniz konumunuzu kullanır. Tam konumunuz tarayıcınızda kalır; en yakın işletmeleri bulmak için sunucumuza yalnızca yaklaşık bölgeniz (yaklaşık 1 km&apos;ye yuvarlanmış koordinat) gönderilir. Konumunuz hesabınızla eşleştirilmez ve bu amaçla saklanmaz. İzni istediğiniz zaman tarayıcı ayarlarınızdan geri alabilirsiniz.</li>
            <li><strong>Çerezler (Cookies):</strong> Dil seçiminiz, konum tercihiniz ve tarayıcı oturumlarınızın stabil çalışması için temel çerezler kullanılır.</li>
            <li><strong>Kullanım Analitiği:</strong> Yalnızca çerez tercihlerinden onay vermeniz hâlinde, sitenin nasıl kullanıldığını anlamak için Google Analytics ile sayfa ziyaret istatistikleri toplanır.</li>
            <li><strong>Reklam:</strong> Yalnızca çerez tercihlerinden onay vermeniz hâlinde, Yandex Reklam Ağı reklamları gösterilir. Ayrıntılar 4. bölümdedir.</li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">3. Üçüncü Şahıslarla Paylaşım Yasağı</h2>
          <p className="font-bold text-zinc-900 border-l-4 border-emerald-500 pl-4 py-1 bg-emerald-50/50 rounded-r-xl">
            MLD Yazılım, kullanıcılarının doğrudan kişisel kimlik bilgilerini (ad, soyad, telefon vb.) hiçbir koşul altında veri simsarları veya yetkisiz üçüncü şahıslarla satmaz, kiralamaz veya ticari amaçla paylaşmaz. Verileriniz yalnızca yasal mercilerin resmi kararları doğrultusunda mevzuat sınırları dahilinde paylaşılabilir.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">4. Reklamlar (Yandex Reklam Ağı) ve Reklam Çerezleri</h2>
          <p>
            Web sitemizde reklam göstermek için Yandex&apos;in reklam hizmeti <strong>Yandex Reklam Ağı</strong>&apos;nı (Yandex Advertising Network) kullanıyoruz. Bu kapsamda:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              Yandex ve reklam iş ortakları, size ilginizi çekebilecek reklamlar göstermek, reklamların kaç kez gösterildiğini ve tıklandığını ölçmek ve aynı reklamın tekrar tekrar gösterilmesini sınırlamak için çerez ve benzeri tanımlayıcılar kullanır. Bunun için sitemize ve internetteki başka sitelere daha önce yaptığınız ziyaretlerden yararlanılabilir.
            </li>
            <li>
              Yandex&apos;in bu bilgileri nasıl işlediği{' '}
              <a href="https://yandex.com.tr/legal/confidential" target="_blank" rel="noopener noreferrer" className="text-[#FF4D00] font-semibold underline">Yandex Gizlilik Politikası</a>
              &apos;nda anlatılır. Reklam çerezleriyle toplanan bilgiler Yandex&apos;in yurt dışındaki sunucularında işlenebilir.
            </li>
            <li>
              İlgi alanınıza göre reklam gösterilmesini Yandex&apos;in reklam ayarlarından kapatabilirsiniz. Üçüncü taraf çerezlerini tarayıcınızın ayarlarından da engelleyebilir ya da silebilirsiniz.
            </li>
            <li>
              Reklamlar sayfada &ldquo;Reklam&rdquo; etiketiyle gösterilir. Reklamlar Menuland&apos;in önerisi değildir; reklamı veren işletmeyi ya da ürünü Menuland seçmez.
            </li>
            <li>
              Reklam çerezleri yalnızca onay vermeniz hâlinde kullanılır. Onay vermezseniz Yandex&apos;in reklam betiği sayfaya yüklenmez ve sitede reklam gösterilmez. Tercihinizi sayfanın altındaki <strong>Çerez Tercihleri</strong> bağlantısından istediğiniz zaman değiştirebilirsiniz.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">5. Veri Güvenliği ve Altyapı</h2>
          <p>
            Sistemlerimiz, veri sızıntılarını ve yetkisiz müdahaleleri önlemek amacıyla güvenlik duvarları (firewalls), SSL/TLS şifreleme protokolleri ve düzenli güvenlik denetimleri ile korunmaktadır. Ziyaretçi güvenliği bizim için en üst düzey yasal önceliktir.
          </p>
        </section>
      </article>
    </div>
  );
}
