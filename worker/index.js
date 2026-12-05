// USAFL Umpires: the Cloudflare Worker behind usaflumpires.com.
// Static files (the hub, /nationals/, images, video) are served straight from the repository by
// Cloudflare's asset hosting; this script only runs for the scheduled job below and for requests
// that don't match a file (which get the normal 404).
//
// Keep-alive: Supabase pauses free projects after about a week without activity. Twice a day this
// makes a small real database read plus an auth health check, using the public (publishable) key,
// so the project never looks idle. Results show in the Worker's logs in the Cloudflare dashboard.
const SUPABASE_URL = "https://lsdmvfsxvvohmfnanvcn.supabase.co";
const SUPABASE_KEY = "sb_publishable_XUtCxEy5YmdO2Ssc_WUF6A_mf0TqZUp"; // public by design

async function keepSupabaseAwake() {
  const headers = { apikey: SUPABASE_KEY };
  const checks = [
    ["database", `${SUPABASE_URL}/rest/v1/announcements?select=id&limit=1`],
    ["auth", `${SUPABASE_URL}/auth/v1/health`],
  ];
  const results = await Promise.all(checks.map(async ([name, url]) => {
    try {
      const res = await fetch(url, { headers, cf: { cacheTtl: 0 } });
      return `${name} ${res.status}`;
    } catch (err) {
      return `${name} failed: ${err.message}`;
    }
  }));
  const ok = results.every((r) => / 200$/.test(r));
  (ok ? console.log : console.error)(`Supabase keep-alive: ${results.join(", ")}`);
  if (!ok) throw new Error("Supabase keep-alive failed: " + results.join(", "));
}

export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(keepSupabaseAwake());
  },
};
