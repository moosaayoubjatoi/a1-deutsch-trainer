"""Builds vocab.js (used by the app) from a level's vocab text file.

Usage (from the app folder):
    python source/build_vocab.py source/A1-vocab.txt vocab.js

Text file format, one entry per line:
    #<lesson number>|<lesson name>              -> starts a new lesson
    type|article|German|your meaning|your note|tip
      type    : n = noun, v = verb, a = adjective, o = other, p = sentence/phrase
      article : der / die / das for nouns, empty otherwise
      meaning + note : English meaning and note (originals kept in A1-vocab-original-notes.txt)
      tip     : separate correction/explanation (never mixed into your own text).
                "A" = meaning was missing in the notes and was added.
                "A · text" = added meaning + extra tip.
    Lines starting with "# " are comments.
"""
import json, re, sys

TYPES = {'n': 'noun', 'v': 'verb', 'a': 'adjective', 'o': 'other', 'p': 'sentence'}
ADDED = 'Meaning added – not in your notes'


def build(src, out):
    lessons, words, order, cur = [], {}, [], None
    for num, line in enumerate(open(src, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('# '):
            continue
        if line.startswith('#'):
            n, name = line[1:].split('|')
            cur = int(n)
            lessons.append({'id': cur, 'name': name})
            continue
        p = line.split('|')
        if len(p) != 6:
            sys.exit(f'Line {num}: expected 6 fields, got {len(p)}: {line}')
        t, art, de, en, note, tip = p
        if tip == 'A':
            tip = ADDED
        elif tip.startswith('A · '):
            tip = ADDED + ' · ' + tip[4:]
        key = f'{t}|{art}|{de}'.lower()
        if key in words:                      # same word in a later lesson: keep the first one
            if note and not words[key]['note']:
                words[key]['note'] = note
            continue
        wid = re.sub(r'[^a-z0-9äöüß]+', '-', key).strip('-')   # stable id -> progress survives rebuilds
        w = {'id': wid, 'lesson': cur, 'type': TYPES[t], 'art': art, 'de': de, 'en': en, 'note': note, 'tip': tip}
        words[key] = w
        order.append(w)
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Vocabulary built by source/build_vocab.py – edit the source .txt, not this file.\n'
                '// en + note = English meaning and note.  tip = extra grammar tip.\n'
                'window.VOCAB = ' + json.dumps({'lessons': lessons, 'words': order}, ensure_ascii=False, indent=0) + ';\n')
    print(f'{len(order)} entries, {len(lessons)} lessons -> {out}')


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'source/A1-vocab.txt',
          sys.argv[2] if len(sys.argv) > 2 else 'vocab.js')
