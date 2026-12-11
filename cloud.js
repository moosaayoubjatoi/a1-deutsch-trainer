/* Online mode (e.g. on Vercel).
   The app talks to "/api/..." exactly like it does with the local server.py.
   When the app runs online, this file answers those calls with Supabase instead:
     - Supabase Auth: register / log in with email + password (passwords are never stored by the app)
     - table public.progress: one row per user with the progress JSON (row-level security: own row only)
   On this computer (localhost / 127.0.0.1) nothing here is active and server.py is used as before. */
(() => {
  'use strict';
  const C = window.A1_CLOUD;
  const local = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
  if (!C || !C.url || !C.key || (local && !sessionStorage.getItem('a1-cloud-test'))) return;
  window.A1_CLOUD_ACTIVE = true;

  const SESS = 'a1-cloud-session';           // login of this tab (like the local app: closing the browser logs out)
  const KNOWN = 'a1-cloud-known';            // profiles used on this device -> shown on top of the login page
  const realFetch = window.fetch.bind(window);
  const reply = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  const shortId = uid => String(uid || '').replace(/-/g, '').slice(0, 6).toUpperCase();
  const hint = e => String(e || '').replace(/^(.)(.*)(@.*)$/, (m, a, b, c) => a + '•'.repeat(Math.min(b.length, 6)) + c);
  const stats = prog => {
    const w = Object.values((prog && prog.words) || {});
    return { practiced: w.filter(p => p.seen).length, mastered: w.filter(p => p.box >= 5).length };
  };

  let sess = null;
  try { sess = JSON.parse(sessionStorage.getItem(SESS) || 'null'); } catch { sess = null; }
  const keep = s => { sess = s; s ? sessionStorage.setItem(SESS, JSON.stringify(s)) : sessionStorage.removeItem(SESS); };
  const stamp = d => ({ ...d, expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });

  const known = () => { try { return JSON.parse(localStorage.getItem(KNOWN) || '[]'); } catch { return []; } };
  const setKnown = k => localStorage.setItem(KNOWN, JSON.stringify(k.slice(0, 8)));
  const remember = p => setKnown([p, ...known().filter(x => x.id !== p.id)]);

  async function auth(path, body, token) {
    const headers = { apikey: C.key, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const r = await realFetch(C.url + '/auth/v1/' + path, { method: 'POST', headers, body: JSON.stringify(body || {}) });
    return { ok: r.ok, status: r.status, d: await r.json().catch(() => ({})) };
  }
  const DOWN = 'The online service is waking up or briefly unavailable (your internet is fine). Please wait a minute and try again.';
  const authMsg = d => d.msg || d.error_description || d.message || d.error || 'Something went wrong.';

  async function token() {                    // valid access token, refreshed when it is about to expire
    if (!sess) return null;
    if (sess.expires_at - 60 > Date.now() / 1000) return sess.access_token;
    const r = await auth('token?grant_type=refresh_token', { refresh_token: sess.refresh_token });
    if (!r.ok) { keep(null); return null; }
    keep(stamp(r.d));
    return sess.access_token;
  }

  async function table(method, query, body, prefer, keepalive) {
    const t = await token();
    if (!t) return { ok: false, status: 401, data: null };
    const r = await realFetch(C.url + '/rest/v1/progress' + query, {
      method, keepalive: !!keepalive,
      headers: { apikey: C.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => null) };
  }

  const nameOf = u => (u.user_metadata && u.user_metadata.name) || String(u.email || '').split('@')[0];

  async function loadProfile() {
    const u = sess && sess.user;
    if (!u) return null;
    const r = await table('GET', '?select=name,progress,updated_at&user_id=eq.' + u.id);
    if (!r.ok) return null;
    const row = (r.data || [])[0];
    const p = { id: shortId(u.id), name: (row && row.name) || nameOf(u), email: u.email, progress: (row && row.progress) || {} };
    remember({ id: p.id, name: p.name, email: u.email, emailHint: hint(u.email), hasPassword: true,
      ...stats(p.progress), updated: (row && row.updated_at) || '' });
    return p;
  }

  async function saveProgress(progress, keepalive) {
    const u = sess && sess.user;
    if (!u) return 401;
    const k = known(), me = k.find(x => x.id === shortId(u.id));
    const now = new Date().toISOString();
    const r = await table('POST', '?on_conflict=user_id',
      { user_id: u.id, name: me ? me.name : nameOf(u), progress: progress || {}, updated_at: now },
      'resolution=merge-duplicates,return=minimal', keepalive);
    if (r.ok && me) { Object.assign(me, stats(progress), { updated: now }); setKnown(k); }
    return r.status;
  }

  async function login(email, password) {
    const r = await auth('token?grant_type=password', { email, password });
    if (r.status >= 500) return reply(503, { error: DOWN });
    if (!r.ok) {
      const m = authMsg(r.d);
      return reply(401, { error: /confirm/i.test(m) ? 'Please confirm your email first – click the link in the email we sent you.' : 'Wrong email or password.' });
    }
    keep(stamp(r.d));
    const p = await loadProfile();
    return p ? reply(200, { token: sess.access_token, profile: p }) : reply(500, { error: 'Could not load your progress – please try again.' });
  }

  async function handle(path, opts) {
    const method = (opts.method || 'GET').toUpperCase();
    let body = {};
    try { body = opts.body ? JSON.parse(opts.body) : {}; } catch { body = {}; }

    if (path === '/api/ping') return reply(200, { ok: true });
    if (path === '/api/profiles' && method === 'GET') {
      return reply(200, { profiles: known().map(({ email, ...p }) => p), legacy: { exists: false } });
    }
    if (path === '/api/login') {
      const email = body.email || (known().find(x => x.id === body.id) || {}).email;
      if (!email) return reply(401, { error: 'Please log in with your email below.' });
      return login(String(email).trim(), body.password || '');
    }
    if (path === '/api/register') {
      const name = String(body.name || '').trim().slice(0, 40), email = String(body.email || '').trim();
      if (!name) return reply(400, { error: 'Please enter your name.' });
      if (String(body.password || '').length < 6) return reply(400, { error: 'The password needs at least 6 characters.' });
      const r = await auth('signup?redirect_to=' + encodeURIComponent(location.origin + location.pathname),
        { email, password: body.password, data: { name } });
      if (r.status >= 500) return reply(503, { error: DOWN });
      if (!r.ok) return reply(400, { error: /already|duplicate|exists/i.test(authMsg(r.d)) ? 'This email already has an account – please log in.' : authMsg(r.d) });
      const user = r.d.user || r.d;
      if (!r.d.access_token) {                 // email confirmation is switched on
        remember({ id: shortId(user.id), name, email, emailHint: hint(email), hasPassword: true, practiced: 0, mastered: 0, updated: '' });
        return reply(400, { error: 'Almost done! We sent you an email – click the link in it, then log in here.' });
      }
      keep(stamp(r.d));
      remember({ id: shortId(user.id), name, email, emailHint: hint(email), hasPassword: true, practiced: 0, mastered: 0, updated: '' });
      await saveProgress({}, false);
      const p = await loadProfile();
      return p ? reply(200, { token: sess.access_token, profile: p }) : reply(500, { error: 'Account created – please log in.' });
    }
    const m = path.match(/^\/api\/profiles\/([A-Z0-9]+)$/);
    if (m && method === 'GET') {
      if (!sess || shortId(sess.user && sess.user.id) !== m[1]) return reply(401, { error: 'login needed' });
      const p = await loadProfile();
      return p ? reply(200, p) : reply(401, { error: 'login needed' });
    }
    if (m && method === 'POST') {
      const st = await saveProgress(body.progress, opts.keepalive);
      return reply(st === 401 ? 401 : st < 300 ? 200 : st, { ok: st < 300 });
    }
    if (path === '/api/forgot') {               // "Forgot password?" -> Supabase sends a reset link by email
      const email = String(body.email || '').trim();
      if (!email) return reply(400, { error: 'Please type your email first.' });
      const r = await auth('recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email });
      return r.ok ? reply(200, { ok: true }) : reply(r.status === 429 ? 429 : 400, { error: r.status === 429
        ? 'Too many emails – please wait a few minutes and try again.' : authMsg(r.d) });
    }
    if (path === '/api/set-password') {         // after clicking the reset link: save the new password, then log in
      const rec = window.A1_RECOVERY;
      if (!rec) return reply(401, { error: 'The reset link has expired – please ask for a new one.' });
      if (String(body.password || '').length < 6) return reply(400, { error: 'The password needs at least 6 characters.' });
      const r = await realFetch(C.url + '/auth/v1/user', { method: 'PUT',
        headers: { apikey: C.key, Authorization: 'Bearer ' + rec.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: body.password }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        const m = authMsg(d);
        return reply(400, { error: /different|same/i.test(m) ? 'Please choose a password you have not used before.'
          : /jwt|token|expired|session/i.test(m) || r.status === 401 || r.status === 403 ? 'The reset link has expired – click "Forgot password?" again for a new one.' : m });
      }
      keep(stamp({ access_token: rec.access_token, refresh_token: rec.refresh_token, expires_in: rec.expires_in, user: d }));
      window.A1_RECOVERY = null;
      const p = await loadProfile();
      return p ? reply(200, { token: sess.access_token, profile: p }) : reply(500, { error: 'Password saved – please log in.' });
    }
    if (path === '/api/logout') {
      const t = sess && sess.access_token;
      keep(null);
      if (t) auth('logout', {}, t).catch(() => {});
      return reply(200, { ok: true });
    }
    return reply(404, { error: 'not found' });
  }

  window.fetch = (input, opts) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.startsWith('/api/')) return handle(url, opts || {});
    return realFetch(input, opts);
  };
  const realBeacon = navigator.sendBeacon && navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = (url, data) => {
    if (!String(url).startsWith('/api/')) return realBeacon ? realBeacon(url, data) : false;
    Promise.resolve(data && data.text ? data.text() : String(data))
      .then(t => handle(String(url), { method: 'POST', body: t, keepalive: true })).catch(() => {});
    return true;
  };
  // Links from Supabase emails put tokens in the address (#...). A password-reset link opens the
  // "choose a new password" page; anything else is just cleared from the address bar.
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('type') === 'recovery' && h.get('access_token')) {     // came from the "reset password" email
    window.A1_RECOVERY = { access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600 };
  }
  if (/access_token|error_description/.test(location.hash)) history.replaceState(null, '', location.pathname);
})();
