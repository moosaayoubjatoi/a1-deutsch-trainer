# A1 German App – History & How-To

This file records how the app was built so the same process can be repeated for **A2** and **B1** notes.
Keep adding to the log at the bottom whenever something changes.

---

## Folder contents

| File | What it is |
|---|---|
| `Start A1 German.bat` | **Double-click this to use the app.** Starts `server.py` and opens the app in the browser. Keep the black window open while practicing. |
| `server.py` | Tiny local server (Python standard library only, reachable only from this PC). Serves the app and saves progress files. |
| `data/profiles/<ID>.json` | One file per profile: `id`, `name`, `created`, `updated`, `progress` (words, days, settings, sessions log). |
| `data/backups/<ID>-<date>.json` | Automatic copy of each profile, once per day. |
| `distractors.js` | Extra **A1-level** words (with added meanings) used **only as wrong options** – never asked, never in progress. |
| `reset_password.py` | Forgot a password? `python reset_password.py your@email.com` sets a new one (progress untouched). |
| `index.html` | The app page. Opened directly (without the .bat) it still works, but progress then stays only in the browser. |
| `app.js` | App logic: lessons, quiz types, spaced repetition, dashboard, settings. |
| `style.css` | Look & feel (Duolingo-style). |
| `vocab.js` | The vocabulary the app uses. **Generated** – don't edit by hand, edit the source `.txt` instead. |
| `source/A1-vocab.txt` | The A1 vocabulary written out from the Word document (one line per word). |
| `source/build_vocab.py` | Turns a `*-vocab.txt` file into `vocab.js`. |
| `HISTORY.md` | This file. |

Original notes: `../A1 Vocabulary.docx` (never modified by the app).

---

## Rules agreed with the user (important for A2 / B1)

1. **English only, clean wording (changed 2026-12-03).** Meanings and notes in the app are proper English
   (German ⇄ English only, no Roman Urdu), with spelling and wrong meanings fixed. The user's original red-text
   wording is kept unchanged in `source/<level>-vocab-original-notes.txt` for history.
   For A2/B1: read the notes, translate Roman Urdu to English, fix spelling, keep the original file next to it.
2. **Tips are separate.** Extra grammar hints (plural, "don't confuse with …") go into the `tip` field and show as "✏️ Tip".
3. **Missing meanings** (word in the document with no red text) are simply filled in with the English meaning.
4. **Word pairs** like `Vater/Vati`, `Pullover/Pulli` stay as one entry (either form is accepted when typing).
   They are split only when the notes give each part its own meaning (e.g. `Ehe-/Mann` → Ehemann / Mann).
5. Don't add extra words that aren't in the notes.

---

## How the A1 document was converted

- The `.docx` contains **no text vocabulary** – every table is a **screenshot** (53 images) with the meanings typed in red
  next to each word. Headings (Lesson 1 Reisen … Lesson 6 Mixed, Nouns/Verbs/Adjectives/Others) are real text.
- Steps used:
  1. Extract the images from the `.docx` in document order (a `.docx` is a zip; images are in `word/media/`,
     their order comes from `word/document.xml`), keeping track of which lesson heading each image is under.
  2. Read every image and write each word as one line in `source/A1-vocab.txt`
     (Der/Die/Das column → article; blue tables → verbs; yellow → adjectives; green → others/sentences).
  3. Run `python source/build_vocab.py source/A1-vocab.txt vocab.js`.
  4. Open the app and test a few lessons.

### Line format of `source/*-vocab.txt`

```
#1|Reisen                                   ← new lesson: number|name
n|der|Tag|Day||                             ← type|article|German|your meaning|your note|tip
v||einsteigen|train , bus par charhna||
n|die|Miete|Rent|Warmmeite = warm rent , Kaltmeite = Cold rent|Spelling: Warmmiete, Kaltmiete
a||international|international||A          ← "A" = meaning added (missing in the notes)
```
Types: `n` noun, `v` verb, `a` adjective, `o` other, `p` sentence/phrase.

---

## Plan for A2 / B1

### ⚠️ User requirement for the next level (2026-12-03): answer options must be confusable
- In A1 the wrong options are picked loosely (same word type, same lesson preferred), so they are often totally different
  from the right answer and the right one is **obvious** – the user can pick it without thinking.
