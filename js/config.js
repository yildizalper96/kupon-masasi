/* Supabase baglanti bilgisi. Bos birakilirsa uygulama misafir modunda calisir (kuponlar yalnizca bu cihazda).
 * url:     https://<proje-kodu>.supabase.co
 * anonKey: "anon" (eski) veya "publishable" (yeni, sb_publishable_...) anahtar. Bu anahtar HERKESE ACIK olacak sekilde
 *          tasarlanmistir; veriyi satir bazli guvenlik (RLS) korur. ASLA "service_role" / "secret" anahtarini buraya yazma. */
window.KM_SUPABASE = { url: 'https://rrlmrwmhexwrujlweubh.supabase.co', anonKey: 'sb_publishable_GTYmcBeBmG-PgSx6nO49CQ_RRdZ8V9u', googleClientId: '588679714751-1eukpq8uekf6jbcqakbp4ob7grlfc0la.apps.googleusercontent.com', providers: ['x'] /* facebook: Meta App Review onayından sonra ekle */ };
/* IP ulkesine gore varsayilan dil (7 Ara 2026): Cloudflare Worker /ulke adresi (tools/cloudflare-tetik.js). Bossa cihaz saat dilimi kullanilir. */
window.KM_GEO_URL = 'https://simuleto-tetik.yildizalper96.workers.dev/ulke';
