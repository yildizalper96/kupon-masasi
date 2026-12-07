// Yasal sayfalar (23 Kas 2026): /gizlilik/ ve /kosullar/ statik sayfalari. seo-pages.mjs ayni kabukla (sayfa()) uretir.
// TASLAKTIR: avukat kontrolunden gecmedi. Metni degistirince yalnizca bu dosyayi duzenle.
// ISLETEN bos ise metinde yalnizca "Simuleto" gecer; KVKK/GDPR icin veri sorumlusunun adi (kisi veya sirket) yazilmali.
export const ISLETEN = '';
export const ILETISIM = 'support@simuleto.com';
export const GUNCELLEME = '23 Kasım 2026';

const kim = () => ISLETEN ? `Simuleto (işleten: ${ISLETEN})` : 'Simuleto';
const mail = `<a href="mailto:${ILETISIM}">${ILETISIM}</a>`;

export const GIZLILIK = {
  yol: 'gizlilik',
  title: 'Gizlilik Politikası | Simuleto',
  desc: 'Simuleto hangi verileri toplar, nerede saklar, kimlerle paylaşır ve hesabınızı nasıl silersiniz.',
  body: () => `<h1>Gizlilik Politikası</h1><p class="alt">Son güncelleme: ${GUNCELLEME}</p>
<div class="kart"><p>Bu politika, ${kim()} web uygulamasını (simuleto.com) kullanırken hangi kişisel verilerin işlendiğini anlatır. Simuleto bir futbol analizi ve kupon simülatörüdür; bahis yaptırmaz, para kabul etmez ve ödeme bilgisi toplamaz.</p>
<p>Sorularınız ve talepleriniz için: ${mail}</p></div>

<div class="kart"><h2>1. Topladığımız veriler</h2><ul>
<li><b>Hesap açarsanız:</b> e-posta adresiniz, belirlediğiniz kullanıcı adı ve şifreniz (şifre yalnızca şifrelenmiş biçimde saklanır, biz göremeyiz). Google ile girerseniz Google'ın bize ilettiği ad, e-posta ve profil fotoğrafı bağlantısı.</li>
<li><b>Uygulama içi verileriniz:</b> kurduğunuz kupon simülasyonları, favori takımlarınız, takip ettiğiniz ligler ve tema tercihiniz.</li>
<li><b>Paylaştığınız kuponlar:</b> bir kuponu kodla paylaşırsanız, kuponun içeriği o kodu bilen herkes tarafından görülebilir.</li>
<li><b>Hesap açmazsanız:</b> kuponlarınız ve favorileriniz yalnızca kendi cihazınızda (tarayıcının yerel depolamasında) durur; bize gönderilmez.</li>
<li><b>Hata kayıtları:</b> uygulamada bir yazılım hatası oluşursa hatayı düzeltebilmek için hata metni, hatanın oluştuğu sayfa adresi ve tarayıcı türü kaydedilir. Bu kayıtlarda e-posta, kupon veya hesap bilgisi bulunmaz.</li>
</ul><p>Reklam, izleme ya da analitik çerezi kullanmıyoruz. Konum, rehber veya cihaz kimliği toplamıyoruz. Kaç kişinin hangi sayfaları ziyaret ettiğini toplu olarak görmek için çerez kullanmayan ve ziyaretçiyi tanımlamayan <b>Cloudflare Web Analytics</b> kullanılır.</p></div>

<div class="kart"><h2>2. Verileri neden kullanıyoruz</h2><ul>
<li>Hesabınızı oluşturmak, giriş yapmanızı sağlamak ve şifre sıfırlama gibi hesap e-postalarını göndermek.</li>
<li>Kuponlarınızı ve tercihlerinizi cihazlar arasında saklamak, kupon sonuçlarını işlemek.</li>
<li>Güvenliği sağlamak ve kötüye kullanımı önlemek.</li>
</ul><p>Verilerinizi satmıyoruz ve pazarlama amacıyla kimseyle paylaşmıyoruz.</p></div>

<div class="kart"><h2>3. Hizmet sağlayıcılar</h2><p>Uygulamanın çalışması için aşağıdaki hizmetler kullanılır. Bu hizmetler, isteğin doğası gereği IP adresinizi görebilir:</p><ul>
<li><b>Supabase</b>: hesap ve uygulama verilerinin saklandığı veritabanı ve giriş sistemi.</li>
<li><b>GitHub Pages</b>: sitenin barındırılması.</li>
<li><b>Cloudflare</b>: alan adı (DNS), gelen e-postaların yönlendirilmesi ve çerezsiz ziyaret istatistikleri (Web Analytics).</li>
<li><b>Resend</b>: hesap e-postalarının (doğrulama, şifre sıfırlama) gönderilmesi.</li>
<li><b>Google</b>: "Google ile giriş" (yalnızca seçerseniz) ve yazı tipleri (Google Fonts).</li>
<li><b>API-Sports</b>: takım logoları ve oyuncu fotoğrafları bu sağlayıcının sunucularından yüklenir.</li>
</ul><p>Bu sağlayıcıların sunucuları Türkiye dışında (ör. AB veya ABD) bulunabilir; verileriniz bu ülkelere aktarılabilir.</p></div>

<div class="kart"><h2>4. Cihazınızda sakladıklarımız</h2><p>Tarayıcının yerel depolamasında (localStorage) giriş oturumunuz, misafir kuponlarınız, favorileriniz, tema seçiminiz ve hızlı açılış için maç verisi önbelleği tutulur. Ayrıca uygulamanın çevrimdışı açılabilmesi için bir service worker önbelleği kullanılır. Bunlar takip amaçlı değildir; tarayıcı ayarlarından silebilirsiniz.</p></div>

<div class="kart"><h2>5. Saklama süresi ve hesabın silinmesi</h2><p>Hesap verileriniz hesabınızı silene kadar saklanır. Hesabınızı istediğiniz an <b>Profil &gt; Hesap &gt; Hesabı sil</b> yolundan silebilirsiniz; hesabınız, kuponlarınız, favorileriniz ve paylaştığınız kuponlar kalıcı olarak silinir. Silme işini yapamıyorsanız ${mail} adresine yazın.</p></div>

<div class="kart"><h2>6. Haklarınız</h2><p>Bulunduğunuz ülkenin mevzuatına göre (ör. Türkiye'de KVKK, AB'de GDPR) verilerinize erişme, düzeltilmesini, silinmesini ya da işlenmesinin sınırlandırılmasını isteme ve şikâyette bulunma haklarınız vardır. Taleplerinizi ${mail} adresine iletebilirsiniz; en geç 30 gün içinde yanıtlarız.</p></div>

<div class="kart"><h2>7. Yaş sınırı</h2><p>Simuleto 18 yaşından küçükler için değildir. 18 yaşından küçük birine ait bir hesap fark edersek sileriz.</p></div>

<div class="kart"><h2>8. Değişiklikler</h2><p>Bu politikayı güncelleyebiliriz. Önemli bir değişiklikte bu sayfadaki tarihi yenileriz ve gerekirse uygulama içinde duyururuz.</p></div>
<p><a href="/kosullar/">Kullanım Koşulları</a> · <a href="/">Simuleto'ya dön</a></p>`,
};

