"""Set a new password for a profile if it was forgotten (the app cannot send emails).

Usage (in this folder):   python reset_password.py your@email.com
Progress is not touched – only the password changes.
"""
import getpass, sys
import server

if len(sys.argv) != 2:
    sys.exit('Usage: python reset_password.py your@email.com')
p = server.find_by_email(sys.argv[1])
if not p:
    sys.exit('No profile with that email.')
pw = getpass.getpass(f'New password for {p["name"]} #{p["id"]}: ')
if len(pw) < server.MIN_PASSWORD:
    sys.exit(f'Password must be at least {server.MIN_PASSWORD} characters.')
if pw != getpass.getpass('Repeat new password: '):
    sys.exit('Passwords do not match.')
p['auth'].update(server.hash_password(pw))
server.write_json(server.profile_path(p['id']), p)
print('Password changed.')
