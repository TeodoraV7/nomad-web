"""Print the SQL that sets the analytics_exporter password, without the password itself in it.

    python3 scripts/scram_password_sql.py | pbcopy    # macOS: the SQL lands on the clipboard

Then run it in the Supabase SQL Editor and delete the snippet. The SQL holds only a SCRAM-SHA-256
verifier, which is what Postgres stores, so the plain password never reaches the Postgres logs.
Needs no psql and no packages. The verifier protects a long random password only: generate it, for
example with `openssl rand -hex 20`.
"""

import base64
import getpass
import hashlib
import hmac
import os
import sys

ROLE = "analytics_exporter"
ITERATIONS = 4096

password = getpass.getpass("Paste the password, then Enter: ").strip()
if len(password) < 30 or not password.isascii():
    sys.exit("Use a random password of at least 30 ASCII characters.")

salt = os.urandom(16)
salted = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
client_key = hmac.new(salted, b"Client Key", hashlib.sha256).digest()
server_key = hmac.new(salted, b"Server Key", hashlib.sha256).digest()


def b64(value):
    return base64.b64encode(value).decode()


verifier = "SCRAM-SHA-256$%d:%s$%s:%s" % (
    ITERATIONS,
    b64(salt),
    b64(hashlib.sha256(client_key).digest()),
    b64(server_key),
)
print("alter role %s password '%s';" % (ROLE, verifier))