export const KOSULLAR = {
  yol: 'kosullar',
  title: 'Kullanım Koşulları | Simuleto',
  desc: 'Simuleto kullanım koşulları: simülatörün ne olduğu, ne olmadığı, yaş sınırı ve sorumluluk.',
  body: () => `<h1>Kullanım Koşulları</h1><p class="alt">Son güncelleme: ${GUNCELLEME}</p>
<div class="kart"><p>Simuleto'yu (simuleto.com) kullanarak bu koşulları kabul etmiş olursunuz. Kabul etmiyorsanız lütfen uygulamayı kullanmayın. İletişim: ${mail}</p></div>

<div class="kart"><h2>1. Simuleto nedir, ne değildir</h2><ul>
<li>Simuleto bir <b>futbol maç analizi ve kupon simülatörüdür</b>. Bahis yaptırmaz, para veya ödeme kabul etmez, kazanç ödemez.</li>
<li>Uygulamadaki "kupon", "miktar" ve "olası kazanç" ifadeleri tamamen sanaldır; gerçek bir bahis veya ödeme yoktur.</li>
<li>Herhangi bir bahis şirketinin tanıtımını yapmaz ve bahis şirketlerinin oranlarını göstermez.</li>
</ul></div>

<div class="kart"><h2>2. Tahminler ve oranlar</h2><ul>
<li>Olasılıklar geçmiş verilerden ve istatistiksel modellerden hesaplanan <b>tahminlerdir</b>; bir maçın sonucunu garanti etmez.</li>
<li>Gösterilen oranlar bir bahis sitesinin oranı değil, olasılıktan hesaplanan <b>adil oranlardır</b> (1 / olasılık).</li>
<li>Uygulamadaki hiçbir içerik bahis, yatırım veya finansal tavsiye değildir. <b>Hiçbir bahis risksiz değildir.</b> İçeriğe dayanarak verdiğiniz kararların sorumluluğu size aittir.</li>
</ul></div>

<div class="kart"><h2>3. Yaş sınırı ve sorumlu oyun</h2><p>Simuleto'yu yalnızca 18 yaşından büyükler kullanabilir. Kumar veya bahis alışkanlığınız sizi ya da çevrenizi olumsuz etkiliyorsa yardım alın: Türkiye'de Yeşilay Danışmanlık Merkezi (YEDAM) <b>115</b> numaralı hattı ücretsizdir.</p></div>

<div class="kart"><h2>4. Veri kaynakları ve doğruluğu</h2><p>Maç, kadro, sonuç, oran ve istatistik verileri <b>API-Football</b> (API-Sports) hizmetinden otomatik olarak alınır. Oyuncu piyasa değeri, boy, tercih edilen ayak ve sezon kadrosu gibi bilgiler <b>Transfermarkt</b> kaynaklı, herkese açık bir veri setinden derlenir. Simuleto bu kaynaklarla bağlantılı değildir ve onlar tarafından onaylanmamıştır.</p><p> Verilerin doğru ve güncel olması için çaba gösteririz, ancak gecikme, eksiklik veya hata olabilir. Bir veri yoksa uydurmayız, "veri yok" olarak gösteririz.</p></div>

<div class="kart"><h2>5. Hesabınız</h2><ul>
<li>Hesap bilgilerinizin güvenliğinden siz sorumlusunuz; şifrenizi kimseyle paylaşmayın.</li>
<li>Uygulamayı kötüye kullanmak (otomatik toplu istek, güvenlik açığı arama, başkasının hesabına erişmeye çalışmak, paylaşılan kuponlarda yasa dışı veya hakaret içeren içerik) yasaktır; bu durumda hesabı kapatabiliriz.</li>
<li>Hesabınızı istediğiniz an Profil &gt; Hesap &gt; Hesabı sil yolundan silebilirsiniz.</li>
</ul></div>

<div class="kart"><h2>6. Fikri mülkiyet</h2><p>Simuleto adı, tasarımı ve yazılımı ${kim()}'ya aittir. Takım adları, logolar ve oyuncu görselleri ilgili hak sahiplerine aittir ve yalnızca tanımlama amacıyla gösterilir.</p></div>

<div class="kart"><h2>7. Sorumluluğun sınırı</h2><p>Simuleto "olduğu gibi" sunulur; kesintisiz veya hatasız çalışacağı garanti edilmez. Yasaların izin verdiği ölçüde, uygulamanın kullanımından veya içeriğine dayanarak verilen kararlardan doğan zararlardan sorumlu değiliz.</p></div>

<div class="kart"><h2>8. Değişiklikler</h2><p>Bu koşulları güncelleyebiliriz. Güncel metin her zaman bu sayfadadır; değişiklikten sonra uygulamayı kullanmaya devam etmeniz yeni koşulları kabul ettiğiniz anlamına gelir.</p></div>
<p><a href="/gizlilik/">Gizlilik Politikası</a> · <a href="/">Simuleto'ya dön</a></p>`,
};

