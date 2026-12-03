# A1 Deutsch Trainer by MJ

A vocabulary trainer for the German **A1** level (Goethe). It is built from my own A1 notes and works a bit like
Duolingo, but it is focused on remembering words **quickly**: every answer is timed.

**Live:** https://a1-deutsch-trainer-iota.vercel.app

## What it does

- **631 entries** in 6 topic lessons: travel, living, food & drinks, clothes, shopping, mixed.
  They cover nouns with their article, verbs, adjectives, small words and whole sentences.
- **Question types:** multiple choice in both directions, typing the German word, picking *der / die / das*,
  and building sentences from tiles.
- **Wrong options that look like the answer:** they share spelling, root, topic or article, so guessing doesn't work.
  Extra words of the same level are used only as wrong options, and after the answer every option shows its meaning.
- **Timer and speed rating:** there is a 12-second timer.
  - Right within 6 s → *mastered*.
  - Right within 8 s → *familiar*.
  - Right but slower → *revision*, which counts as right, not wrong.
- **Spaced repetition** with Leitner boxes (reviews after 1, 2, 4, 8, 16, 32 days).
  Missed words come back in the same lesson and again the next day.
- **Dashboard:** today's numbers, daily XP goal, streak, progress by word type and by lesson,
  a 14-day chart and the words that trip you up.
- **Accounts:** register and log in with email + password, and the progress is the same on every device.
- **Interface:** light and dark mode, works on mobile, German pronunciation with the browser's German voice,
  keyboard shortcuts.

## Tech

- Vanilla **HTML, CSS and JavaScript**, with no framework and no build step.
- **Online:** hosted on **Vercel**, with **Supabase** for auth and a Postgres table holding one JSON progress row
  per user. Row-level security means each user can read and write only their own row (`cloud.js`).
- **Offline / local:** a small **Python** standard-library server (`server.py`) keeps profiles in JSON files.
  It uses PBKDF2 password hashing, atomic writes and daily backups. Start it with `Start A1 German.bat`.
- **Vocabulary pipeline:** `source/A1-vocab.txt` (my notes) is turned into `vocab.js` by `source/build_vocab.py`.

## Run locally

```bash
python server.py          # opens http://127.0.0.1:8765
```

## Database setup (Supabase)

```sql
create table public.progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text,
  progress   jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
create policy "read own progress"   on public.progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own progress" on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own progress" on public.progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
```

After that, put the project URL and the publishable key into `config.js`.

---
Designed & developed by **MJ**.