- For A2 (and B1) the wrong options must **resemble** the right answer, so the user has to think, e.g.:
  - similar spelling / sound: *Abfahrt – Ankunft – Auskunft*, *Zug – Flug*, *mieten – vermieten*, *kaufen – verkaufen*;
  - same prefix/root with different meaning: *anziehen – ausziehen – umziehen*, *aufmachen – zumachen*;
  - same topic / category: rooms with rooms, food with food, days/months with each other;
  - for nouns: same article (so the article does not give the answer away); for meanings: similar length and style.
- Wrong options **don't have to come from the user's notes**: a separate bank of extra Goethe-level
  German words (with correct meanings) may be used **only as wrong options**, never asked as questions, kept apart from
  the user's own vocabulary file and clearly marked as extra words.
- **Level limit:** extra distractor words must be at the level being learned or below (A2 app → A1/A2 words,
  B1 app → up to B1). Never C1/C2 – the user's goal is B1.
- **Explain the picked distractor:** if the user picks a wrong option that is not in their notes, the feedback must
  also say what that word means (e.g. "You picked *die Auskunft* = information"). Same for wrong options that *are*
  in their notes (show their own meaning).

- Make the notes the same way (Word document, word + red meaning) and put them in this
  `Desi Learn German` folder, e.g. `A2 Vocabulary.docx`.
- Convert the A2 notes the same way as A1, following this file.
- Recommended approach: create `source/A2-vocab.txt` with the **same format**, then add a **level switch**
  (A1 / A2 / B1) to the app so all levels live in one app and A1 progress is kept.
  Word ids are built from type + article + German word, so existing progress is never lost when vocab is rebuilt.

---

## Progress / practice history (profiles)

- Start with **`Start A1 German.bat`** → start screen with **known profiles** on top, and **Log in / Register** below.
  - **Register**: name (shown in the app) + email (must be unique) + password (min. 6 characters, typed twice).
  - **Log in**: email + password, **or** click your profile in the list and type only the password.
  - Profiles made before accounts existed ask once for an email + password when clicked.
- Passwords are never stored: only a salted **PBKDF2-SHA256** hash (200,000 rounds) in the profile's `auth` field.
  The server refuses to read or save a profile without a valid login (HTTP 401), and `/data/` is not served over the web.
- Login lasts for the browser tab (a page refresh keeps you logged in; closing the browser or restarting the server asks
  for the password again – unsaved answers are kept in memory and saved right after you log in again).
- Each profile also has a **random 6-character ID** (e.g. `#K7Q2XM`, letters/digits without 0/O/1/I) used as the file name.
  Name + ID are shown at the top; click it to log out.
- Every answer is saved (batched ~0.4 s) to `data/profiles/<ID>.json`; a daily backup goes to `data/backups/`.
  Every finished lesson is also logged in `progress.sessions` (time, mode, questions, right, wrong, xp).
- If saving fails (black window closed) the app shows a warning.
- Settings → Export / Import still work (to move a profile to another computer).
- **Old browser-only progress** (before profiles): open `index.html` directly once, start the .bat, click
  "Send my progress to the app" in the blue banner, then create the profile with "Bring in my earlier practice" ticked.
  Fallback: in the old page use Settings → Export progress, then in the new profile Settings → Import progress.

---

## App features (A1 version)

- **Start lesson**: due reviews first (weakest first), then new words (default 15/day). 15 questions per lesson.
- Wrong answers come back 2–3 questions later in the same lesson (max twice) and again the next day.
- Spaced repetition (Leitner boxes): correct → next review after 1, 2, 4, 8, 16, 32 days; wrong → back to box 0.
  "Mastered" = box 5+.
- Question types grow with the word's level: German→meaning (multiple choice) → meaning→German →
  type the German word (ä ö ü ß buttons, small typos forgiven) → der/die/das → build the sentence from tiles.
- 🎯 Practice mistakes, 🎨 der·die·das drill, practice a single lesson by clicking it on the dashboard.
- Dashboard: day streak, daily XP goal, progress by word type and by lesson, last-14-days chart (right vs wrong,
  accuracy %), today vs yesterday accuracy, "words that trip you up".
- Words tab: search/filter by lesson, type, status (new / learning / familiar / mastered / weak).
- 🔊 German pronunciation via the browser's speech voice.

---

## Change log