// Ingilizce karsiliklari (8 Ara 2026): /privacy/ ve /terms/. Turkce metin degisirse bunlari da guncelle.
const GUNCELLEME_EN = '23 November 2026';
const who = () => ISLETEN ? `Simuleto (operated by ${ISLETEN})` : 'Simuleto';

export const PRIVACY = {
  yol: 'privacy', lang: 'en',
  title: 'Privacy Policy | Simuleto',
  desc: 'What data Simuleto collects, where it is stored, who it is shared with and how to delete your account.',
  body: () => `<h1>Privacy Policy</h1><p class="alt">Last updated: ${GUNCELLEME_EN}</p>
<div class="kart"><p>This policy explains which personal data is processed when you use the ${who()} web app (simuleto.com). Simuleto is a football analysis and bet slip simulator; it does not take bets, does not accept money and does not collect payment details.</p>
<p>For questions and requests: ${mail}</p></div>

<div class="kart"><h2>1. Data we collect</h2><ul>
<li><b>If you create an account:</b> your email address, the username you choose and your password (the password is stored only in hashed form; we cannot see it). If you sign in with Google, the name, email and profile photo link that Google shares with us.</li>
<li><b>Your in-app data:</b> the slip simulations you build, your favourite teams, the leagues you follow and your theme preference.</li>
<li><b>Slips you share:</b> if you share a slip with a code, its contents can be seen by anyone who has that code.</li>
<li><b>If you do not create an account:</b> your slips and favourites stay only on your own device (in the browser's local storage) and are not sent to us.</li>
<li><b>Error logs:</b> if a software error occurs in the app, the error message, the page address where it occurred and the browser type are recorded so we can fix it. These logs contain no email, slip or account details.</li>
</ul><p>We do not use advertising, tracking or analytics cookies. We do not collect location, contacts or device identifiers. To see in aggregate how many people visit which pages, we use <b>Cloudflare Web Analytics</b>, which uses no cookies and does not identify visitors.</p></div>

<div class="kart"><h2>2. Why we use data</h2><ul>
<li>To create your account, let you sign in and send account emails such as password resets.</li>
<li>To keep your slips and preferences across devices and to settle slip results.</li>
<li>To keep the service secure and prevent abuse.</li>
</ul><p>We do not sell your data and do not share it with anyone for marketing.</p></div>

<div class="kart"><h2>3. Service providers</h2><p>The following services are used to run the app. By the nature of the request, these services may see your IP address:</p><ul>
<li><b>Supabase</b>: database and sign-in system where account and app data are stored.</li>
<li><b>GitHub Pages</b>: hosting of the site.</li>
<li><b>Cloudflare</b>: domain name (DNS), forwarding of incoming email and cookieless visit statistics (Web Analytics).</li>
<li><b>Resend</b>: sending account emails (verification, password reset).</li>
<li><b>Google</b>: "Sign in with Google" (only if you choose it) and fonts (Google Fonts).</li>
<li><b>API-Sports</b>: team logos and player photos are loaded from this provider's servers.</li>
</ul><p>These providers' servers may be located outside Türkiye (e.g. in the EU or the US); your data may be transferred to those countries.</p></div>

<div class="kart"><h2>4. What we store on your device</h2><p>The browser's local storage (localStorage) holds your sign-in session, guest slips, favourites, theme choice and a match data cache for fast loading. A service worker cache is also used so the app can open offline. None of this is used for tracking; you can delete it in your browser settings.</p></div>

<div class="kart"><h2>5. Retention and account deletion</h2><p>Your account data is kept until you delete your account. You can delete your account at any time via <b>Profile &gt; Account &gt; Delete account</b>; your account, slips, favourites and shared slips are permanently deleted. If you cannot delete it yourself, write to ${mail}.</p></div>

<div class="kart"><h2>6. Your rights</h2><p>Depending on the law of your country (e.g. KVKK in Türkiye, GDPR in the EU), you have the right to access your data, to request its correction, deletion or restriction of processing, and to lodge a complaint. You can send your requests to ${mail}; we reply within 30 days at the latest.</p></div>

<div class="kart"><h2>7. Age limit</h2><p>Simuleto is not for anyone under 18. If we become aware of an account belonging to someone under 18, we delete it.</p></div>

<div class="kart"><h2>8. Changes</h2><p>We may update this policy. For a significant change we update the date on this page and, if needed, announce it in the app.</p></div>
<p><a href="/terms/">Terms of Use</a> · <a href="/">Back to Simuleto</a></p>`,
};

