import Link from 'next/link';
import { ArrowLeft, Landmark } from 'lucide-react';

export const metadata = {
  title: 'KVKK Aydınlatma Metni',
  description: 'Kişisel verilerin korunması kanunu kapsamında Menuland aydınlatma metni.',
  alternates: { canonical: '/kvkk' },
};

export default function KvkkPage() {
  return (
    <div className="flex flex-col gap-8 py-4 max-w-4xl mx-auto">
      <div>
        <Link href="/" className="text-sm font-semibold text-[#FF4D00] flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Ana Sayfaya Dön
        </Link>
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-black text-zinc-900 tracking-tight flex items-center gap-2">
          <Landmark className="h-8 w-8 text-[#FF4D00]" /> KVKK Aydınlatma Metni
        </h1>
        <p className="text-sm text-zinc-500">6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamındaki haklarınız ve bilgilendirmeler.</p>
      </div>

      <article className="prose prose-zinc max-w-none bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 flex flex-col gap-6 text-zinc-700 leading-relaxed text-sm">
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">1. Veri Sorumlusu</h2>
          <p>
            6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, Menuland platformu bünyesindeki kişisel verileriniz, veri sorumlusu sıfatıyla MLD Yazılım tarafından aşağıda açıklanan kapsamda işlenecektir.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">2. Kişisel Verilerin İşlenme Amacı ve Hukuki Sebepleri</h2>
          <p>
            Toplanan kişisel verileriniz (seçilen şehir/ilçe konumu, cihaz IP adresi ve kullanım analiz verileri);
          </p>
          <ul className="list-style-decimal pl-5 space-y-1.5 list-decimal">
            <li>Platformumuzda konumunuza en uygun restoran menülerini ve yakın çevredeki kültürel etkinlikleri size listeleyebilmek,</li>
            <li>Hizmet kalitemizi artırmak ve kullanıcı deneyimini optimize etmek,</li>
            <li>Bilgi güvenliği süreçlerinin yürütülmesi ve yasal mevzuattan kaynaklanan yükümlülüklerin yerine getirilmesi</li>
          </ul>
          <p>amacıyla, KVKK'nın 5. ve 6. maddelerinde belirtilen kişisel veri işleme şartları ve amaçları dahilinde hukuka uygun olarak işlenmektedir.</p>
          <p>
            Menuland hesabı oluşturursanız adınız soyadınız, e-posta adresiniz, kullanıcı adınız ve şifrenizin geri çevrilemez özeti; işletmelere yorum yazarsanız verdiğiniz puan, yorumunuz ve yorumun tarihi, hesabınızı yönetmek ve yorum hizmetini sunmak amacıyla KVKK'nın 5. maddesinde yer alan sözleşmenin kurulması ve ifası şartına dayanılarak işlenir. Yorumlarınız kullanıcı adınızla birlikte web sitesinde ve mobil uygulamada herkese açık yayımlanır. Kampanya ve duyuru e-postaları yalnızca bu iletiler için izin verdiyseniz gönderilir.
          </p>
        </section>

        {/* Rezervasyon bölümü ve alerji açık rıza metni: k105, c135 (21.12.2026). Rezervasyon sayfası bu iki bölüme bağlantı verir. */}
        <section id="rezervasyon" className="flex scroll-mt-24 flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">3. Rezervasyon Talepleri</h2>
          <p>
            Web sitesinde ya da mobil uygulamada bir işletmeye rezervasyon talebi gönderdiğinizde şu bilgiler işlenir: adınız ve soyadınız, telefon numaranız, hesabınız olmadan talep gönderiyorsanız e-posta adresiniz, seçtiğiniz tarih, saat, kişi sayısı ve alan, işaretlediğiniz özel gün, fatura isteyip istemediğiniz, yazdığınız not ve işletmenin kurallarını onayladığınız zaman. Alerji ya da beslenme bilgisi yalnızca açık rızanızla işlenir (bkz. 4. bölüm).
          </p>
          <p>
            Bu bilgiler talebinizi seçtiğiniz işletmeye iletmek, işletmenin talebi değerlendirmesini sağlamak ve talebinizin durumunu size bildirmek amacıyla KVKK&apos;nın 5. maddesinin 2. fıkrasının (c) bendinde yer alan sözleşmenin kurulması ve ifası şartına dayanılarak işlenir. Aynı telefon numarası ya da e-posta adresiyle gönderilen talep sayısı, sahte ve tekrarlanan talepleri önlemek amacıyla aynı maddenin (f) bendindeki meşru menfaat şartına dayanılarak kontrol edilir. Rezervasyon talepleri için IP adresiniz kaydedilmez.
          </p>
          <p>
            Talebiniz, rezervasyonu değerlendirecek olan işletmeye iletilir. Hesabınız olmadan talep gönderdiyseniz onay, ret ya da iptal bilgisi e-posta adresinize gönderilir; bu e-postalar yurt dışında sunucuları bulunan e-posta gönderim hizmeti sağlayıcımız aracılığıyla iletilir ve e-postalarda alerji bilgisine ya da notunuza yer verilmez. Hesabınızla gönderdiğiniz talepler hesabınızda görünür; mobil uygulamada bildirim izni verdiyseniz onay, ret ya da iptal bilgisi, yurt dışında sunucuları bulunan uygulama bildirimi hizmeti sağlayıcısı aracılığıyla bildirim olarak da gönderilir. Bildirimde yalnızca işletmenin adı, rezervasyonun tarihi, saati ve kişi sayısı, ret durumunda da işletmenin kısa notu yer alır.
          </p>
          <p>
            Bazı işletmeler talepleri WhatsApp&apos;tan yanıtlar. Bu işletmelerde formu tamamladığınızda kendi WhatsApp uygulamanız hazır bir mesajla açılır; mesajı göndermek size bağlıdır ve mesajı Menuland değil siz gönderirsiniz. Mesajda adınız, tarih, saat, kişi sayısı, varsa seçtiğiniz alan, özel gün, fatura isteğiniz ve notunuz yer alır. İşletmeyle WhatsApp üzerinden yazışmanız Menuland tarafından görülmez ve saklanmaz; bu yazışmaya WhatsApp&apos;ın kendi koşulları uygulanır.
          </p>
          <p>
            Rezervasyon kaydı, işletmenin rezervasyon geçmişi ve olası uyuşmazlıkların çözümü için saklanır. Kayıttaki adınız, telefon numaranız, e-posta adresiniz ve notlar rezervasyon saatinden 24 ay sonra kendiliğinden anonim hâle getirilir; tarih, saat, kişi sayısı gibi kimliğinizi belirlemeyen bilgiler istatistik için kalır. Alerji ve beslenme bilgisi rezervasyon saatinden 30 gün sonra kendiliğinden silinir.
          </p>
        </section>

        <section id="alerji-acik-riza" className="flex scroll-mt-24 flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">4. Alerji ve Beslenme Bilgisi İçin Açık Rıza Metni</h2>
          <p>
            Rezervasyon formunda alerjiniz ya da özel beslenme ihtiyacınız olduğunu belirtip açıklama yazarsanız bu bilgi KVKK&apos;nın 6. maddesinde sayılan sağlık verisi niteliği taşıyabilir. Bu bilgi yalnızca formdaki açık rıza kutusunu ayrıca işaretlemeniz hâlinde, KVKK&apos;nın 6. maddesinin 2. fıkrası uyarınca açık rızanıza dayanılarak işlenir.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Bilgi yalnızca rezervasyonunuzun hazırlanması amacıyla, rezervasyon yaptığınız işletmeyle paylaşılır.</li>
            <li>Menuland&apos;de bu bilgiyi yalnızca o işletme ve Menuland&apos;in yetkili yöneticileri görebilir; bilgi e-postalara, bildirimlere ve istatistiklere girmez.</li>
            <li>Bilgi, rezervasyon saatinden 30 gün sonra kendiliğinden silinir.</li>
            <li>Açık rıza vermek isteğe bağlıdır. Vermezseniz rezervasyon talebinizi yine gönderebilir, alerjinizi işletmeye doğrudan bildirebilirsiniz.</li>
            <li>Rızanızı dilediğiniz zaman geri alabilirsiniz; geri aldığınızda bilgi silinir. Bunun için destek@menuland.net adresine yazabilirsiniz.</li>
          </ul>
          <p>Rezervasyon formundaki açık rıza kutusunu işaretlediğinizde bu metni okuduğunuzu ve yazdığınız bilginin yukarıdaki şekilde işlenmesine açık rıza verdiğinizi beyan etmiş olursunuz.</p>
        </section>

        <section id="reklam-talebi" className="flex scroll-mt-24 flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">5. Reklam Talebi, Reklam Hesabı ve Reklam Ölçümü</h2>
          <p>
            &quot;Reklam verin&quot; sayfasındaki formda yazdığınız firma adı, ad soyad, telefon numarası, e-posta adresi ve not, talebinizi yanıtlamak ve reklam sözleşmesini kurmak için işlenir; başka bir amaçla kullanılmaz. Reklam yayınlanmazsa iletişim bilgileriniz talebinizden 12 ay sonra silinir. Reklam yayınlanırsa ödeme ve fatura kayıtları yasal süre boyunca saklanır.
          </p>
          <p>
            Firmanız için reklam hesabı açarsanız e-posta adresiniz giriş için; firma adı, yetkilinin adı soyadı ve cep telefonu reklamı yönetmek için; fatura unvanı, vergi ya da TC kimlik numarası, vergi dairesi ve adres ödeme ve fatura için işlenir. Ödeme sırasında bu bilgiler ödeme kuruluşu iyzico&apos;ya aktarılır; kart bilgileriniz bize ulaşmaz. Giriş kodu e-postaları yurt dışında sunucuları bulunan bir e-posta hizmetiyle gönderilir. Hiç reklam yayınlamamış bir hesap, 12 ay kullanılmazsa silinir.
          </p>
          <p>
            Sitede sattığımız reklamların kaç kez görüldüğünü ve tıklandığını yalnızca gün başına sayı olarak tutarız. Bu ölçümde çerez kullanılmaz; IP adresiniz, cihazınız ya da kim olduğunuz kaydedilmez.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">6. İşlenen Kişisel Verilerin Aktarılması</h2>
          <p>
            Rezervasyon bilgileriniz 3. bölümde açıklandığı şekilde talebinizi gönderdiğiniz işletmeye iletilir. Bunun dışında kişisel verileriniz üçüncü tarafların ticari çıkarları için aktarılmaz; yalnızca yasal yükümlülüklerimizin yerine getirilmesi amacıyla, yetkili kamu kurum ve kuruluşları ile yargı mercilerine talepleri doğrultusunda KVKK kanuni sınırları çerçevesinde aktarılabilir.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-zinc-950 border-b border-gray-100 pb-2">7. Veri Sahibi Olarak Haklarınız (Madde 11)</h2>
          <p>
            KVKK'nın 11. maddesi kapsamında, dilediğiniz zaman veri sorumlusuna başvurarak kişisel verilerinizin;
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>İşlenip işlenmediğini öğrenme ve işlenmişse buna ilişkin bilgi talep etme,</li>
            <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
            <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
            <li>Eksik veya yanlış işlenmiş olması hâlinde bunların düzeltilmesini isteme,</li>
            <li>Kanunun 7. maddesinde öngörülen şartlar çerçevesinde kişisel verilerin silinmesini veya yok edilmesini isteme,</li>
            <li>İşlenen verilerin münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle kişinin kendisi aleyhine bir sonucun ortaya çıkmasına itiraz etme</li>
          </ul>
          <p>haklarına sahipsiniz. Başvurularınızı yasal iletişim kanallarımız üzerinden yazılı olarak tarafımıza iletebilirsiniz.</p>
        </section>
      </article>
    </div>
  );
}
