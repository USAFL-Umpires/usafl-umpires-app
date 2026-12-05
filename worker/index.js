// USAFL Umpires: the Cloudflare Worker behind usaflumpires.com.
// Static files (the hub, /nationals/, images, video) are served straight from the repository by
// Cloudflare's asset hosting; this script only runs for the scheduled job below and for requests
// that don't match a file (which get the normal 404).
//
// Keep-alive: Supabase pauses free projects after about a week without activity. Twice a day this
// makes a small real database read plus an auth health check, using the public (publishable) key,
// so the project never looks idle. Results show in the Worker's logs in the Cloudflare dashboard.
//
// Alerts: if a check fails, an email goes out through Resend (the same service that sends the hub's
// sign-in emails). The repository is public, so nothing private lives here. These are Worker secrets,
// set in the Cloudflare dashboard (Worker > Settings > Variables and Secrets, type "Secret"):
//   RESEND_API_KEY      a Resend API key with "Sending access"
//   ALERT_EMAIL         where alerts go (comma-separate several addresses)
//   ALERT_TEST_TOKEN    optional; enables /__alert-test?token=... to send a test alert. Delete it after testing.
const SUPABASE_URL = "https://lsdmvfsxvvohmfnanvcn.supabase.co";
const SUPABASE_KEY = "sb_publishable_XUtCxEy5YmdO2Ssc_WUF6A_mf0TqZUp"; // public by design
const ALERT_FROM = "USAFL Umpires Hub <alerts@usaflumpires.com>";

async function checkSupabase() {
  const headers = { apikey: SUPABASE_KEY };
  const checks = [
    ["database", `${SUPABASE_URL}/rest/v1/announcements?select=id&limit=1`],
    ["auth", `${SUPABASE_URL}/auth/v1/health`],
  ];
  const results = await Promise.all(checks.map(async ([name, url]) => {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
      return { name, ok: res.status === 200, detail: `HTTP ${res.status}` };
    } catch (err) {
      return { name, ok: false, detail: err.name === "TimeoutError" ? "no answer within 20 seconds" : err.message };
    }
  }));
  return { ok: results.every((r) => r.ok), results };
}

async function sendAlert(env, subject, lines) {
  if (!env.RESEND_API_KEY || !env.ALERT_EMAIL) {
    console.error("Alert not sent: RESEND_API_KEY or ALERT_EMAIL secret is missing.");
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: ALERT_FROM,
      to: env.ALERT_EMAIL.split(",").map((s) => s.trim()).filter(Boolean),
      subject,
      text: lines.join("\n"),
    }),
  });
  if (!res.ok) console.error(`Alert email failed: HTTP ${res.status} ${await res.text()}`);
  return res.ok;
}

async function keepSupabaseAwake(env, when) {
  let outcome;
  try {
    outcome = await checkSupabase();
  } catch (err) {
    outcome = { ok: false, results: [{ name: "keep-alive job", ok: false, detail: err.message }] };
  }
  const summary = outcome.results.map((r) => `${r.name} ${r.ok ? "ok" : "FAILED"} (${r.detail})`).join(", ");
  if (outcome.ok) { console.log(`Supabase keep-alive: ${summary}`); return; }
  console.error(`Supabase keep-alive FAILED: ${summary}`);
  await sendAlert(env, "USAFL hub: Supabase keep-alive failed", [
    `The twice-daily check of the hub's Supabase project failed at ${when.toISOString()}.`,
    "",
    ...outcome.results.map((r) => `- ${r.name}: ${r.ok ? "ok" : "FAILED"} (${r.detail})`),
    "",
    "What to check:",
    "- Supabase dashboard (project usafl-umps): is it paused? If so, choose Restore.",
    "- Sign in at https://usaflumpires.com to confirm the hub still works.",
    "- Cloudflare > Workers > usafl-umpires-app > Logs for details.",
    "",
    "This runs again in about 12 hours. Another email means it is still failing.",
  ]);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Owner-only test of the alert email; switched off unless the ALERT_TEST_TOKEN secret exists.
    if (url.pathname === "/__alert-test" && env.ALERT_TEST_TOKEN && url.searchParams.get("token") === env.ALERT_TEST_TOKEN) {
      const health = await checkSupabase().catch((e) => ({ ok: false, results: [{ name: "check", ok: false, detail: e.message }] }));
      const sent = await sendAlert(env, "USAFL hub: test alert", [
        "This is a test of the Supabase keep-alive alert. No action needed.",
        "",
        "Current check: " + health.results.map((r) => `${r.name} ${r.ok ? "ok" : "FAILED"} (${r.detail})`).join(", "),
      ]);
      return new Response(sent ? "Test alert sent.\n" : "Test alert NOT sent. Check the Worker logs.\n", { status: sent ? 200 : 500, headers: { "content-type": "text/plain" } });
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(keepSupabaseAwake(env, new Date(event.scheduledTime)));
  },
};
