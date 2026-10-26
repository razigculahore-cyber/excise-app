"""Sliding-window limits for sign-ups and emailed links, stored in the database so they hold across
Vercel instances. (Wrong passwords have their own lockout in users.py.)"""
import hashlib
import time

from ..db import get_db


def allow(kind: str, key: str, limit: tuple[int, int]) -> bool:
    """Record one request for (kind, key) and return True, or return False if `limit` is already reached."""
    count, window = limit
    now = time.time()
    db = get_db()
    with db.transaction():
        if getattr(db, "postgres", False):
            lock = int.from_bytes(hashlib.sha256(f"{kind}:{key.lower()}".encode()).digest()[:8],
                                  "big", signed=True)
            db.execute("SELECT pg_advisory_xact_lock(%s)", (lock,))
        db.execute("DELETE FROM rate_events WHERE at < %s", (now - 24 * 3600,))
        used = db.execute("SELECT COUNT(*) AS n FROM rate_events WHERE kind = %s AND key = %s AND at > %s",
                          (kind, key.lower(), now - window)).fetchone()["n"]
        if used >= count:
            return False
        db.execute("INSERT INTO rate_events (kind, key, at) VALUES (%s, %s, %s)", (kind, key.lower(), now))
    return True
