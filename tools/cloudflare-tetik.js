// Cloudflare Worker "simuleto-tetik" (26 Kas 2026): 5 dk'da bir GitHub'daki bulut veri cekimini (bulut-veri.yml) baslatir.
// Kurulum: Cloudflare > Workers > simuleto-tetik > Edit code: bu kod; Settings > Trigger events > Cron "*/5 * * * *";
// Settings > Variables and Secrets > Secret "GH_TOKEN" (GitHub fine-grained token: yalnizca kupon-masasi deposu, Actions: Read and write).
// Anahtar bu dosyaya YAZILMAZ. Herkese acik adres (workers.dev) tetiklemez, yalnizca durum yazar (kotuye kullanim olmasin).
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(tetikle(env).then(s => console.log(s)));
  },
  async fetch(request) {
    // /ulke (7 Ara 2026): ziyaretcinin IP ulkesi (Cloudflare request.cf.country), sitenin varsayilan dili icin. IP saklanmaz.
    if (new URL(request.url).pathname === '/ulke') {
      return new Response(JSON.stringify({ c: (request.cf && request.cf.country) || '' }), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
    }
    return new Response('simuleto-tetik: zamanlayici 5 dk', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};

async function tetikle(env) {
  const r = await fetch('https://api.github.com/repos/yildizalper96/kupon-masasi/actions/workflows/bulut-veri.yml/dispatches', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.GH_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'simuleto-tetik',
    },
    body: JSON.stringify({ ref: 'main', inputs: { mode: 'tetik' } }),
  });
  return r.status === 204 ? 'tetiklendi' : 'hata ' + r.status + ': ' + (await r.text()).slice(0, 200);
}
