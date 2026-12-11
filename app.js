/* A1 German Vocab Trainer.
   Started with "Start A1 German.bat" -> progress is saved per profile in data/profiles/<ID>.json (via server.py).
   Opened directly as a file -> falls back to this browser's localStorage. */
(() => {
  'use strict';

  const WORDS = window.VOCAB.words;
  const LESSONS = window.VOCAB.lessons;
  const BY_ID = Object.fromEntries(WORDS.map(w => [w.id, w]));
  const TYPES = [
    ['noun', 'Nouns'], ['verb', 'Verbs'], ['adjective', 'Adjectives'],
    ['other', 'Others'], ['sentence', 'Sentences'],
  ];
  const TYPE_LABEL = Object.fromEntries(TYPES);
  // Days until the next review for each box (Leitner spaced repetition).
  const INTERVALS = [0, 1, 2, 4, 8, 16, 32];
  const MASTER_BOX = 5;
  const KNOWN_BOX = 3;
  const KEY = 'a1-german-trainer-v1';


  /* ---------------- icons (inline SVG, stroke style) ---------------- */
  const ICONS = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    play: '<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    layers: '<path d="M12 2 2 7l10 5 10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.6 1.4 2.8 2.5 2.8z"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
    mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    xcircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    repeat: '<path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/>',
    note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/>',
    pencil: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.7V17c0 .6-.5 1-1 1.2-1.2.5-2 2-2 3.8"/><path d="M14 14.7V17c0 .6.5 1 1 1.2 1.2.5 2 2 2 3.8"/><path d="M18 2H6v7a6 6 0 0 0 12 0z"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2"/><path d="M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m2 2 20 20"/>',
    alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  };
  const ic = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  // eye button inside password boxes: show / hide what was typed
  document.addEventListener('click', e => {
    const b = e.target.closest('.pw-eye'); if (!b) return;
    const inp = b.previousElementSibling, show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.innerHTML = ic(show ? 'eyeoff' : 'eye');
    b.title = show ? 'Hide password' : 'Show password'; b.setAttribute('aria-label', b.title);
    inp.focus();
  });

  /* ---------------- storage ---------------- */
  const defaults = () => ({
    words: {},           // id -> {box, due, seen, right, wrong, last}
    days: {},            // 'YYYY-MM-DD' -> {xp, right, wrong, newWords}
    settings: {
      dailyGoal: 500, newPerDay: 15, sessionSize: 15, autoSpeak: true, timerSecs: 12, knownSecs: 8,
      lessons: LESSONS.map(l => l.id), types: TYPES.map(t => t[0]),
    },
  });
  const SERVER = location.protocol.startsWith('http');   // true when started via "Start A1 German.bat" (or online)
  const CLOUD = !!window.A1_CLOUD_ACTIVE;               // online version: accounts + progress in Supabase (cloud.js)
  const LAST_PROFILE = 'a1-german-last-profile';
  const LOGIN = 'a1-german-login';                      // {id, token} for this browser tab only (sessionStorage)
  let PROFILE = null;                                    // {id, name, email, token} of the logged-in person
  let reauth = false;                                    // server lost the login (e.g. restarted) – unsaved answers kept in memory
  let S = defaults();

  function loadState(obj) {
    S = Object.assign(defaults(), obj || {});
    S.settings = Object.assign(defaults().settings, S.settings);
    S.sessions ||= [];                                   // log of every finished lesson
    // v2: words answered right without any mistake are treated as already known (box 3 = next review in 4 days).
    if (!S.knownFix) {
      const later = new Date(); later.setDate(later.getDate() + 3);
      Object.values(S.words).forEach(p => {
        if (p.seen && p.wrong === 0 && p.box < 3) { p.box = 3; p.due = later.toLocaleDateString('en-CA'); }
      });
      S.knownFix = true;
    }
    // v4: the old default goal (100 XP = ~10 right answers) was reached in minutes -> 500 XP (~50 right answers).
    if (!S.goalFix) { if (S.settings.dailyGoal === 100) S.settings.dailyGoal = 500; S.goalFix = true; }
    // v3: words already answered within half the timer (6 s), with no mistake and never slow -> mastered.
    if (!S.fastMasterFix) {
      Object.values(S.words).forEach(p => {
        if (p.seen && p.ms && p.ms <= 6000 && p.wrong === 0 && !p.slow && p.box < MASTER_BOX) {
          p.box = MASTER_BOX; p.due = addDays(p.lastDate || today(), INTERVALS[MASTER_BOX]);
        }
      });
      S.fastMasterFix = true;
    }
  }

  let saveTimer = null;
  function save() {
    if (!SERVER) { localStorage.setItem(KEY, JSON.stringify(S)); return; }
    if (!PROFILE) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 400);                  // batch quick answers into one write
  }
  let saveFailed = false;
  function flush() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!SERVER || !PROFILE || reauth) return Promise.resolve();
    return fetch(`/api/profiles/${PROFILE.id}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: PROFILE.token, progress: S }),
    }).then(r => {
      if (r.status === 401) {                            // login expired: ask for the password, keep the answers
        reauth = true; session = null;
        toast('Please enter your password again – your answers are kept.');
        renderProfiles(PROFILE.id);
        return;
      }
      if (!r.ok) throw new Error(r.status);
      if (saveFailed) { saveFailed = false; toast('Saved again ✓'); }
    }).catch(() => {
      if (!saveFailed) toast(CLOUD ? (navigator.onLine === false ? 'Could not save – no internet. Your answers are kept and saved with your next answer.' : 'Could not save – the online service is briefly unavailable. Your answers are kept and saved with your next answer.') : 'Could not save – is the black "A1 German" window still open?');
      saveFailed = true;
    });
  }
  const flushOnLeave = () => {
    if (SERVER && PROFILE && saveTimer && !reauth) {
      clearTimeout(saveTimer); saveTimer = null;
      navigator.sendBeacon(`/api/profiles/${PROFILE.id}`, new Blob([JSON.stringify({ token: PROFILE.token, progress: S })], { type: 'application/json' }));
    }
  };
  window.addEventListener('pagehide', flushOnLeave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushOnLeave(); });

  /* ---------------- dates ---------------- */
  const iso = d => d.toLocaleDateString('en-CA');
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const day = (k = today()) => (S.days[k] ||= { xp: 0, right: 0, wrong: 0, newWords: 0 });

  function streak() {
    let n = 0, k = today();
    if (!S.days[k]?.right && !S.days[k]?.wrong) k = addDays(k, -1);  // today not started yet
    while (S.days[k] && (S.days[k].right + S.days[k].wrong) > 0) { n++; k = addDays(k, -1); }
    return n;
  }

  /* ---------------- word status ---------------- */
  const prog = id => S.words[id];
  function status(id) {
    const p = prog(id);
    if (!p || !p.seen) return 'new';
    if (p.box >= MASTER_BOX) return 'mastered';
    if (p.box >= 3) return 'familiar';
    return 'learning';
  }
  // "Weak" = got it wrong or too slowly, and not yet back up to "familiar".
  const isWeak = id => { const p = prog(id); return !!p && ((p.box <= 2 && (p.wrong > 0 || p.slow > 0)) || !!p.unsure || p.last === 0); };
  const weakScore = id => { const p = prog(id); return p ? p.wrong * 2 + (p.slow || 0) * 2 - p.right + (p.last === 0 ? 3 : 0) + (p.unsure ? 3 : 0) : 0; };
  const needsWork = id => { const p = prog(id); return !!p && (p.wrong > 0 || p.slow > 0); };
  const isDue = id => { const p = prog(id); return p && p.seen && p.due <= today(); };

  // Answer right within this time = you know the word. Slower = you don't know it yet (default 8 s, sentences +8 s).
  function timeLimit(q) {
    const s = S.settings.knownSecs;
    return s > 0 ? (s + (q.w.type === 'sentence' ? 8 : 0)) * 1000 : Infinity;
  }

  // Right within HALF the timer (6 of 12 s; sentences 10 of 20 s) = mastered straight away.
  function masterLimit(q) {
    const t = S.settings.timerSecs > 0 ? S.settings.timerSecs : 12;
    return (t / 2 + (q.w.type === 'sentence' ? 4 : 0)) * 1000;
  }

  // unsure = answered right but slowly (or you said "I wasn't sure") -> right, but needs revision.
  // fast = right within masterLimit (not an in-lesson repeat) -> mastered (checked again after 16 days).
  function record(id, correct, unsure = false, ms = null, fast = false) {
    const p = (S.words[id] ||= { box: 0, due: today(), seen: 0, right: 0, wrong: 0, last: null });
    const d = day();
    if (!p.seen) d.newWords++;
    const firstTime = !p.seen;
    p.seen++; p.lastDate = today();
    if (ms) p.ms = p.ms ? Math.round(p.ms * 0.6 + ms * 0.4) : Math.round(ms);   // typical answer time
    if (correct && unsure) {
      // Right, but slow = NOT wrong, it just needs revision: counted as right, and the word comes back
      // tomorrow at the start of the ladder (box 1) instead of moving ahead.
      p.right++; d.right++;
      p.slow = (p.slow || 0) + 1; d.slow = (d.slow || 0) + 1;
      p.box = 1; p.due = addDays(today(), INTERVALS[1]);
    } else if (correct) {
      // Very quick (half the timer) = mastered. Otherwise: first try right = familiar (4 days), later +1 step.
      p.right++;
      p.box = fast ? Math.max(p.box, MASTER_BOX) : firstTime ? KNOWN_BOX : Math.min(p.box + 1, INTERVALS.length - 1);
      p.due = addDays(today(), INTERVALS[p.box]); d.right++;
    } else {
      p.wrong++; p.box = 0; p.due = today(); d.wrong++;
    }
    p.last = correct ? 1 : 0;
    p.unsure = correct && unsure;   // "needs revision" flag – stays until answered quickly again
    save();
  }

  /* ---------------- helpers ---------------- */
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  const display = w => w.art ? `<span class="art ${w.art}">${w.art}</span> ${esc(w.de)}` : esc(w.de);
  const plain = w => (w.art ? w.art + ' ' : '') + w.de;
  const norm = s => s.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[.,!?¿;:"'„“()…]/g, ' ').replace(/\s+/g, ' ').trim();
  const meaningKey = s => norm(s).replace(/^to /, '');

  function lev(a, b) {
    const m = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
  }

  /* ---------------- speech ---------------- */
  // Only ever use a real German voice. If the browser has none, sound is switched off
  // (otherwise an English voice would read the German words with a wrong accent).
  const hasTTS = 'speechSynthesis' in window;
  const germanVoices = () => !hasTTS ? [] : speechSynthesis.getVoices()
    .filter(v => /^de([-_]|$)/i.test(v.lang))
    .sort((a, b) => voiceRank(b) - voiceRank(a));
  const voiceRank = v => (/natural|online|neural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/de-DE/i.test(v.lang) ? 1 : 0);
  function currentVoice() {
    const vs = germanVoices();
    return vs.find(v => v.name === S.settings.voiceName) || vs[0] || null;
  }
  function updateVoiceUI() {
    document.body.classList.toggle('no-voice', !currentVoice());
    if (view === 'settings' && !session) renderSettings();
  }
  if (hasTTS) { speechSynthesis.onvoiceschanged = updateVoiceUI; setTimeout(updateVoiceUI, 300); }
  function speak(text) {
    const v = currentVoice();
    if (!v) return;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = 0.85;
    // Chrome sometimes drops speech that starts right after cancel(), so wait a moment.
    if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); setTimeout(() => speechSynthesis.speak(u), 80); }
    else speechSynthesis.speak(u);
  }

  /* ---------------- pools ---------------- */
  const inScope = w => S.settings.lessons.includes(w.lesson) && S.settings.types.includes(w.type);
  const scoped = () => WORDS.filter(inScope);

  function dueList(pool) {
    return pool.filter(w => isDue(w.id))
      .sort((a, b) => weakScore(b.id) - weakScore(a.id) || prog(a.id).due.localeCompare(prog(b.id).due));
  }
  const newList = pool => pool.filter(w => status(w.id) === 'new');

  function buildSession(mode, opts = {}) {
    const size = S.settings.sessionSize;
    let pool = opts.lesson ? WORDS.filter(w => w.lesson === opts.lesson) : scoped();
    let picked = [];
    if (mode === 'check') {
      // Mastery check: familiar words (box 3–4); answer within 6 s -> mastered right away.
      picked = shuffle(pool.filter(w => { const b = prog(w.id)?.box; return b >= 3 && b < MASTER_BOX; })).slice(0, size);
    } else if (mode === 'mistakes') {
      picked = WORDS.filter(w => needsWork(w.id))
        .sort((a, b) => (isWeak(b.id) - isWeak(a.id)) || weakScore(b.id) - weakScore(a.id)).slice(0, size);
    } else if (mode === 'articles') {
      const nouns = pool.filter(w => w.type === 'noun' && w.art);
      const seen = shuffle(nouns.filter(w => prog(w.id)?.seen)).sort((a, b) => weakScore(b.id) - weakScore(a.id));
      picked = seen.slice(0, size);
      if (picked.length < size) picked = picked.concat(shuffle(nouns.filter(w => !prog(w.id)?.seen)).slice(0, size - picked.length));
    } else {
      // Mistakes / due reviews first (at most half the lesson while new words remain), the rest are NEW words.
      // No daily limit on new words – keep going as long as you like.
      const due = dueList(pool);
      const fresh = newList(pool);
      const nDue = fresh.length ? Math.min(due.length, Math.ceil(size / 2)) : due.length;
      picked = due.slice(0, nDue);
      picked = picked.concat(fresh.slice(0, size - picked.length));
      if (picked.length < size) picked = picked.concat(due.slice(nDue, nDue + size - picked.length));
      if (!picked.length) {   // everything learned and nothing due: light extra practice, never words done today
        picked = pool.filter(w => prog(w.id)?.seen && prog(w.id).lastDate !== today())
          .sort((a, b) => (prog(a.id).box - prog(b.id).box) || weakScore(b.id) - weakScore(a.id))
          .slice(0, size);
      }
    }
    return shuffle(picked);
  }

  /* ---------------- question builder ---------------- */
  /* ---------- confusable wrong options ----------
     Wrong options should LOOK LIKE the right answer so you have to think:
     similar spelling/sound (Abfahrt – Ankunft – Auskunft), same root with another prefix (anziehen – ausziehen),
     same ending (-zimmer, -karte, -ung), same article, same topic (lesson).
     Candidates = your own words + extra A1 words from distractors.js (those are only used when they really resemble). */
  const TYPE_CODE = { n: 'noun', v: 'verb', a: 'adjective', o: 'other' };
  const known = new Set(WORDS.map(w => norm(plain(w))));
  const BANK = (window.DISTRACTORS || [])
    .map(([t, art, de, en]) => ({ id: 'x-' + norm(art + ' ' + de).replace(/ /g, '-'), type: TYPE_CODE[t], art, de, en, lesson: 0, bank: true }))
    .filter(x => !known.has(norm(plain(x))));
  const PREFIXES = ['zurueck', 'wieder', 'ueber', 'unter', 'vor', 'mit', 'aus', 'auf', 'ein', 'ver', 'ent', 'zer', 'weg', 'an', 'ab', 'be', 'er', 'ge', 'um', 'zu'];
  const bare = s => norm(s).replace(/^(der|die|das|sich) /, '').replace(/[^a-z ]/g, '');
  function stem(w) {
    let s = bare(w.de).split('/')[0].trim();
    if (w.type === 'verb') {
      const p = PREFIXES.find(p => s.startsWith(p) && s.length - p.length >= 4);
      if (p) s = s.slice(p.length);
      s = s.replace(/e?n$/, '');
    }
    return s;
  }
  function likeness(w, x) {
    const a = bare(w.de), b = bare(x.de);
    let s = 6 * (1 - lev(a, b) / Math.max(a.length, b.length));     // overall spelling similarity
    let cp = 0; while (cp < a.length && a[cp] === b[cp]) cp++;      // same beginning
    let cs = 0; while (cs < a.length && cs < b.length && a[a.length - 1 - cs] === b[b.length - 1 - cs]) cs++;   // same ending
    if (cp >= 3) s += Math.min(cp, 6) * 0.6;
    if (cs >= 3) s += Math.min(cs, 6) * 0.5;
    if (a !== b && stem(w) === stem(x) && stem(w).length >= 3) s += 4;   // same root, other prefix
    if (w.art && w.art === x.art) s += 2;                                // same article
    if (x.lesson && x.lesson === w.lesson) s += 1.5;                     // same topic
    s += 1 - Math.abs(a.length - b.length) / Math.max(a.length, b.length);
    return s;
  }
  const BANK_MIN = 5;   // an extra (non-notes) word is only used when it really resembles the answer
  // Meanings that contain each other ("ID" / "ID card", "Market" / "Market area") would be two right answers -> skip.
  const STOP = new Set(['to', 'a', 'an', 'the', 'of', 'or', 'and', 'for', 'like', 'you', 'is']);
  const tokens = s => new Set(norm(s).replace(/[^a-z ]/g, ' ').split(' ').filter(t => t && !STOP.has(t)));
  function sameMeaning(a, b) {
    const A = tokens(a), B = tokens(b);
    if (!A.size || !B.size) return false;
    const inside = (X, Y) => [...X].every(t => Y.has(t));
    return inside(A, B) || inside(B, A);
  }

  function distractors(w, n, field) {
    const used = new Set([field === 'en' ? meaningKey(w.en) : norm(w.de)]);
    const pool = WORDS.filter(x => x.type === w.type && x.id !== w.id)
      .concat(w.type === 'sentence' ? [] : BANK.filter(x => x.type === w.type));
    const ranked = pool
      .map(x => ({ x, s: likeness(w, x) + Math.random() * 1.2 }))          // a little randomness for variety
      .filter(o => !o.x.bank || o.s >= BANK_MIN)
      .sort((a, b) => b.s - a.s);
    const out = [];
    for (const { x } of ranked) {
      const k = field === 'en' ? meaningKey(x.en) : norm(x.de);
      if (used.has(k) || meaningKey(x.en) === meaningKey(w.en) || sameMeaning(x.en, w.en)) continue;   // never two right answers
      used.add(k); out.push(x);
      if (out.length >= n) break;
    }
    return out;
  }

  function makeQuestion(w, mode, retry) {
    const p = prog(w.id);
    const box = p?.box || 0;
    if (mode === 'articles') return { w, kind: 'article', retry };
    let kinds;
    if (!p || !p.seen || retry || mode === 'check') kinds = ['mc-de'];   // mastery check: same question style as learning
    else if (w.type === 'sentence') kinds = box < 2 ? ['mc-de', 'mc-en'] : ['build', 'build', 'mc-en'];
    else if (box < 2) kinds = ['mc-de', 'mc-de', 'mc-en'];
    else if (box < 4) kinds = ['mc-en', 'type', w.type === 'noun' ? 'article' : 'mc-de'];
    else kinds = ['type', 'type', w.type === 'noun' ? 'article' : 'mc-en'];
    const kind = kinds[Math.random() * kinds.length | 0];
    const q = { w, kind, retry, isNew: !p || !p.seen };
    if (kind === 'mc-de') q.options = shuffle([w, ...distractors(w, 3, 'en')]);
    if (kind === 'mc-en') q.options = shuffle([w, ...distractors(w, 3, 'de')]);
    if (kind === 'build') q.tiles = shuffle(w.de.split(' ').map((t, i) => ({ t, i })));
    return q;
  }

  /* ---------------- router ---------------- */
  const app = $('#app');
  const footer = $('#footer');
  let view = 'home';
  function go(v) {
    if (SERVER && !PROFILE) return renderProfiles();
    view = v; footer.className = 'footer hidden'; document.onkeydown = null;
    document.body.classList.remove('no-profile');
    document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('active', b.dataset.go === v));
    ({ home: renderHome, browse: renderBrowse, settings: renderSettings })[v]();
    updateTop(); window.scrollTo(0, 0);
  }
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    if (session && !confirm('Quit this lesson? Answers so far are saved.')) return;
    commitPending(); session = null; go(b.dataset.go);
  });
  $('#who').onclick = () => {
    if (!SERVER) return toast('Start the app with "Start A1 German.bat" to use profiles.');
    if (session && !confirm('Quit this lesson? Answers so far are saved.')) return;
    if (!confirm(`Log out ${PROFILE.name}?`)) return;
    commitPending(); session = null;
    flush().then(() => {
      fetch('/api/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: PROFILE.token }) });
      sessionStorage.removeItem(LOGIN); PROFILE = null; reauth = false; renderProfiles();
    });
  };
  function updateTop() {
    $('#streak').textContent = streak(); $('#xpToday').textContent = day().xp;
    $('#who').innerHTML = PROFILE ? `${ic('user')} <span class="who-name">${esc(PROFILE.name)}</span><span class="logout">Log out</span>`
      : (SERVER ? '' : `${ic('user')} this browser only`);
  }

  /* ---------------- accounts: register / login ---------------- */
  async function api(path, body) {
    try {
      const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
    } catch { return { ok: false, status: 0, data: { error: !CLOUD ? 'App server not running – start "Start A1 German.bat".'
      : navigator.onLine === false ? 'No internet – check your Wi-Fi or mobile data and try again.'
      : 'The online service is waking up or briefly unavailable (your internet is fine). Please wait a minute and try again.' } }; }
  }

  function openProfile(p, token) {
    sessionStorage.setItem(LOGIN, JSON.stringify({ id: p.id, token }));
    localStorage.setItem(LAST_PROFILE, p.id);
    if (reauth && PROFILE && PROFILE.id === p.id) {      // same person logged in again: keep unsaved answers
      PROFILE.token = token; reauth = false; flush(); go('home'); return;
    }
    reauth = false;
    PROFILE = { id: p.id, name: p.name, email: p.email, token };
    loadState(p.progress);
    save();
    go('home');
  }

  async function resumeLogin() {                         // page refresh in the same tab: stay logged in
    try {
      const { id, token } = JSON.parse(sessionStorage.getItem(LOGIN) || '{}');
      if (!id || !token) return false;
      const r = await fetch(`/api/profiles/${id}`, { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) return false;
      openProfile(await r.json(), token);
      return true;
    } catch { return false; }
  }

  const pwField = (id, ph, auto) => `<span class="pw"><input class="type-in" type="password" id="${id}" placeholder="${ph}" autocomplete="${auto}" minlength="6" required>`
    + `<button type="button" class="pw-eye" title="Show password" aria-label="Show password">${ic('eye')}</button></span>`;

  async function renderProfiles(focusId) {
    view = 'profiles'; footer.className = 'footer hidden'; document.onkeydown = null;
    document.body.classList.add('no-profile');
    updateTop();
    let data;
    try { data = await fetch('/api/profiles').then(r => r.json()); }
    catch { app.innerHTML = `<div class="session"><h1>${ic('alert')} App server not running</h1><p class="sub">Close this tab and double-click <b>Start A1 German.bat</b>.</p></div>`; return; }
    const last = focusId || localStorage.getItem(LAST_PROFILE);
    const list = data.profiles.sort((a, b) => (b.id === last) - (a.id === last));

    app.innerHTML = `<div class="session">
      <h1>Willkommen!</h1>
      ${list.length ? `<p class="sub">Click your profile and enter your password.</p>
        <div class="profile-list">${list.map(p => `
          <div class="profile-wrap" data-id="${p.id}">
            <button class="action profile ${p.id === last ? 'primary' : ''}">
              <span class="ico">${ic('user')}</span><b>${esc(p.name)}</b>
              <span>${p.emailHint ? esc(p.emailHint) + ' · ' : ''}${p.practiced} words practiced · ${p.mastered} mastered · last practice ${esc((p.updated || '').slice(0, 10))}</span>
            </button>
            <form class="unlock hidden"></form>
          </div>`).join('')}</div>` : ''}
      <div class="card auth">
        <div class="tabs"><button data-tab="login">Log in</button><button data-tab="register">Register</button></div>
        <form id="loginForm" class="new-profile">
          <input class="type-in" type="email" id="lemail" placeholder="Email" autocomplete="username" required>
          ${pwField('lpass', 'Password', 'current-password')}
          <div class="err" id="lerr"></div>
          <button class="btn big">Log in</button>
          ${CLOUD ? '<button type="button" class="linkbtn forgot" id="forgot">Forgot password?</button>' : ''}
        </form>
        <form id="registerForm" class="new-profile">
          <input class="type-in" id="rname" maxlength="40" placeholder="Your name (shown in the app)" autocomplete="name" required>
          <input class="type-in" type="email" id="remail" placeholder="Email" autocomplete="username" required>
          ${pwField('rpass', 'Password (min. 6 characters)', 'new-password')}
          ${pwField('rpass2', 'Repeat password', 'new-password')}
          ${CLOUD ? `<p class="pw-note">${ic('alert')} <b>Please remember your password</b> – it cannot be reset by email yet.</p>` : ''}
          ${data.legacy.exists ? `<label class="legacy"><input type="checkbox" id="legacy" checked>
            Bring in my earlier practice (${data.legacy.practiced} words practiced before accounts existed)</label>` : ''}
          <div class="err" id="rerr"></div>
          <button class="btn big">Create account</button>
        </form>
      </div></div>`;

    const showTab = t => {
      app.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
      $('#loginForm').classList.toggle('hidden', t !== 'login');
      $('#registerForm').classList.toggle('hidden', t !== 'register');
    };
    app.querySelectorAll('.tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
    showTab(list.length ? 'login' : 'register');

    $('#loginForm').onsubmit = async e => {
      e.preventDefault();
      const r = await api('/api/login', { email: $('#lemail').value, password: $('#lpass').value });
      if (r.ok) return openProfile(r.data.profile, r.data.token);
      if (r.data.error === 'needs-setup') { $('#lerr').textContent = 'This profile has no password yet – click it above to set one.'; return; }
      $('#lerr').textContent = r.data.error || 'Login failed.';
    };
    if ($('#forgot')) $('#forgot').onclick = async () => {
      const email = $('#lemail').value.trim();
      if (!email) { $('#lerr').textContent = 'Type your email above, then click "Forgot password?" again.'; $('#lemail').focus(); return; }
      const r = await api('/api/forgot', { email });
      $('#lerr').textContent = r.ok ? '' : (r.data.error || 'Could not send the email.');
      if (r.ok) toast('Check your email – click the link in it to choose a new password.');
    };
    $('#registerForm').onsubmit = async e => {
      e.preventDefault();
      if ($('#rpass').value !== $('#rpass2').value) { $('#rerr').textContent = 'The two passwords are not the same.'; return; }
      const r = await api('/api/register', {
        name: $('#rname').value.trim(), email: $('#remail').value, password: $('#rpass').value, importLegacy: !!$('#legacy')?.checked,
      });
      if (!r.ok) { $('#rerr').textContent = r.data.error || 'Could not create the account.'; return; }
      openProfile(r.data.profile, r.data.token);
      toast(`Welcome ${r.data.profile.name}!`);
    };

    // Known profile: click -> password box (or set email + password for profiles made before accounts existed).
    const openUnlock = wrap => {
      app.querySelectorAll('.unlock').forEach(f => { f.classList.add('hidden'); f.innerHTML = ''; });
      const p = list.find(x => x.id === wrap.dataset.id);
      const f = wrap.querySelector('.unlock');
      f.classList.remove('hidden');
      if (p.hasPassword) {
        f.innerHTML = `${pwField('upass', 'Password for ' + esc(p.name), 'current-password')}
          <button class="btn">Continue</button><div class="err"></div>`;
        f.onsubmit = async e => {
          e.preventDefault();
          const r = await api('/api/login', { id: p.id, password: f.querySelector('#upass').value });
          if (r.ok) return openProfile(r.data.profile, r.data.token);
          f.querySelector('.err').textContent = r.data.error || 'Wrong password.';
          f.querySelector('#upass').select();
        };
      } else {
        f.innerHTML = `<p class="sub" style="margin:0">This profile was made before accounts existed – add an email and password to protect it.</p>
          <input class="type-in" type="email" id="semail" placeholder="Email" autocomplete="username" required>
          ${pwField('spass', 'New password (min. 6 characters)', 'new-password')}
          ${pwField('spass2', 'Repeat password', 'new-password')}
          <button class="btn">Save &amp; continue</button><div class="err"></div>`;
        f.onsubmit = async e => {
          e.preventDefault();
          if (f.querySelector('#spass').value !== f.querySelector('#spass2').value) { f.querySelector('.err').textContent = 'The two passwords are not the same.'; return; }
          const r = await api(`/api/profiles/${p.id}/setup`, { email: f.querySelector('#semail').value, password: f.querySelector('#spass').value });
          if (r.ok) return openProfile(r.data.profile, r.data.token);
          f.querySelector('.err').textContent = r.data.error || 'Could not save.';
        };
      }
      f.querySelector('input').focus();
    };
    app.querySelectorAll('.profile-wrap').forEach(w => { w.querySelector('.profile').onclick = () => openUnlock(w); });
    const focusWrap = focusId && app.querySelector(`.profile-wrap[data-id="${focusId}"]`);
    if (focusWrap) openUnlock(focusWrap);
    else if (!list.length) $('#rname').focus();
  }

  function renderNewPassword() {                        // online: opened from the "reset password" email
    view = 'profiles'; footer.className = 'footer hidden'; document.onkeydown = null;
    document.body.classList.add('no-profile'); updateTop();
    app.innerHTML = `<div class="session"><h1>Choose a new password</h1>
      <p class="sub">Your progress stays as it is – only the password changes.</p>
      <form class="card new-profile" id="npForm">
        ${pwField('np1', 'New password (min. 6 characters)', 'new-password')}
        ${pwField('np2', 'Repeat new password', 'new-password')}
        <div class="err" id="nperr"></div>
        <button class="btn big">Save password &amp; log in</button>
      </form></div>`;
    $('#np1').focus();
    $('#npForm').onsubmit = async e => {
      e.preventDefault();
      if ($('#np1').value !== $('#np2').value) { $('#nperr').textContent = 'The two passwords are not the same.'; return; }
      const r = await api('/api/set-password', { password: $('#np1').value });
      if (!r.ok) { $('#nperr').textContent = r.data.error || 'Could not save the password.'; return; }
      openProfile(r.data.profile, r.data.token);
      toast('New password saved ✓');
    };
  }

  /* ---------------- home / dashboard ---------------- */
  function renderHome() {
    const pool = scoped();
    const due = dueList(pool).length;
    const fresh = newList(pool).length;
    const weakCount = WORDS.filter(w => isWeak(w.id)).length;
    // "in revision" = was slow at some point and has not climbed back to "familiar" yet
    const revising = WORDS.filter(w => { const p = prog(w.id); return p?.seen && p.slow > 0 && p.box < 3; }).length;
    const counts = { new: 0, learning: 0, familiar: 0, mastered: 0 };
    WORDS.forEach(w => counts[status(w.id)]++);
    const total = WORDS.length;
    const d = day();
    const goalPct = Math.min(100, pct(d.xp, S.settings.dailyGoal));

    const typeRows = TYPES.map(([t, label]) => {
      const ws = WORDS.filter(w => w.type === t);
      let r = 0, x = 0, m = 0, seen = 0;
      ws.forEach(w => { const p = prog(w.id); if (p) { r += p.right; x += p.wrong; if (p.seen) seen++; } if (status(w.id) === 'mastered') m++; });
      return `<tr><td>${label}</td><td class="num">${seen}/${ws.length}</td><td class="num">${m}</td>
        <td class="num">${r + x ? pct(r, r + x) + '%' : '–'}</td>
        <td><div class="mini-bar"><div style="width:${pct(m, ws.length)}%"></div></div></td></tr>`;
    }).join('');

    const lessonRows = LESSONS.map(l => {
      const ws = WORDS.filter(w => w.lesson === l.id);
      const m = ws.filter(w => status(w.id) === 'mastered').length;
      const s = ws.filter(w => status(w.id) !== 'new').length;
      return `<tr class="lesson-row" data-lesson="${l.id}" title="Practice this lesson">
        <td><b>L${l.id}</b> ${esc(l.name)}</td><td class="num">${s}/${ws.length}</td><td class="num">${m}</td>
        <td><div class="mini-bar"><div style="width:${pct(m, ws.length)}%"></div></div></td></tr>`;
    }).join('');

    // last 14 days chart
    const cols = []; let maxN = 1;
    for (let i = 13; i >= 0; i--) { const k = addDays(today(), -i); const v = S.days[k] || { right: 0, wrong: 0 }; maxN = Math.max(maxN, v.right + v.wrong); cols.push([k, v]); }
    const chart = cols.map(([k, v]) => {
      const n = v.right + v.wrong;
      return `<div class="col" title="${k}: ${v.right} right, ${v.wrong} wrong">
        <div class="acc">${n ? pct(v.right, n) + '%' : ''}</div>
        <div class="stack" style="height:${Math.max(n ? 4 : 2, 100 * n / maxN)}%">
          <div class="c" style="flex:${v.right}"></div><div class="w" style="flex:${v.wrong}"></div>
          ${n ? '' : '<div style="flex:1;background:var(--line)"></div>'}
        </div>
        <div class="lbl">${k.slice(8)}.${k.slice(5, 7)}</div></div>`;
    }).join('');

    const weakest = WORDS.filter(w => isWeak(w.id)).sort((a, b) => weakScore(b.id) - weakScore(a.id)).slice(0, 10);
    const yesterday = S.days[addDays(today(), -1)];
    let compare = '';
    if (yesterday && (yesterday.right + yesterday.wrong) && (d.right + d.wrong)) {
      const a = pct(d.right, d.right + d.wrong), b = pct(yesterday.right, yesterday.right + yesterday.wrong);
      compare = ` · accuracy ${a}% (yesterday ${b}%)${a >= b ? ' ' + ic('trend', 'ok') : ''}`;
    }

    app.innerHTML = `
      <h1>Guten Tag${PROFILE ? ', ' + esc(PROFILE.name) : ''}!</h1>
      <div class="overview">
        <div title="Seen for the first time today"><b>${d.newWords}</b><span>new today</span></div>
        <div title="Practised at least once"><b>${total - counts.new}<small class="of"> / ${total}</small></b><span>words started</span></div>
        <div class="o" title="Answered wrong – back today and tomorrow"><b>${counts.learning - revising}</b><span>to re-learn</span></div>
        <div class="r" title="Right, but after 8 s – back tomorrow"><b>${revising}</b><span>in revision</span></div>
        <div class="b" title="Right in 6–8 s – back in 4 days"><b>${counts.familiar}</b><span>familiar</span></div>
        <div class="g" title="Right in under 6 s – back in 16 days"><b>${counts.mastered}</b><span>mastered</span></div>
        <div title="Not seen yet"><b>${counts.new}</b><span>not started</span></div>
      </div>

      <div class="card hero">
        <div class="goal">
          <h2>Daily goal: ${d.xp} / ${S.settings.dailyGoal} XP ${goalPct >= 100 ? ic('check', 'ok') : ''}</h2>
          <div class="bar"><div class="y" style="width:${goalPct}%"></div></div>
          <div class="legend"><span>Today: ${d.right} right (${d.slow || 0} of them slow → revision) · ${d.wrong} wrong · ${d.newWords} new words${compare}</span></div>
        </div>
      </div>

      <div class="actions" style="margin-bottom:18px">
        <button class="action primary" id="start"><span class="ico">${ic('play')}</span><b>Start lesson</b>
          <span>${due} to review · ${fresh} new words left</span></button>
        <button class="action" id="mistakes" ${weakCount ? '' : 'disabled'}><span class="ico">${ic('target')}</span><b>Practice weak words</b>
          <span>${weakCount} words – mistakes &amp; slow answers</span></button>
        <button class="action" id="articles"><span class="ico">${ic('layers')}</span><b>der · die · das</b>
          <span>Drill noun genders</span></button>
        <button class="action" id="check" ${counts.familiar ? '' : 'disabled'}><span class="ico">${ic('zap')}</span><b>Mastery check</b>
          <span>${counts.familiar} familiar words – right within 6 s = mastered</span></button>
      </div>

      <div class="card">
        <h2>Overall progress</h2>
        <div class="bar">
          <div class="g" style="width:${pct(counts.mastered, total)}%"></div>
          <div class="b" style="width:${pct(counts.familiar, total)}%"></div>
          <div class="o" style="width:${pct(counts.learning, total)}%"></div>
        </div>
        <div class="legend">
          <span><i style="background:var(--green)"></i>Mastered ${counts.mastered}</span>
          <span><i style="background:var(--blue)"></i>Familiar ${counts.familiar}</span>
          <span><i style="background:var(--orange)"></i>Still learning ${counts.learning}</span>
          <span><i style="background:var(--line)"></i>Not started ${counts.new}</span>
        </div>
      </div>

      <div class="grid two">
        <div class="card"><h2>By word type</h2>
          <table><tr><th>Type</th><th class="num">Seen</th><th class="num">Mastered</th><th class="num">Accuracy</th><th></th></tr>${typeRows}</table></div>
        <div class="card"><h2>By lesson <span class="word-note">(click to practice)</span></h2>
          <table><tr><th>Lesson</th><th class="num">Seen</th><th class="num">Mastered</th><th></th></tr>${lessonRows}</table></div>
      </div>

      <div class="grid two">
        <div class="card"><h2>Last 14 days</h2><div class="chart">${chart}</div>
          <div class="legend"><span><i style="background:var(--green)"></i>Right</span><span><i style="background:var(--red)"></i>Wrong</span></div></div>
        <div class="card"><h2>Words that trip you up</h2>
          ${weakest.length ? `<ul class="weak-list">${weakest.map(w => { const p = prog(w.id); return `<li><span>${display(w)} – ${esc(w.en)}</span><span class="cnt">${[p.wrong ? `<b class="c-bad">✗ ${p.wrong}</b>` : '', p.slow ? `<b class="c-slow">${ic('clock')} ${p.slow}</b>` : '', p.right ? `<b class="c-ok">✓ ${p.right}</b>` : ''].filter(Boolean).join(' · ')}</span></li>`; }).join('')}</ul>
            <div class="legend"><span><b class="c-bad">✗</b> wrong · <b class="c-slow">${ic('clock')}</b> right but slow · <b class="c-ok">✓</b> right</span></div>`
            : '<p class="sub">No mistakes yet. Start a lesson!</p>'}</div>
      </div>`;

    $('#start').onclick = () => startSession('learn');
    $('#mistakes').onclick = () => startSession('mistakes');
    $('#articles').onclick = () => startSession('articles');
    $('#check').onclick = () => startSession('check');
    app.querySelectorAll('.lesson-row').forEach(r => r.onclick = () => startSession('learn', { lesson: +r.dataset.lesson }));
  }

  /* ---------------- session ---------------- */
  let session = null;

  function startSession(mode, opts = {}) {
    const words = buildSession(mode, opts);
    if (!words.length) { toast('Nothing to practice here – check your Settings filters.'); return; }
    session = {
      mode, queue: words.map(w => makeQuestion(w, mode, false)), done: 0, total: words.length,
      right: 0, wrong: 0, slowN: 0, xp: 0, missed: new Map(), retries: {}, unsure: new Set(), pending: null,
    };
    nextQuestion();
  }

  function nextQuestion() {
    if (!session.queue.length) return endSession();
    session.q = session.queue.shift();
    session.answer = null; session.checked = false; session.timedOut = false;
    renderQuestion();
  }

  function renderQuestion() {
    const { q } = session;
    const w = q.w;
    const progress = pct(session.done, session.total + Object.values(session.retries).reduce((a, b) => a + b, 0));
    const badge = q.retry === 'again' ? '<span class="badge-retry">ONE MORE TIME</span>'
      : q.retry ? '<span class="badge-retry">TRY AGAIN</span>' : q.isNew ? '<span class="badge-new">NEW WORD</span>' : '';
    const spk = `<button class="speak" id="spk" title="Listen" aria-label="Listen">${ic('volume')}</button>`;
    let body = '';

    if (q.kind === 'mc-de') {
      body = `<p class="q-kind">What does this mean? ${badge}</p>
        <div class="q-word ${w.type === 'sentence' ? 'small' : ''}">${spk}${display(w)}</div>
        <div class="options">${q.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${i + 1}</span>${esc(o.en)}</button>`).join('')}</div>`;
    } else if (q.kind === 'mc-en') {
      body = `<p class="q-kind">Pick the German for… ${badge}</p>
        <div class="q-word ${w.type === 'sentence' ? 'small' : ''}">“${esc(w.en)}”</div>
        <div class="options">${q.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${i + 1}</span>${display(o)}</button>`).join('')}</div>`;
    } else if (q.kind === 'article') {
      body = `<p class="q-kind">der, die or das? ${badge}</p>
        <div class="q-word">${spk}___ ${esc(w.de)}</div><p class="hint-note">${esc(w.en)}</p>
        <div class="options three">${['der', 'die', 'das'].map((a, i) => `<button class="opt art-opt" data-a="${a}"><span class="art ${a}">${a}</span></button>`).join('')}</div>`;
    } else if (q.kind === 'type') {
      body = `<p class="q-kind">Write this in German ${badge}</p>
        <div class="q-word small">“${esc(w.en)}”</div>
        ${w.type === 'noun' ? '<p class="hint-note">Include the article (der/die/das) for bonus practice – optional.</p>' : ''}
        <input class="type-in" id="typed" autocomplete="off" spellcheck="false" placeholder="Type in German…">
        <div class="umlauts">${['ä', 'ö', 'ü', 'ß'].map(c => `<button data-c="${c}">${c}</button>`).join('')}</div>`;
    } else if (q.kind === 'build') {
      body = `<p class="q-kind">Build this sentence in German ${badge}</p>
        <div class="q-word small">“${esc(w.en)}”</div>
        <div class="tiles-answer" id="ans"></div>
        <div class="tiles-bank">${q.tiles.map((t, k) => `<button class="tile" data-k="${k}">${esc(t.t)}</button>`).join('')}</div>`;
    }

    app.innerHTML = `<div class="session">
      <div class="sess-top"><button class="x" id="quit" title="Quit" aria-label="Quit">${ic('x')}</button>
        <div class="bar"><div class="g" style="width:${progress}%"></div></div>
        <div class="timer" id="timer" title="Seconds left"><div class="tbar"></div><span></span></div></div>
      ${body}</div>`;

    $('#quit').onclick = () => { if (confirm('Quit this lesson? Answers so far are saved.')) { commitPending(); session = null; go('home'); } };
    const spkBtn = $('#spk'); if (spkBtn) spkBtn.onclick = () => speak(plain(w));
    if (S.settings.autoSpeak && (q.kind === 'mc-de' || q.kind === 'article')) speak(q.kind === 'article' ? w.de : plain(w));

    // footer: skip + check
    footer.className = 'footer';
    footer.firstElementChild.innerHTML = `<button class="btn ghost" id="skip">I don't know</button>
      <button class="btn" id="check" disabled>Check</button>`;
    $('#skip').onclick = () => check(true);
    $('#check').onclick = () => check(false);
    const ready = v => { session.answer = v; $('#check').disabled = v === null || v === ''; };

    if (q.kind === 'mc-de' || q.kind === 'mc-en') {
      app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        app.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); ready(+b.dataset.i);
      });
    } else if (q.kind === 'article') {
      app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        app.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); ready(b.dataset.a);
      });
    } else if (q.kind === 'type') {
      const inp = $('#typed'); inp.focus();
      inp.oninput = () => ready(inp.value.trim());
      app.querySelectorAll('.umlauts button').forEach(b => b.onclick = () => {
        const s = inp.selectionStart, e = inp.selectionEnd;
        inp.value = inp.value.slice(0, s) + b.dataset.c + inp.value.slice(e);
        inp.focus(); inp.setSelectionRange(s + 1, s + 1); ready(inp.value.trim());
      });
    } else if (q.kind === 'build') {
      const order = [];
      const ans = $('#ans');
      const redraw = () => {
        ans.innerHTML = order.map((k, pos) => `<button class="tile" data-pos="${pos}">${esc(q.tiles[k].t)}</button>`).join('');
        app.querySelectorAll('.tiles-bank .tile').forEach(b => b.classList.toggle('used', order.includes(+b.dataset.k)));
        ans.querySelectorAll('.tile').forEach(b => b.onclick = () => { if (session.checked) return; order.splice(+b.dataset.pos, 1); redraw(); });
        ready(order.length ? order.map(k => q.tiles[k].t).join(' ') : null);
      };
      app.querySelectorAll('.tiles-bank .tile').forEach(b => b.onclick = () => { if (session.checked) return; order.push(+b.dataset.k); redraw(); });
    }

    document.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); if (session.checked) $('#next')?.click(); else if (!$('#check').disabled) check(false); return; }
      if (session.checked || q.kind === 'type') return;
      const n = parseInt(e.key, 10);
      const opts = app.querySelectorAll('.options .opt');
      if (n >= 1 && n <= opts.length) opts[n - 1].click();
    };
    startTimer(q);
  }

  /* ---------------- countdown per question ---------------- */
  // Default 12 s per word (sentences get 8 s more). Time up = "I don't know" (counted as wrong).
  // The clock pauses while the app's tab is hidden.
  let timerId = null;
  const timerSecs = q => { const s = S.settings.timerSecs; return s > 0 ? s + (q.w.type === 'sentence' ? 8 : 0) : 0; };
  const stopTimer = () => { clearInterval(timerId); timerId = null; };
  function elapsed() {
    const t = session?.t;
    return t ? t.used + (t.from == null ? 0 : performance.now() - t.from) : 0;
  }
  function startTimer(q) {
    stopTimer();
    const t = session.t = { used: 0, from: performance.now(), limit: timerSecs(q) * 1000 };
    const el = $('#timer');
    if (!t.limit) { el?.remove(); return; }
    const draw = () => {
      const left = t.limit - elapsed();
      el.querySelector('span').textContent = Math.max(0, Math.ceil(left / 1000));
      el.querySelector('.tbar').style.width = Math.max(0, 100 * left / t.limit) + '%';
      el.classList.toggle('low', left < 4000);
      return left;
    };
    draw();
    timerId = setInterval(() => {
      if (!session || session.t !== t || session.checked) return stopTimer();
      if (draw() <= 0) { stopTimer(); session.timedOut = true; check(true); }
    }, 100);
  }
  document.addEventListener('visibilitychange', () => {
    const t = session?.t;
    if (!t || session.checked) return;
    if (document.hidden && t.from != null) { t.used += performance.now() - t.from; t.from = null; }
    else if (!document.hidden && t.from == null) t.from = performance.now();
  });

  // A correct answer is saved when you press Continue, so "I wasn't sure" / "I knew it" can still change it.
  function commitPending() {
    const pnd = session?.pending;
    if (!pnd) return;
    session.pending = null;
    record(pnd.w.id, true, pnd.unsure, pnd.ms, pnd.fast && !pnd.unsure);
    session.right++;                                     // slow is still RIGHT – never counted as wrong
    if (pnd.unsure) {
      // slow = needs revision: half XP, and one more time later in this lesson (then again tomorrow)
      session.slowN++;
      session.unsure.add(pnd.w.id);
      if (!session.retries[pnd.w.id] && session.queue.length) {
        session.retries[pnd.w.id] = 1;
        const at = Math.min(session.queue.length, 2 + (Math.random() * 3 | 0));
        session.queue.splice(at, 0, makeQuestion(pnd.w, session.mode, 'again'));
      }
    }
    const gained = pnd.unsure || pnd.retry ? 5 : 10;
    session.xp += gained; day().xp += gained; save();
    updateTop();
  }

  function check(skipped) {
    if (session.checked) return;
    session.checked = true;
    stopTimer();
    const { q } = session;
    const w = q.w;
    let correct = false, almost = false;
    if (!skipped) {
      const a = session.answer;
      if (q.kind === 'mc-de') correct = meaningKey(q.options[a].en) === meaningKey(w.en);
      else if (q.kind === 'mc-en') correct = norm(q.options[a].de) === norm(w.de);
      else if (q.kind === 'article') correct = a === w.art;
      else if (q.kind === 'build') correct = norm(a) === norm(w.de);
      else if (q.kind === 'type') {
        const strip = s => norm(s).replace(/^(der|die|das) /, '');
        const accepted = [w.de, ...w.de.split('/')].map(strip);
        const typed = strip(a);
        correct = accepted.includes(typed);
        if (!correct && typed.length > 4 && accepted.some(x => lev(typed, x) === 1)) { correct = true; almost = true; }
        if (correct && w.art) {
          const m = norm(a).match(/^(der|die|das) /);
          if (m && m[1] !== w.art) almost = 'article';
        }
      }
    }

    const ms = elapsed();
    const limit = timeLimit(q);
    // Away from the screen for over a minute? Then the time says nothing – use the buttons instead.
    const slow = correct && ms > limit && ms < 60000;
    // In-lesson repeats ("TRY AGAIN" / "ONE MORE TIME") never make a word mastered – you just saw the answer.
    const fast = correct && !q.retry && ms <= masterLimit(q);
    if (correct) session.pending = { w, unsure: slow, fast, ms: ms < 60000 ? ms : null, retry: !!q.retry };
    else record(w.id, false, false, ms < 60000 ? ms : null);
    if (!correct) {
      session.wrong++; session.missed.set(w.id, (session.missed.get(w.id) || 0) + 1);
      // Duolingo-style: the word comes back later in this same lesson (max twice).
      const r = session.retries[w.id] || 0;
      if (r < 2) {
        session.retries[w.id] = r + 1;
        const at = Math.min(session.queue.length, 2 + (Math.random() * 3 | 0));
        session.queue.splice(at, 0, makeQuestion(w, session.mode, true));
      }
    }
    session.done++;

    // mark options
    app.querySelectorAll('.opt').forEach(b => {
      let isRight = false;
      if (b.dataset.i !== undefined) {
        const o = q.options[+b.dataset.i];
        isRight = q.kind === 'mc-de' ? meaningKey(o.en) === meaningKey(w.en) : norm(o.de) === norm(w.de);
      } else if (b.dataset.a) isRight = b.dataset.a === w.art;
      if (isRight) b.classList.add('right'); else if (b.classList.contains('sel')) b.classList.add('wrong');
      b.disabled = true;
      // After answering, every option shows what it is, so you learn from the wrong ones too.
      if (b.dataset.i !== undefined) {
        const o = q.options[+b.dataset.i];
        const src = o.bank ? ' <i class="bank">(extra word – not in your notes)</i>' : '';
        b.insertAdjacentHTML('beforeend', `<span class="opt-info">${q.kind === 'mc-de' ? '= ' + display(o) : '= ' + esc(o.en)}${src}</span>`);
      }
    });
    const inp = $('#typed'); if (inp) inp.disabled = true;
    // The wrong option you picked: what does it actually mean?
    let pickedLine = '';
    if (!correct && !skipped && (q.kind === 'mc-de' || q.kind === 'mc-en')) {
      const o = q.options[session.answer];
      pickedLine = `You picked <b>${display(o)}</b> = ${esc(o.en)}${o.bank ? ' <i class="bank">(extra word – not in your notes)</i>' : ''}`;
    }

    const answerLine = `${display(w)} = ${esc(w.en)}`;
    let title = correct ? ['Richtig!', 'Super!', 'Sehr gut!', 'Perfekt!'][Math.random() * 4 | 0]
      : session.timedOut ? `${ic('clock')} Time's up!` : (skipped ? 'Here is the answer:' : 'Not quite…');
    let extra = '';
    if (almost === true) extra = `Small typo – correct spelling: <b>${esc(w.de)}</b>`;
    if (almost === 'article') extra = `Word is right, but the article is <b class="art ${w.art}">${w.art}</b>`;
    const secs = (ms / 1000).toFixed(1);
    const drawFooter = () => {
      const unsure = correct && session.pending?.unsure;
      footer.className = 'footer ' + (correct ? (unsure ? 'ok unsure' : 'ok') : 'bad');
      footer.firstElementChild.innerHTML = `<div class="fb">
        <div class="t">${correct && unsure ? `Richtig – but slow, so it goes to revision ${ic('repeat')}` : title}</div>
        <div class="d">${answerLine}</div>
        ${pickedLine ? `<div class="n">${ic('xcircle', 'bad')} ${pickedLine}</div>` : ''}
        ${extra ? `<div class="n">${extra}</div>` : ''}
        ${w.note ? `<div class="n">${ic('note')} <b>Note:</b> ${esc(w.note)}</div>` : ''}
        ${w.tip ? `<div class="n tip">${ic('pencil')} <b>Tip:</b> ${esc(w.tip)}</div>` : ''}
        ${correct ? `<div class="n">${ic('clock')} ${secs} s · ${unsure
            ? `more than ${limit / 1000} s – counted as <b>right</b>, and you'll revise it again in this lesson and tomorrow. <button class="linkbtn" id="toggleSure">I knew it ✓</button>`
            : `${session.pending.fast ? `${ic('zap')} under ${masterLimit(q) / 1000} s – <b>mastered!</b> ` : ''}<button class="linkbtn" id="toggleSure">I wasn't sure – revise it ${ic('repeat')}</button>`}</div>`
          : '<div class="n">You will see this again soon.</div>'}</div>
        <button class="btn ${correct ? '' : 'red'}" id="next">Continue</button>`;
      $('#next').onclick = () => { commitPending(); nextQuestion(); };
      const t = $('#toggleSure');
      if (t) t.onclick = () => { session.pending.unsure = !session.pending.unsure; drawFooter(); };
      $('#next').focus();
    };
    drawFooter();
    if (S.settings.autoSpeak && q.kind !== 'mc-de' && q.kind !== 'article') speak(plain(w));
  }

  function endSession() {
    const s = session; session = null;
    document.onkeydown = null;
    S.sessions.push({ at: new Date().toLocaleString('sv-SE'), mode: s.mode, questions: s.right + s.wrong, right: s.right, wrong: s.wrong, slowRight: s.slowN, xp: s.xp });
    save();
    const acc = pct(s.right, s.right + s.wrong);   // slow answers are right (they only go to revision)
    const missed = [...s.missed.keys()].map(id => BY_ID[id]);
    const unsure = [...s.unsure].filter(id => !s.missed.has(id)).map(id => BY_ID[id]);
    const d = day();
    app.innerHTML = `<div class="session end">
      <div class="big">${ic(acc >= 90 ? 'trophy' : acc >= 70 ? 'star' : 'trend')}</div>
      <h1>${acc >= 90 ? 'Ausgezeichnet!' : acc >= 70 ? 'Gut gemacht!' : 'Weiter so – practice makes perfect!'}</h1>
      <div class="stats-row">
        <div class="stat-box"><b style="color:var(--gold)">+${s.xp}</b><span>XP</span></div>
        <div class="stat-box"><b style="color:var(--green)">${acc}%</b><span>Accuracy</span></div>
        <div class="stat-box"><b style="color:var(--orange)">${streak()}</b><span>Day streak</span></div>
      </div>
      <p class="sub">Daily goal: ${d.xp} / ${S.settings.dailyGoal} XP ${d.xp >= S.settings.dailyGoal ? ic('check', 'ok') + ' reached!' : ''}</p>
      ${missed.length ? `<div class="card" style="text-align:left"><h2>Review these (${missed.length})</h2>
        <ul class="weak-list">${missed.map(w => `<li><span>${display(w)}</span><span>${esc(w.en)}</span></li>`).join('')}</ul></div>` : ''}
      ${unsure.length ? `<div class="card" style="text-align:left"><h2>${ic('repeat')} Right, but slow – revision list (${unsure.length})</h2>
        <p class="sub" style="margin:-6px 0 8px">Not wrong! These come back tomorrow until you recognise them quickly.</p>
        <ul class="weak-list">${unsure.map(w => `<li><span>${display(w)}</span><span>${esc(w.en)}</span></li>`).join('')}</ul></div>` : ''}
    </div>`;
    footer.className = 'footer';
    footer.firstElementChild.innerHTML = `<button class="btn ghost" id="home">Home</button>
      <button class="btn" id="again">Next lesson</button>`;
    $('#home').onclick = () => go('home');
    $('#again').onclick = () => startSession(['articles', 'check'].includes(s.mode) ? s.mode : 'learn');
    updateTop();
  }

  /* ---------------- browse ---------------- */
  function renderBrowse() {
    app.innerHTML = `<h1>All words</h1><p class="sub">${WORDS.length} entries from your A1 document. Click ${ic('volume')} to hear a word.
      Meanings and ${ic('note')} notes in English; ${ic('pencil')} lines are extra tips.</p>
      <div class="filters">
        <input id="q" placeholder="Search German or meaning…">
        <select id="fl"><option value="">All lessons</option>${LESSONS.map(l => `<option value="${l.id}">L${l.id} ${esc(l.name)}</option>`).join('')}</select>
        <select id="ft"><option value="">All types</option>${TYPES.map(([t, l]) => `<option value="${t}">${l}</option>`).join('')}</select>
        <select id="fs"><option value="">Any status</option><option>new</option><option>learning</option><option>familiar</option><option>mastered</option><option value="weak">weak (mistakes)</option></select>
      </div>
      <div class="card" style="padding:8px 14px"><table id="tbl"></table></div>`;
    const draw = () => {
      const q = norm($('#q').value), fl = $('#fl').value, ft = $('#ft').value, fs = $('#fs').value;
      const rows = WORDS.filter(w =>
        (!q || norm(plain(w)).includes(q) || norm(w.en).includes(q)) &&
        (!fl || w.lesson === +fl) && (!ft || w.type === ft) &&
        (!fs || (fs === 'weak' ? isWeak(w.id) : status(w.id) === fs)));
      $('#tbl').innerHTML = `<tr><th></th><th>German</th><th>Meaning</th><th>Type</th><th>Status</th><th class="num">✓ / ✗ / ${ic('clock')}</th><th class="num">Avg time</th></tr>` +
        rows.map(w => {
          const p = prog(w.id), st = status(w.id);
          return `<tr><td><button class="speak" data-say="${esc(plain(w))}" style="font-size:14px;padding:2px 7px" aria-label="Listen">${ic('volume')}</button></td>
            <td>${display(w)}${w.note ? `<div class="word-note">${ic('note')} ${esc(w.note)}</div>` : ''}</td>
            <td>${esc(w.en)}${w.tip ? `<div class="word-note tip">${ic('pencil')} ${esc(w.tip)}</div>` : ''}</td><td class="word-note">L${w.lesson} · ${TYPE_LABEL[w.type]}</td>
            <td><span class="tag ${st}">${st}</span>${isWeak(w.id) ? ' <span class="tag weak">weak</span>' : ''}</td>
            <td class="num">${p ? `${p.right} / ${p.wrong} / ${p.slow || 0}` : '–'}</td>
            <td class="num">${p?.ms ? (p.ms / 1000).toFixed(1) + ' s' : '–'}</td></tr>`;
        }).join('') + (rows.length ? '' : '<tr><td colspan="7" class="sub">No words match.</td></tr>');
      app.querySelectorAll('[data-say]').forEach(b => b.onclick = () => speak(b.dataset.say));
    };
    ['q', 'fl', 'ft', 'fs'].forEach(id => $('#' + id).oninput = draw);
    draw();
  }

  /* ---------------- settings ---------------- */
  function renderSettings() {
    const st = S.settings;
    app.innerHTML = `<h1>Settings</h1><p class="sub">${PROFILE
        ? (CLOUD ? `Profile <b>${esc(PROFILE.name)}</b> – progress is saved automatically in your online account, so it is the same on every device.`
          : `Profile <b>${esc(PROFILE.name)}</b> – progress is saved automatically in <code>data/profiles/${PROFILE.id}.json</code> (plus a daily backup in <code>data/backups/</code>).`)
        : 'Progress is only saved in this browser. Start the app with <b>Start A1 German.bat</b> to save it in a file under your name.'}</p>
      <div class="card settings">
        <label>Daily goal (XP – 10 per right answer, 500 ≈ 50 right answers) <input type="number" id="goal" min="10" step="10" value="${st.dailyGoal}"></label>
        <label>Questions per lesson <input type="number" id="ssize" min="5" max="50" value="${st.sessionSize}"></label>
        <label><span>Seconds per question (sentences get 8 more · 0 = no timer)<br>
          <span class="word-note">When time runs out the word counts as "I don't know".</span></span>
          <input type="number" id="tsecs" min="0" max="120" value="${st.timerSecs}"></label>
        <label>Auto-play German pronunciation <input type="checkbox" id="auto" ${st.autoSpeak ? 'checked' : ''}></label>
        <label><span>Quick answer = within this many seconds (sentences get 8 more · 0 = off)<br>
          <span class="word-note">Right but slower → still right, but the word goes to revision (again in this lesson and tomorrow).
          You can change it after answering with "I knew it" / "I wasn't sure".</span></span>
          <input type="number" id="ksecs" min="0" max="120" value="${st.knownSecs}"></label>
        ${germanVoices().length ? `<label>German voice
            <span><select id="voice">${germanVoices().map(v => `<option ${v === currentVoice() ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
            <button class="speak" id="vtest" title="Test" aria-label="Test voice">${ic('volume')}</button></span></label>`
          : `<p class="sub" style="margin:10px 0 0">${ic('mute')} This browser has <b>no German voice</b>, so sound is switched off
             (an English voice would pronounce German wrongly). Open the app in <b>Google Chrome</b> (has "Google Deutsch")
             or <b>Microsoft Edge</b>, or add German speech in Windows: Settings → Time &amp; Language → Speech → Add voices → Deutsch.</p>`}
      </div>
      <div class="card"><h2>Practice these lessons</h2><div class="chips" id="lchips">
        ${LESSONS.map(l => `<button class="chip ${st.lessons.includes(l.id) ? 'on' : ''}" data-l="${l.id}">L${l.id} ${esc(l.name)}</button>`).join('')}</div>
        <h2 style="margin-top:18px">Practice these word types</h2><div class="chips" id="tchips">
        ${TYPES.map(([t, l]) => `<button class="chip ${st.types.includes(t) ? 'on' : ''}" data-t="${t}">${l}</button>`).join('')}</div></div>
      <div class="card"><h2>Backup</h2>
        <div class="actions">
          <button class="btn blue" id="exp">Export progress</button>
          <label class="btn ghost" style="text-align:center">Import progress<input type="file" id="imp" accept=".json" hidden></label>
          <button class="btn red" id="reset">Reset all progress</button>
        </div></div>`;
    const num = (id, key, min) => $('#' + id).onchange = e => { st[key] = Math.max(min, parseInt(e.target.value, 10) || min); save(); toast('Saved'); };
    num('goal', 'dailyGoal', 10); num('ssize', 'sessionSize', 5); num('tsecs', 'timerSecs', 0); num('ksecs', 'knownSecs', 0);
    $('#auto').onchange = e => { st.autoSpeak = e.target.checked; save(); };
    if ($('#voice')) {
      $('#voice').onchange = e => { st.voiceName = e.target.value; save(); speak('Guten Tag! Wie geht es Ihnen?'); };
      $('#vtest').onclick = () => speak('Guten Tag! Der Tisch, die Lampe, das Bett.');
    }
    app.querySelectorAll('#lchips .chip').forEach(c => c.onclick = () => {
      const id = +c.dataset.l; const on = st.lessons.includes(id);
      if (on && st.lessons.length === 1) return toast('Keep at least one lesson');
      st.lessons = on ? st.lessons.filter(x => x !== id) : [...st.lessons, id]; save(); c.classList.toggle('on');
    });
    app.querySelectorAll('#tchips .chip').forEach(c => c.onclick = () => {
      const t = c.dataset.t; const on = st.types.includes(t);
      if (on && st.types.length === 1) return toast('Keep at least one type');
      st.types = on ? st.types.filter(x => x !== t) : [...st.types, t]; save(); c.classList.toggle('on');
    });
    $('#exp').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
      a.download = `a1-german-progress-${PROFILE ? PROFILE.id + '-' : ''}${today()}.json`; a.click();
    };
    $('#imp').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => { const d = JSON.parse(t); if (!d.words || !d.days) throw 0; loadState(d); save(); toast('Progress imported'); go('home'); })
        .catch(() => toast('That file is not a valid progress backup'));
    };
    $('#reset').onclick = () => { if (confirm('Delete ALL progress? This cannot be undone.')) { S = defaults(); save(); go('home'); } };
  }

  /* ---------------- start ---------------- */
  if (SERVER) {
    if (CLOUD && window.A1_RECOVERY) renderNewPassword();
    else resumeLogin().then(ok => { if (!ok) renderProfiles(); });
  } else {
    // Opened directly as a file: old browser-only mode. Offer to hand this progress to the file-based app.
    try { loadState(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { loadState({}); }
    save();
    go('home');
    const practiced = Object.values(S.words).filter(p => p.seen).length;
    const banner = document.createElement('div');
    banner.className = 'card banner';
    banner.innerHTML = `<b>New:</b> save your progress in a file under your name – close this tab and open
      <b>Start A1 German.bat</b>.${practiced ? ` <br>Your ${practiced} practiced words here can come along:
      first start the .bat, then click <button class="btn blue" id="sendLegacy">Send my progress to the app</button>` : ''}`;
    app.prepend(banner);
    const b = $('#sendLegacy');
    if (b) b.onclick = () => fetch('http://127.0.0.1:8765/api/legacy', {
      method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(S),
    }).then(() => toast('Sent ✓ – now create your profile in the app and tick "Bring in my earlier practice".'))
      .catch(() => toast('App not running – double-click "Start A1 German.bat" first.'));
  }
})();
