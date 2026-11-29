// Secure TMDB proxy: the API key lives only in Netlify env vars, never in browser code.
const OK = /^\/(trending\/movie\/(day|week)|movie\/(popular|top_rated|upcoming|now_playing)|discover\/movie|search\/movie|genre\/movie\/list|movie\/\d+(\/similar)?)$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
export default async (req) => {
  const u = new URL(req.url); const path = u.searchParams.get('path') || '';
  if (!OK.test(path)) return json({ error: 'bad_path' }, 400);
  const key = process.env.TMDB_API_KEY;
  if (!key) return json({ error: 'missing_key' }, 500);
  const q = new URLSearchParams(u.searchParams); q.delete('path');
  const headers = {}; if (key.length > 40) headers.Authorization = 'Bearer ' + key; else q.set('api_key', key);
  try {
    const r = await fetch('https://api.themoviedb.org/3' + path + '?' + q, { headers });
    return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json', ...(r.ok ? { 'cache-control': 'public, max-age=300' } : {}) } });
  } catch { return json({ error: 'upstream' }, 502); }
};
