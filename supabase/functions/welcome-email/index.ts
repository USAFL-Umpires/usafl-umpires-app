// Thanks a visiting umpire for registering, once, from the USAFL umpiring Gmail account.
// The hub calls this right after someone signs up, and again on later visits until it has gone out.
// Needs one secret in Supabase, GMAIL_APP_PASSWORD (a Google app password). Without it, nothing is sent.
import nodemailer from "npm:nodemailer@6.9.16";

const FROM = "liam.usafl@gmail.com";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const key = (dict: string, old: string) => {
  try { const k = JSON.parse(Deno.env.get(dict) || "{}").default; if (k) return k as string; } catch { /* fall through */ }
  return Deno.env.get(old) || "";
};
const PUBLIC = key("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), SECRET = key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// New-style secret keys go in the apikey header only; the older ones are also sent as a bearer token.
const admin = (path: string, init: RequestInit = {}) =>
  fetch(URL_ + "/rest/v1/" + path, { ...init, headers: { apikey: SECRET, "Content-Type": "application/json", ...(SECRET.startsWith("sb_") ? {} : { Authorization: "Bearer " + SECRET }) } });

const message = (first: string) => `Hi${first ? " " + first : ""},

Thank you for registering your interest in umpiring at the 2027 USAFL Nationals. We're really happy that you would consider coming over.

Nationals is on 15-17 October 2027 in Warren County, Ohio, just north of Cincinnati.

You're on the mailing list now, so we'll keep you updated as plans come together. If you'd like any more info or have any questions, just reply to this email.

Thanks,
Liam
USAFL Umpires

If you'd rather not get updates, reply and let us know and we'll take you off the list.
`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return reply(405, { error: "Not allowed" });
  const bearer = req.headers.get("Authorization") || "";
  if (!bearer.startsWith("Bearer ")) return reply(401, { error: "Sign in first" });

  // Who is asking. The address comes from their account, never from the request.
  const who = await fetch(URL_ + "/auth/v1/user", { headers: { apikey: PUBLIC, Authorization: bearer } });
  if (!who.ok) return reply(401, { error: "Sign in first" });
  const user = await who.json();
  if (!user.id || !user.email) return reply(400, { error: "No email address" });

  const pass = (Deno.env.get("GMAIL_APP_PASSWORD") || "").replace(/\s/g, "");
  if (!pass) return reply(200, { sent: false, why: "not set up" });

  const found = await admin(`applications?select=user_id,profiles!applications_user_id_fkey(full_name)&user_id=eq.${user.id}&answers->>track=eq.nationals-2027`);
  if (!found.ok) { console.error("lookup", found.status); return reply(500, { error: "Try again later" }); }
  const rows = await found.json();
  if (!rows.length) return reply(200, { sent: false, why: "no sign-up" });

  // Claim it first, so two open tabs can't send two.
  const claim = await admin("welcome_emails", { method: "POST", body: JSON.stringify({ user_id: user.id }) });
  if (claim.status === 409) return reply(200, { sent: true, again: true });
  if (!claim.ok) { console.error("claim", claim.status); return reply(500, { error: "Try again later" }); }

  const first = String(rows[0].profiles?.full_name || "").trim().split(/\s+/)[0].replace(/[^\p{L}'-]/gu, "").slice(0, 40);
  try {
    await nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: FROM, pass } })
      .sendMail({ from: { name: "USAFL Umpires", address: FROM }, to: user.email, subject: "Thanks for registering your interest in Nationals 2027", text: message(first) });
    return reply(200, { sent: true });
  } catch (e) {
    await admin(`welcome_emails?user_id=eq.${user.id}`, { method: "DELETE" });
    console.error("gmail", (e as { code?: string }).code || "failed");
    return reply(502, { error: "Couldn't send" });
  }
});
