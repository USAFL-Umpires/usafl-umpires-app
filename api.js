/* USAFL Umpires hub — the small part of Supabase the hub needs, with no library.
   Sign-in is by email and password, or Google once it is switched on in Supabase; the only emailed link is for a forgotten password. The key below is the project's publishable key:
   it is meant to be public, and row-level security decides what each signed-in person can read. */
window.Hub = (function () {
  "use strict";
  const URL = "https://lsdmvfsxvvohmfnanvcn.supabase.co";
  const KEY = "sb_publishable_XUtCxEy5YmdO2Ssc_WUF6A_mf0TqZUp";
  const STORE = "usafl.hub.session";

  let session = null;
  try { session = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  const save = (s) => { session = s; try { s ? localStorage.setItem(STORE, JSON.stringify(s)) : localStorage.removeItem(STORE); } catch (e) {} };
  const userId = (jwt) => { try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch (e) { return null; } };
  const keep = (t) => save({ access_token: t.access_token, refresh_token: t.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (+t.expires_in || 3600), user_id: userId(t.access_token) });

  async function call(path, opts = {}, signedIn = false) {
    const headers = Object.assign({ apikey: KEY, "Content-Type": "application/json" }, opts.headers);
    if (signedIn) { await fresh(); headers.Authorization = "Bearer " + session.access_token; }
    const res = await fetch(URL + path, Object.assign({}, opts, { headers }));
    const text = await res.text();
    let body = null; try { body = text ? JSON.parse(text) : null; } catch (e) {}
    if (!res.ok) { const err = new Error((body && (body.msg || body.message || body.error_description)) || "Request failed"); err.status = res.status; err.code = (body && (body.error_code || body.code)) || ""; throw err; }
    return body;
  }

  // Swap the refresh token for a new access token a minute before the old one runs out.
  let refreshing = null;
  function fresh() {
    if (!session) { const e = new Error("Not signed in"); e.status = 401; return Promise.reject(e); }
    if (session.expires_at - 60 > Date.now() / 1000) return Promise.resolve();
    if (!refreshing) {
      refreshing = call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: session.refresh_token }) })
        .then(keep, (e) => { if (e.status && e.status < 500) save(null); throw e; })
        .finally(() => { refreshing = null; });
    }
    return refreshing;
  }

  return {
    get signedIn() { return !!(session && session.user_id); },
    async signIn(email, password) { keep(await call("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) })); },
    // Makes an account (and a profile row, role "applicant"). Returns "in", or "confirm" when the project's
    // "Confirm email" setting is on and the address has to be confirmed first. `data` is kept on the account
    // (user_metadata), so answers given before sign-up survive even if they confirm on another device.
    async signUp(email, password, backTo, data) {
      const r = await call("/auth/v1/signup?redirect_to=" + encodeURIComponent(backTo), { method: "POST", body: JSON.stringify({ email, password, data: data || {} }) });
      if (r.access_token) { keep(r); return "in"; }
      // With confirmation on, Supabase answers an existing address with a blank user instead of an error.
      const u = r.user || r; if (u.identities && !u.identities.length) { const e = new Error("Already registered"); e.status = 422; e.code = "user_already_exists"; throw e; }
      return "confirm";
    },
    // Google: the browser leaves for Google and comes back to backTo with the session in the address, which takeRedirect reads.
    async googleOn() { return !!((await call("/auth/v1/settings")).external || {}).google; },
    googleUrl(backTo) { return URL + "/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=" + encodeURIComponent(backTo); },
    resendConfirm(email, backTo) { return call("/auth/v1/resend?redirect_to=" + encodeURIComponent(backTo), { method: "POST", body: JSON.stringify({ type: "signup", email }) }); },
    sendReset(email, backTo) { return call("/auth/v1/recover?redirect_to=" + encodeURIComponent(backTo), { method: "POST", body: JSON.stringify({ email }) }); },
    setPassword(password) { return call("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password }) }, true); },
    async metadata() { return (await call("/auth/v1/user", {}, true)).user_metadata || {}; },
    async application() {
      const rows = await call("/rest/v1/applications?select=*&user_id=eq." + session.user_id, {}, true);
      return rows[0] || null;
    },
    // ---- committee (row-level security only lets coaches and admins do these) ----
    get userId() { return session && session.user_id; },
    allApplications() { return call("/rest/v1/applications?select=*&status=neq.draft&order=submitted_at.asc", {}, true); },
    profilesByIds(ids) { return ids.length ? call("/rest/v1/profiles?select=id,full_name,email,city,state,country,home_club,disciplines,role&id=in.(" + ids.join(",") + ")", {}, true) : Promise.resolve([]); },
    notesFor(ids) { return ids.length ? call("/rest/v1/staff_notes?select=*&order=created_at.asc&user_id=in.(" + ids.join(",") + ")", {}, true) : Promise.resolve([]); },
    patchApplication(id, fields) { return call("/rest/v1/applications?id=eq." + id, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(fields) }, true).then((r) => { if (!r.length) throw new Error("Nothing was changed"); return r[0]; }); },
    setRole(userId, role) { return call("/rest/v1/profiles?id=eq." + userId, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ role }) }, true).then((r) => { if (!r.length) throw new Error("Nothing was changed"); return r[0]; }); },
    addNote(userId, body) { return call("/rest/v1/staff_notes", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: userId, body }) }, true); },
    async submitApplication(answers) {
      const rows = await call("/rest/v1/applications", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: session.user_id, status: "submitted", answers }) }, true);
      return rows[0];
    },
    // The emailed link comes back as #access_token=…&refresh_token=… (or #error=…). Returns "in", "reset", "error" or null.
    takeRedirect(hash) {
      const p = new URLSearchParams(hash.replace(/^#/, ""));
      if (p.get("access_token") && p.get("refresh_token")) { keep({ access_token: p.get("access_token"), refresh_token: p.get("refresh_token"), expires_in: p.get("expires_in") }); return p.get("type") === "recovery" ? "reset" : "in"; }
      if (p.get("error") || p.get("error_code")) return "error";
      return null;
    },
    async signOut() {
      try { await call("/auth/v1/logout?scope=local", { method: "POST" }, true); } catch (e) {}
      save(null);
    },
    forget() { save(null); },
    async profile() {
      const rows = await call("/rest/v1/profiles?select=*&id=eq." + session.user_id, {}, true);
      return rows[0] || null;
    },
    async saveProfile(fields) {
      const rows = await call("/rest/v1/profiles?id=eq." + session.user_id, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(fields) }, true);
      return rows[0];
    },
  };
})();
