"""Local server for the A1 German app.

- Serves the app at http://127.0.0.1:8765 (only reachable from this computer).
- Accounts: register with name + email + password, log in with email + password
  (or click a known profile and type its password).
  Passwords are never stored – only a salted PBKDF2-SHA256 hash.
- Saves every profile's progress as a JSON file in  data/profiles/<ID>.json
- Keeps one backup per profile per day in            data/backups/<ID>-<date>.json

Start it with "Start A1 German.bat" (or: python server.py). Uses only Python's standard library.
"""
import hashlib, hmac, json, os, re, secrets, shutil, sys, threading, time, webbrowser
from datetime import date, datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8765   # --port only for testing
APP_DIR = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(APP_DIR, 'data')
PROFILES = os.path.join(DATA, 'profiles')
BACKUPS = os.path.join(DATA, 'backups')
LEGACY = os.path.join(DATA, 'legacy-browser-progress.json')
ID_RE = re.compile(r'^[A-Z0-9]{6}$')
EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'   # no 0/O/1/I to avoid confusion
MIN_PASSWORD = 6
PBKDF2_ITER = 200_000
MAX_BODY = 10 * 1024 * 1024
lock = threading.Lock()
TOKENS = {}   # login token -> profile id (in memory: restarting the server logs everyone out)


# ---------------- helpers ----------------
def now():
    return datetime.now().isoformat(timespec='seconds')


def read_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def write_json(path, obj):
    """Write to a temp file first, then replace – a crash never leaves a half-written file."""
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def profile_path(pid):
    return os.path.join(PROFILES, pid + '.json')


def all_profiles():
    out = []
    for fn in os.listdir(PROFILES):
        if fn.endswith('.json'):
            try:
                out.append(read_json(os.path.join(PROFILES, fn)))
            except Exception:
                pass
    return out


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(salt), PBKDF2_ITER).hex()
    return {'salt': salt, 'hash': h, 'iter': PBKDF2_ITER}


def check_password(p, password):
    a = p.get('auth') or {}
    if not a.get('hash'):
        return False
    h = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(a['salt']), a.get('iter', PBKDF2_ITER)).hex()
    return hmac.compare_digest(h, a['hash'])


def email_hint(email):
    if not email:
        return ''
    user, _, domain = email.partition('@')
    return (user[:2] + '•••@' + domain) if len(user) > 2 else (user[:1] + '•••@' + domain)


def find_by_email(email):
    email = email.strip().lower()
    return next((p for p in all_profiles() if (p.get('auth') or {}).get('email') == email), None)


def public(p):
    """Profile without the password data."""
    return {k: v for k, v in p.items() if k != 'auth'} | {'email': (p.get('auth') or {}).get('email', '')}


def summary(p):
    words = (p.get('progress') or {}).get('words') or {}
    a = p.get('auth') or {}
    return {
        'id': p['id'], 'name': p['name'], 'updated': p.get('updated'),
        'emailHint': email_hint(a.get('email')), 'hasPassword': bool(a.get('hash')),
        'practiced': sum(1 for w in words.values() if w.get('seen')),
        'mastered': sum(1 for w in words.values() if w.get('box', 0) >= 5),
    }


def legacy_info():
    if not os.path.exists(LEGACY):
        return {'exists': False}
    words = (read_json(LEGACY).get('words') or {})
    return {'exists': True, 'practiced': sum(1 for w in words.values() if w.get('seen'))}


def new_token(pid):
    t = secrets.token_urlsafe(24)
    TOKENS[t] = pid
    return t


def validate_new_login(email, password):
    if not EMAIL_RE.match(email):
        return 'Please enter a valid email address.'
    if len(password) < MIN_PASSWORD:
        return f'Password must be at least {MIN_PASSWORD} characters.'
    if find_by_email(email):
        return 'An account with this email already exists – please log in.'
    return None