export const TERMS = {
  yol: 'terms', lang: 'en',
  title: 'Terms of Use | Simuleto',
  desc: 'Simuleto terms of use: what the simulator is, what it is not, age limit and liability.',
  body: () => `<h1>Terms of Use</h1><p class="alt">Last updated: ${GUNCELLEME_EN}</p>
<div class="kart"><p>By using Simuleto (simuleto.com) you accept these terms. If you do not accept them, please do not use the app. Contact: ${mail}</p></div>

<div class="kart"><h2>1. What Simuleto is and is not</h2><ul>
<li>Simuleto is a <b>football match analysis and bet slip simulator</b>. It does not take bets, does not accept money or payments and pays no winnings.</li>
<li>The terms "slip", "stake" and "potential return" in the app are entirely virtual; there is no real bet or payment.</li>
<li>It does not promote any betting company and does not show betting companies' odds.</li>
</ul></div>

<div class="kart"><h2>2. Predictions and odds</h2><ul>
<li>Probabilities are <b>estimates</b> calculated from historical data and statistical models; they do not guarantee the result of a match.</li>
<li>The odds shown are not a betting site's odds but <b>fair odds</b> calculated from the probability (1 / probability).</li>
<li>Nothing in the app is betting, investment or financial advice. <b>No bet is risk-free.</b> You are responsible for decisions you make based on the content.</li>
</ul></div>

<div class="kart"><h2>3. Age limit and responsible gambling</h2><p>Simuleto may only be used by people over 18. If gambling or betting is harming you or those around you, get help: in Türkiye, the Yeşilay Counselling Centre (YEDAM) line <b>115</b> is free of charge. Elsewhere, contact your local gambling support service.</p></div>

<div class="kart"><h2>4. Data sources and accuracy</h2><p>Match, squad, result, odds and statistics data are retrieved automatically from the <b>API-Football</b> (API-Sports) service. Player information such as market value, height, preferred foot and season squad is compiled from a publicly available dataset sourced from <b>Transfermarkt</b>. Simuleto is not affiliated with or endorsed by these sources.</p><p>We make every effort to keep the data accurate and up to date, but there may be delays, gaps or errors. When data is missing we do not make it up; we show "no data".</p></div>

<div class="kart"><h2>5. Your account</h2><ul>
<li>You are responsible for the security of your account details; do not share your password with anyone.</li>
<li>Abusing the app (automated bulk requests, probing for security vulnerabilities, trying to access someone else's account, illegal or abusive content in shared slips) is prohibited; in that case we may close the account.</li>
<li>You can delete your account at any time via Profile &gt; Account &gt; Delete account.</li>
</ul></div>

<div class="kart"><h2>6. Intellectual property</h2><p>The Simuleto name, design and software belong to ${who()}. Team names, logos and player images belong to their respective rights holders and are shown for identification purposes only.</p></div>

<div class="kart"><h2>7. Limitation of liability</h2><p>Simuleto is provided "as is"; it is not guaranteed to work without interruption or errors. To the extent permitted by law, we are not liable for damages arising from use of the app or from decisions made based on its content.</p></div>

<div class="kart"><h2>8. Changes</h2><p>We may update these terms. The current text is always on this page; continuing to use the app after a change means you accept the new terms.</p></div>
<p><a href="/privacy/">Privacy Policy</a> · <a href="/">Back to Simuleto</a></p>`,
};