### 2026-12-02 – A1 app created
- Read all 53 screenshots from `A1 Vocabulary.docx` (6 lessons).
- Built the app (`index.html`, `app.js`, `style.css`, `vocab.js`) in `A1-German Application/`.
- Tested in a browser: all question types, mistakes mode, articles mode, words list – no errors.

### 2026-12-02 – Notes restored to the original wording
- User asked that their notes stay exactly as written. First version had small spelling fixes and extra notes mixed in;
  these were moved out into a separate `tip` field ("✏️ Tip").
- Removed entries that had been added on top of the notes (Dose/Packung/Kiste/Tafel as separate nouns).
- Result: **631 entries** – 359 nouns, 129 verbs, 80 adjectives, 31 others, 32 sentences.
  50 entries have a tip, 27 of them because the meaning was missing in the notes.
- Saved the source list and build script in `source/` so later levels can reuse the same process.

### 2026-12-02 – Fix: same words repeating, no more daily limit, German voice
- Problem reported: the same words kept coming back even after answering them right, and only 15 new words per day.
  Cause: after the 15-new-words/day limit, "extra practice" re-served words already done today, and a word known on
  first sight was still scheduled for the next day.
- Now: **no daily limit on new words**. Each lesson = mistakes/due reviews (max half) + new words.
  A word answered **right the first time** counts as already known → next review in 4 days (box 3).
  Words answered today are never used as filler. Existing progress was upgraded the same way (words with no mistakes → box 3).
  Wrong words still return in the same lesson, the next day, and in 🎯 Practice mistakes.
- Sound: Windows on this PC has no German voice (only English David/Zira), so an English voice could end up reading German.
  The app now **only uses a German voice** (prefers "Google Deutsch" in Chrome – Chrome is the default browser here),
  lets you pick it in Settings with a 🔊 test button, and hides all sound buttons if no German voice exists.
- Tested: 3 lessons in a row = 45 different words, no repeats; wrong words re-asked within the lesson; voice = Google Deutsch.

### 2026-12-02 – Profiles + progress saved in JSON files
- User asked for a proper data file instead of browser-only storage, a name prompt at start, and a random ID per person.
- Added `server.py` + `Start A1 German.bat`; progress now lives in `data/profiles/<ID>.json` with daily backups.
- Profile screen at start (existing profiles listed with words practiced / mastered / last practice; new-profile form).
- Lesson log (`sessions`) added to the progress data.
- Old localStorage progress can be carried over once (banner button or Export/Import).
- Tested on a separate copy: two profiles both named "Test Ali" got IDs #H9H4ED and #62VDF6 with separate files,
  progress restored after reload, backups created. Test data deleted afterwards.

### 2026-12-02 – Accounts: register / login with email + password
- User asked for register + login (email unique, password, name only for display) and known profiles shown on top
  (click → password → continue).
- `server.py`: `/api/register`, `/api/login` (by email or by profile id), `/api/logout`, `/api/profiles/<id>/setup`
  (add email+password to an older profile); profile read/save now require a login token. Added `reset_password.py`.
- `app.js`: new start screen (known profiles with password box, Log in / Register tabs), "log out" in the top bar,
  re-login prompt that keeps unsaved answers if the server was restarted.
- Tested on a separate copy: register, wrong password, duplicate email (case-insensitive) refused, login by email,
  click-profile login, old profile setup, refresh keeps login, server restart → password asked → answers still saved,
  read/save without login → 401, `/data/` → 404, no plain passwords in files. `reset_password.py` not run (needs typing
  the password interactively). Test data deleted.

### 2026-12-02 – 12-second timer + slow answers go to revision
- User: some words take longer to recognise and should come back more often, even when answered right;
  "mastered" stayed 0 after a day (expected: mastered needs right answers spread over ~12 days, box 5).
- **Countdown per question: 12 s** (sentences 20 s), shown top-right, red in the last 4 s, pauses when the tab is hidden.
  Time up = "I don't know" → counted wrong, comes back in the lesson and later. Setting: "Seconds per question" (0 = off).
