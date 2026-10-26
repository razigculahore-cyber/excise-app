"""Single-use, expiring links for email verification and password reset.

The emailed link carries a random secret (secrets.token_urlsafe); only its SHA-256 is stored,
so someone reading the database can't use a pending link. Issuing a new link cancels older
unused links of the same kind, and using a link marks it used in the same statement that checks it.
"""
import hashlib
import secrets
import time

from ..db import get_db

VERIFY_EMAIL, RESET_PASSWORD = "verify_email", "reset_password"


def lock_user(user_id: int) -> None:
    """Serialize reset operations for an account (SQLite tests serialize whole transactions)."""
    db = get_db()
    if getattr(db, "postgres", False):
        db.execute("SELECT id FROM users WHERE id = %s FOR UPDATE", (user_id,))


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _plausible(token: str) -> bool:
    return 20 <= len(token) <= 100


def issue(user_id: int, purpose: str, ttl_seconds: int) -> str:
    token = secrets.token_urlsafe(32)
    now = time.time()
    db = get_db()
    with db.transaction():
        lock_user(user_id)
        db.execute("DELETE FROM auth_tokens WHERE expires_at < %s", (now - 7 * 86400,))
        db.execute("UPDATE auth_tokens SET used_at = %s WHERE user_id = %s AND purpose = %s AND used_at IS NULL",
                   (now, user_id, purpose))
        db.execute("INSERT INTO auth_tokens (user_id, purpose, token_hash, created_at, expires_at)"
                   " VALUES (%s, %s, %s, %s, %s)", (user_id, purpose, _hash(token), now, now + ttl_seconds))
    return token


def peek(token: str, purpose: str) -> int | None:
    """The account a still-valid link belongs to, without using it up."""
    if not _plausible(token):
        return None
    row = get_db().execute(
        "SELECT user_id FROM auth_tokens WHERE token_hash = %s AND purpose = %s AND used_at IS NULL"
        " AND expires_at > %s", (_hash(token), purpose, time.time())).fetchone()
    return row["user_id"] if row else None


def consume(token: str, purpose: str) -> int | None:
    """Use a link. Returns its account, or None if it is unknown, expired or already used."""
    if not _plausible(token):
        return None
    now = time.time()
    row = get_db().execute(
        "UPDATE auth_tokens SET used_at = %s WHERE token_hash = %s AND purpose = %s AND used_at IS NULL"
        " AND expires_at > %s RETURNING user_id", (now, _hash(token), purpose, now)).fetchone()
    return row["user_id"] if row else None


def revoke_all(user_id: int, purpose: str) -> None:
    get_db().execute("UPDATE auth_tokens SET used_at = %s WHERE user_id = %s AND purpose = %s AND used_at IS NULL",
                     (time.time(), user_id, purpose))


def reset_password(token: str, password: str, ip: str) -> bool:
    """Atomically consume a legacy link or OTP grant, update the password, and revoke resets."""
    from . import audit, users

    db = get_db()
    with db.transaction():
        uid = peek(token, RESET_PASSWORD)
        if uid is None:
            return False
        lock_user(uid)
        user = users.get_active(uid)
        if not user or user["role"] == "superadmin" or consume(token, RESET_PASSWORD) != uid:
            return False
        users.set_password(uid, password)
        users.mark_email_verified(uid)
        users.clear_failures(user["username"])
        if user["email"]:
            users.clear_failures(user["email"])
        audit.log("password_reset_email", user, ip=ip)
    return True