# ---------------- HTTP ----------------
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP_DIR, **kw)

    def log_message(self, fmt, *args):   # keep the console quiet except for errors
        if len(args) > 1 and str(args[1]).startswith(('4', '5')):
            super().log_message(fmt, *args)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > MAX_BODY:
            raise ValueError('too large')
        return json.loads(self.rfile.read(n) or b'{}')

    def authed(self, pid, token):
        return bool(token) and TOKENS.get(token) == pid

    def do_GET(self):
        path = self.path.split('?')[0]
        if path.startswith('/data/') or path.endswith(('.py', '.bat')):
            return self.send(404, {'error': 'not found'})
        if path == '/api/ping':
            return self.send(200, {'ok': True})
        if path == '/api/profiles':
            out = sorted((summary(p) for p in all_profiles()), key=lambda p: p.get('updated') or '', reverse=True)
            return self.send(200, {'profiles': out, 'legacy': legacy_info()})
        m = re.match(r'^/api/profiles/([A-Z0-9]+)$', path)
        if m:
            pid = m.group(1)
            token = (self.headers.get('Authorization') or '').removeprefix('Bearer ').strip()
            if not ID_RE.match(pid) or not os.path.exists(profile_path(pid)):
                return self.send(404, {'error': 'profile not found'})
            if not self.authed(pid, token):
                return self.send(401, {'error': 'please log in'})
            return self.send(200, public(read_json(profile_path(pid))))
        return super().do_GET()

    def do_POST(self):
        path = self.path.split('?')[0]
        try:
            data = self.body()
        except Exception:
            return self.send(400, {'error': 'bad request'})

        if path == '/api/register':
            name = str(data.get('name') or '').strip()[:40]
            email = str(data.get('email') or '').strip().lower()
            password = str(data.get('password') or '')
            if not name:
                return self.send(400, {'error': 'Please enter your name.'})
            with lock:
                err = validate_new_login(email, password)
                if err:
                    return self.send(400, {'error': err})
                pid = ''.join(secrets.choice(ID_CHARS) for _ in range(6))
                while os.path.exists(profile_path(pid)):
                    pid = ''.join(secrets.choice(ID_CHARS) for _ in range(6))
                progress = {}
                if data.get('importLegacy') and os.path.exists(LEGACY):
                    progress = read_json(LEGACY)
                    os.replace(LEGACY, os.path.join(DATA, f'legacy-imported-into-{pid}.json'))
                p = {'id': pid, 'name': name, 'created': now(), 'updated': now(),
                     'auth': {'email': email, **hash_password(password)}, 'progress': progress}
                write_json(profile_path(pid), p)
            return self.send(200, {'token': new_token(pid), 'profile': public(p)})

        if path == '/api/login':                            # by email, or by profile id (known-profile click)
            password = str(data.get('password') or '')
            p = None
            if data.get('id') and ID_RE.match(str(data['id'])) and os.path.exists(profile_path(data['id'])):
                p = read_json(profile_path(data['id']))
            elif data.get('email'):
                p = find_by_email(str(data['email']))
            if p and not (p.get('auth') or {}).get('hash'):
                return self.send(409, {'error': 'needs-setup', 'id': p['id']})
            if not p or not check_password(p, password):
                time.sleep(0.6)                                 # slow down password guessing
                return self.send(401, {'error': 'Wrong email or password.' if data.get('email') else 'Wrong password.'})
            return self.send(200, {'token': new_token(p['id']), 'profile': public(p)})

        if path == '/api/logout':
            TOKENS.pop(str(data.get('token') or ''), None)
            return self.send(200, {'ok': True})

        m = re.match(r'^/api/profiles/([A-Z0-9]+)/setup$', path)   # older profile without a password
        if m:
            pid = m.group(1)
            email = str(data.get('email') or '').strip().lower()
            password = str(data.get('password') or '')
            if not ID_RE.match(pid) or not os.path.exists(profile_path(pid)):
                return self.send(404, {'error': 'profile not found'})
            with lock:
                p = read_json(profile_path(pid))
                if (p.get('auth') or {}).get('hash'):
                    return self.send(400, {'error': 'This profile already has a password – please log in.'})
                err = validate_new_login(email, password)
                if err:
                    return self.send(400, {'error': err})
                p['auth'] = {'email': email, **hash_password(password)}
                p['updated'] = now()
                write_json(profile_path(pid), p)
            return self.send(200, {'token': new_token(pid), 'profile': public(p)})

        if path == '/api/legacy':                          # old browser-only progress, kept until a profile takes it
            if not isinstance(data.get('words'), dict):
                return self.send(400, {'error': 'not progress data'})
            with lock:
                write_json(LEGACY, data)
            return self.send(200, legacy_info())

        m = re.match(r'^/api/profiles/([A-Z0-9]+)$', path)  # save progress (token in body so sendBeacon works)
        if m:
            pid = m.group(1)
            if not ID_RE.match(pid) or not os.path.exists(profile_path(pid)):
                return self.send(404, {'error': 'profile not found'})
            if not self.authed(pid, data.get('token')):
                return self.send(401, {'error': 'please log in'})
            if not isinstance(data.get('progress'), dict):
                return self.send(400, {'error': 'progress missing'})
            with lock:
                p = read_json(profile_path(pid))
                p['progress'] = data['progress']
                p['updated'] = now()
                write_json(profile_path(pid), p)
                backup = os.path.join(BACKUPS, f'{pid}-{date.today().isoformat()}.json')
                if not os.path.exists(backup):
                    shutil.copyfile(profile_path(pid), backup)
            return self.send(200, {'ok': True, 'updated': p['updated']})

        return self.send(404, {'error': 'not found'})


def main():
    os.makedirs(PROFILES, exist_ok=True)
    os.makedirs(BACKUPS, exist_ok=True)
    url = f'http://127.0.0.1:{PORT}/'
    try:
        server = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    except OSError:
        if '--no-browser' in sys.argv:          # test runs must never fall back to the real running app
            sys.exit(f'Port {PORT} is already in use.')
        print('The app is already running – opening it in the browser.')
        webbrowser.open(url)
        return
    print('=' * 60)
    print(' A1 Deutsch Vocab Trainer by MJ is running at', url)
    print(' Progress files:', PROFILES)
    print(' Keep this window open while you practice. Close it when done.')
    print('=' * 60)
    if '--no-browser' not in sys.argv:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