- **Quick answer = within 8 s** (sentences 16 s). Right but slower = **still right (not wrong!)**, but the word goes to
  **revision**: one more time later in the same lesson ("ONE MORE TIME"), and again tomorrow (box 1), half XP.
  After answering you can switch it with "I knew it ✓" / "I wasn't sure – revise it 🔁". Setting: "Quick answer = within …".
  (User's words: slow does not mean wrong, it means "I need revision of that word".)
- Per word the app now also stores `slow` (count) and `ms` (typical answer time); Words tab shows ✓ / ✗ / ⏱ and avg time.
  "Practice weak words" + "Words that trip you up" include slow words. Lesson log stores `slowRight`.
- Tested on a separate copy: fast → "Perfekt!", 9 s → "Richtig ✓ – but slow, so it goes to revision" and came back in the
  lesson, timeout → "Time's up!" (wrong); day line showed "16 right (1 of them slow → revision) · 1 wrong". Test data deleted.
- Not done (user stopped it): keeping the revision flag when the in-lesson "ONE MORE TIME" repeat is answered quickly.
  Currently that quick repeat moves the word to box 2 (back in 2 days).

### 2026-12-02 – Overview line on the home screen
- Home now greets the profile by name and shows tiles: **learned today · words started · learning · in revision 🔁 ·
  familiar · mastered · not started**, plus a note that "mastered" needs quick right answers spread over ~12 days.
- Definitions: learning = box < 3 and never slow (answered wrong); in revision = box < 3 and slow at least once;
  familiar = box 3–4; mastered = box 5+. So started = learning + revision + familiar + mastered.
- `server.py` accepts `--port N` (only used for testing next to the running app). Tested on port 8799 with a separate copy.

### 2026-12-02 – Right within half the timer (6 s) = mastered + Mastery check
- User: words answered in under ~6 s (half of the 12 s timer) should count as mastered right away.
- New ladder: right ≤ 6 s → **mastered** (box 5, checked again after 16 days); 6–8 s → familiar; 8–12 s → revision;
  wrong / time up → learn again. Sentences: ≤ 10 s mastered. In-lesson repeats (TRY AGAIN / ONE MORE TIME) never give mastered.
  Feedback shows "⚡ under 6 s – mastered!".
- Existing progress: words with a saved answer time ≤ 6 s, no mistakes, never slow → mastered (one-time `fastMasterFix`).
  Answer times are only saved since the timer feature; the user's first 150 words (practised before) have no time → stay familiar.
- New home button **⚡ Mastery check**: asks familiar words (box 3–4) now; quick answers master them without waiting 4 days.
- Mistake found: during the timer tests the test server could not start (port 8765 was taken by the user's running app),
  so the tests ran against the real app and created two test profiles ("Speed Test", "Revision Test") in `data/profiles`.
  `server.py` now refuses to fall back to the running app when started with `--no-browser`, and tests use `--port 8799`
  after checking that the test server really serves only test data.
- 2026-12-03: with the user's OK, deleted the two test profiles and their backups (2JC7ZP "Speed Test", BR6YM4
  "Revision Test"). The user's own profile file and backups were not touched.
- Tested on port 8799 with a separate copy: 2 s → mastered, 7 s → familiar, Mastery check masters familiar words,
  migration: (4 s, no mistake) → mastered; (7 s) / (no time) / (had a mistake) → familiar.

### 2026-12-03 – Confusable answer options (also applied to A1)
- User: options were too different, the right one was obvious. Options must resemble each other; extra Goethe words of
  the same level may be used; if the user picks one, show its meaning; never words above the level (goal: B1).
- `distractors.js`: ~280 extra A1-level words (nouns with articles, verbs, adjectives, others) with added meanings.
  Used only as wrong options and only when they really resemble the answer (score ≥ 5); otherwise options come from
  the user's own notes. Words already in the notes are filtered out of the bank.
- Option choice now scores every candidate: spelling similarity (Levenshtein), same beginning, same ending, same root
  with another verb prefix, same article, same lesson/topic, similar length (+ a little randomness).
  Meanings that contain each other ("ID" / "ID card") are skipped so there is never a second right answer.
- After answering, every option shows what it is (German word or meaning; extra words marked
  "extra word – not in your notes"), and a wrong pick shows "❌ You picked … = …".
- Progress safety: word ids and vocab.js unchanged; extra words have ids starting with `x-` and are never recorded.
  Backup taken first: `data/backups/W9QSLQ-before-confusable-options-20261203-0105.json`.
- Tested on port 8799 with a separate copy, e.g. Kinderzimmer ⇒ Bathroom / Dining Room / Kids Room / Living room,
  Sohn ⇒ SON / SUN / MAN / TEETH, Bruder ⇒ BRIDGE / BROTHER …; no JS errors. User's profile file untouched.

### 2026-12-03 – Branding: MJ
- The app is credited to MJ: tab title "A1 Deutsch – Vocab Trainer by MJ", "by MJ" next to the logo, footer line
  "designed & developed by MJ", server console banner.
- Neutral wording everywhere: "✏️ Tip", "Meaning added – not in your notes", "(extra word – not in your notes)".
  vocab.js rebuilt – only the tip texts changed (ids, words, meanings and notes identical, checked).

### 2026-12-03 – All meanings in clean English
- User asked: no Roman Urdu anywhere, only German ⇄ English, and spelling/wording mistakes fixed.
- Original notes kept unchanged in `source/A1-vocab-original-notes.txt`; `source/A1-vocab.txt` rewritten in English.
- Roman Urdu translated (e.g. kiraye pr lena → to rent, Kaprey pehenna → to get dressed, Zukam → flu).
- Spelling fixed (Musuem, resonable, Folk→fork, gaun, Geldautomat, Warmmiete, Vollzeit, Was bedeutet das? …).
- Wrong meanings fixed: Durst/Hunger (nouns: thirst/hunger), weg (away), viel (much), Lebensmittel (food/groceries),
  Limone (lime), Fahrplan (timetable), Werkstatt (workshop), Grippe (flu), drucken (to print), spontan
  (spontaneous), reduziert (reduced *by*), "Ich will" (I want), body parts singular (tooth, foot, eye, lip …).
- "Spelling:" and "Meaning added" tips removed (no longer needed); useful grammar tips kept.
- App labels: "📝 Note:" instead of "Your note"; Words page says meanings are in English.
- Progress safety: all 631 word ids identical (checked against the old vocab.js); profile file not touched.

### 2026-12-03 – New design: "Clean Pro" (light + dark)
- Design system chosen with the UI/UX Pro Max design skill (installed in the project skills folder; guide: `../UI-UX-Pro-Max-Setup-Guide.md`).
  Options shown: Clean Pro / Modern Glass / Playful Clay – user picked Clean Pro (professional, portfolio-ready).
- Flat, minimal look: Inter font, teal primary `#0D9488`, orange action `#EA580C`, green right / red wrong,
  thin borders, 10–12 px radius, short 150 ms transitions, feedback bar slides up.
- Dark mode: ☀/☾ button in the top bar (choice saved in localStorage `a1-theme`; otherwise follows Windows setting).
- Mobile (375 px): nav goes full width under the header; tables scroll inside their card; 14-day chart fits.
- Accessibility: visible keyboard focus, `prefers-reduced-motion` respected, readable disabled buttons in dark mode.
- Only `style.css` and `index.html` changed (app.js, data and progress untouched). Tested on a separate copy (port 8799).
- Old Duolingo-style design kept in `source/design-backup/` (style-duolingo-v1.css, index-v1.html) – copy back to restore.
- Next idea (not done): replace emoji icons on buttons with SVG icons (skill checklist item).

### 2026-12-03 – SVG icons + cleaner home screen
- Emoji used as icons replaced by inline SVG icons (stroke style, colour follows light/dark theme):
  top bar streak/XP, profile, lesson buttons (play / target / layers / zap), speaker buttons, quit ✕,
  feedback lines (clock, zap, repeat, note, pencil, picked-wrong), end screen (trophy / star / trend), warnings.
  Icons live in `ICONS` + `ic(name)` at the top of app.js. ✓ / ✗ text marks kept.
- Home: removed the summary line under the overview tiles (it repeated the tile numbers – user found it odd).
  The accuracy comparison (today vs yesterday) moved into the daily-goal line. Rules are in the tiles' hover text.
- Small fixes: tables no longer scroll sideways on desktop, Words header "✓ / ✗ / ⏱" on one line.
- app.js before this change: `source/design-backup/app-before-icons.js`. Tested on a separate copy (port 8799), no JS errors.

### 2026-12-03 – Show / hide password (eye button)
- Every password box (log in, register, repeat password, known-profile unlock, set-up of old profiles) has an eye
  icon inside the box: click = show the typed password, click again = dots again. Each box toggles on its own.
- Made in one place: `pwField()` in app.js + `.pw` / `.pw-eye` styles. Edge's own built-in reveal icon is hidden so
  there are never two eyes. The eye is a plain button (type="button"), so it never submits the form.
- Tested on a separate copy (port 8799): toggle works, login with the box shown still works, no JS errors.

### 2026-12-03 – UI tweaks + the app is online
- Top bar: profile ID no longer shown anywhere; "Log out" is a clear button. Footer: "A1 Deutsch Trainer by MJ".
- **Online version:** https://a1-deutsch-trainer-iota.vercel.app (Vercel, auto-deploys on every push to GitHub).
  - Code: https://github.com/moosaayoubjatoi/a1-deutsch-trainer (public; `data/` and `My_Description.md` are git-ignored).
  - Supabase project `a1-deutsch-trainer` (org "MJ", free, Europe). Table `public.progress` (one JSON row per user),
    row-level security: each user reads/writes only their own row; anonymous access refused (tested).
  - `cloud.js` answers the app's `/api/...` calls with Supabase Auth + REST, so app.js works the same online and locally.
    On localhost it is switched off – the local app (server.py + data/profiles) is unchanged.
  - `config.js` holds the Supabase URL + publishable key (public by design). The secret key is never used.
  - Supabase Auth: Site URL + redirect = the Vercel link. Email confirmation is on; Supabase's built-in email only
    delivers to the project owner's address (fine for personal use; other users would need custom SMTP).
  - `.vercelignore` keeps server.py, .bat, source/, HISTORY.md, README.md and data/ off the website (checked: 404).
- Moving progress online: local app → Settings → Export, then online app → Settings → Import.
- Email confirmation switched OFF in Supabase (Auth → Sign In / Providers) so anyone can register and start at once;
  their progress is saved under their own login. (Trade-off: no "forgot password" email until custom SMTP is added.)
- The owner's local progress (631 words) was copied into the online account once via SQL (local file only read).
  From now on the online app and the local app keep separate progress – use one of them.
- Short link added: **https://mj-a1-deutsch.vercel.app** (Vercel domain on the same project; the -iota link still works).
  Supabase Site URL + redirect updated to it. Plan: later deutsch.moosajatoi.com once the portfolio domain is bought.
- Online "Forgot password?" (under Log in): Supabase emails a reset link → the app opens "Choose a new password" →
  saves it and logs in; progress unchanged. Note: Supabase's built-in email only reaches the project owner's address.
- Reminder: local and online are separate accounts – local = moosaayoub110@… (password only stored as a hash),
  online = the owner's professional Gmail.
- Local password reset: run `python reset_password.py <email>` in this folder (a temporary double-click .bat was
  made for this and deleted again at the user's request). Real protection of the local app = the Windows login.

### 2026-12-03 – App icon (browser tab + phone home screen)
- Icon: teal gradient, white "A1", "DEUTSCH" pill and a gold "MJ" badge (user picked this from several designs;
  made with Pillow; files in `icons/`; maskable version keeps the badge inside the safe zone).
  favicon.ico / favicon-32.png (browser tab), apple-touch-icon.png (iPhone), icon-192/512 + maskable (Android).
- `manifest.json` (name "A1 Deutsch Trainer by MJ", short name "A1 Deutsch", teal theme, standalone) → "Add to Home
  screen" now shows the icon and name and opens like an app without the browser bar.

### 2026-12-03 – Clearer home labels + bigger daily goal
- Tiles: "learned today" → **new today** (first time seen, right or wrong); "learning" → **to re-learn** (answered wrong);
  progress legend "Learning" → **Still learning** (= to re-learn + in revision). Numbers unchanged (checked: all add up to 631).
- Daily goal default 100 → **500 XP** (≈ 50 right answers ≈ 3–4 lessons ≈ 15 min). One-time `goalFix` migration moves
  profiles that still had 100 to 500; any other value the user chose stays.
- Online register form: amber note "Please remember your password – it cannot be reset by email yet."

### 2026-12-03 – Themed cursor + themed tooltips
- Desktop (mouse) only: teal arrow cursor, teal-outlined hand on buttons/clickable things, normal text cursor in
  input boxes (CSS `@media (pointer: fine)`, SVG data-URI cursors in style.css). Phones are unchanged.
- New `ui.js`: every `title="..."` explanation now shows a styled bubble (card colour, teal edge, follows light/dark)
  instead of the browser's white box. Desktop: hover / keyboard focus. Phone: tap a tile to see its explanation (3 s).
- "Words started" tile shows the total too: e.g. **20** / 631 (total small and grey).
- Home tile hover texts shortened (e.g. "Answered wrong – back today and tomorrow", "Right, but after 8 s – back tomorrow").
  ⏱ in "Words that trip you up" = right but after 8 s / unsure; wrong answers always count as ✗ (any time).
- "Words that trip you up": ✗ red, ⏱ amber, ✓ green; counts that are 0 are hidden (e.g. "✗ 4 · ✓ 1").

---

## Blueprint for the next level (A2 / B1) – build ALL of this from the first version

The user wants the A2 (later B1) app to come out like the finished A1 app straight away. Rules and features:

**Content**
- Source: the user's own notes, made from YouTube videos. A2 words come from those notes only.
  Extra Goethe words of the same level (or lower, max B1) are allowed only as wrong answer options.
- Meanings and notes are clean English only (no Roman Urdu), with spelling and wrong meanings fixed.
  The user's raw notes are kept unchanged in `source/<level>-vocab-original-notes.txt`.
- Grammar hints go in the `tip` field. Word ids come from the German word, so progress survives any text edits.

**Learning logic** (keep exactly as in A1)
- No daily new-word limit. Leitner boxes `[0,1,2,4,8,16,32]` days. Familiar = box 3, mastered = box 5.
- Timer: 12 s, and a timeout counts as wrong. Answer times:
  - right in under 6 s = mastered;
  - right in 6–8 s = familiar;
  - right after 8 s or "I wasn't sure" = revision. This counts as right, never wrong.
- Wrong answers come back in the same lesson ("TRY AGAIN"). Slow answers come back once ("ONE MORE TIME").
- Mastery check button: familiar words answered under 6 s become mastered.
- Wrong options look like the answer (same spelling, root, topic or article). Each option shows what it means,
  and "❌ You picked … = …" appears for a wrong pick.

**Home screen** (wording settled with the user)
- Tiles: new today · words started (shown as "N / total") · to re-learn · in revision · familiar · mastered · not started.
- Hover texts stay short, e.g. "Answered wrong – back today and tomorrow", "Right, but after 8 s – back tomorrow".
- No extra summary line under the tiles. Accuracy "today vs yesterday" sits in the daily-goal line.
- Daily goal 500 XP (10 XP per right answer, 5 if slow or a retry).
- "Words that trip you up": ✗ red, ⏱ amber, ✓ green, and zeros are hidden.
- Streak = consecutive days with at least 1 answer (today counts until midnight).

**Look** ("Clean Pro", chosen with the UI/UX Pro Max skill)
- Inter font. Teal `#0D9488` primary, orange `#EA580C` action, green right, red wrong.
- Flat cards with 1 px borders, light and dark mode (☀/☾ button), mobile layout at 375 px.
- SVG icons, not emoji. Themed tooltips (`ui.js`). Teal desktop cursor (arrow and hand).
- Eye button inside every password box.
- App icon: teal gradient with the level in big white text, a "DEUTSCH" pill and a gold "MJ" badge
  (A1 → A2 for the next app). `manifest.json` provides "Add to Home screen".

**Branding and privacy**
- Credit MJ: "by MJ" next to the logo, footer "A1 Deutsch Trainer by MJ". Never name any AI tool or assistant anywhere
  (code, UI, docs, commit messages).
- Never show the profile ID to the user. "Log out" is a clear button in the top bar.

**Accounts and data**
- Local: `server.py` + `data/profiles/<ID>.json` (PBKDF2 hashes, daily backups, `reset_password.py`).
  Known profiles are listed on top; click one and enter the password.
- Online: `cloud.js` answers the same `/api/...` calls through Supabase.
  - Table `progress` with row-level security; email confirmation off.
  - "Forgot password?" plus the note "Please remember your password – it cannot be reset by email yet".
- Online and local progress are separate. Move it with Export / Import, or by a one-time SQL copy.

**Process**
- Test every change on an isolated copy: `--port 8799 --no-browser`. First check that `/api/profiles` is empty and that
  `sessionStorage['a1-cloud-test']` is NOT set (otherwise the test talks to the real Supabase).
- Never modify the user's profile file. Back it up before anything risky.
- Ask before deleting files, pushing new repos, or making OAuth/account changes.
- Git: `data/`, `My_Description.md`, root screenshots (`/*.png`) and local .bat helpers are ignored.
  Vercel auto-deploys on push. `.vercelignore` keeps server/source files off the website.
