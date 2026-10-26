"""Five-minute email OTPs. Only keyed hashes reach the database; codes only reach SMTP.

Unknown addresses get indistinguishable dummy challenges without any email delivery.
Every challenge has a browser-bound opaque handle and a persistent attempt budget.
"""
import hashlib
import hmac
import re
import secrets
import time

from flask import current_app

from ..db import get_db
from . import tokens, users


def _digest(handle: str, code: str) -> str:
    # A plain SHA256 of a six-digit code could be brute-forced from a database dump.
    key = current_app.secret_key.encode()
    return hmac.new(key, f"reset-otp:{handle}:{code}".encode(), hashlib.sha256).hexdigest()


def issue(email: str) -> tuple[str, str, bool]:
    """Return (opaque handle, code for email only, eligible account)."""
    handle = secrets.token_urlsafe(32)
    code = f"{secrets.randbelow(1_000_000):06d}"
    now = time.time()
    db = get_db()
    with db.transaction():
        user = users.get_by_email(email)
        eligible = bool(user and user["is_active"] and user["role"] != "superadmin")
        if eligible:
            tokens.lock_user(user["id"])
            user = users.get_active(user["id"])
            eligible = bool(user and user["role"] != "superadmin")
        if eligible:
            db.execute("UPDATE password_reset_challenges SET used_at = %s"
                       " WHERE user_id = %s AND used_at IS NULL", (now, user["id"]))
            tokens.revoke_all(user["id"], tokens.RESET_PASSWORD)
        db.execute("DELETE FROM password_reset_challenges WHERE expires_at < %s", (now - 86400,))
        db.execute(
            "INSERT INTO password_reset_challenges"
            " (challenge_hash, user_id, session_version, otp_hash, created_at, expires_at)"
            " VALUES (%s, %s, %s, %s, %s, %s)",
            (tokens._hash(handle), user["id"] if eligible else None,
             user["session_version"] if eligible else None, _digest(handle, code), now,
             now + current_app.config["OTP_SECONDS"]),
        )
    return handle, code, eligible


def verify(handle: str, code: str) -> str | None:
    """Consume a correct OTP and issue a five-minute, one-use server-side reset grant."""
    if not tokens._plausible(handle):
        return None
    db = get_db()
    now = time.time()
    with db.transaction():
        # Lock the account before the challenge, consistently with issuance and password changes.
        row = db.execute("SELECT * FROM password_reset_challenges WHERE challenge_hash = %s",
                         (tokens._hash(handle),)).fetchone()
        if not row:
            return None
        if row["user_id"] is not None:
            tokens.lock_user(row["user_id"])
        # The UPDATE is atomic even for dummy challenges that have no account to lock.
        row = db.execute(
            "UPDATE password_reset_challenges SET attempts = attempts + 1"
            " WHERE challenge_hash = %s AND used_at IS NULL AND expires_at > %s AND attempts < %s"
            " RETURNING *", (tokens._hash(handle), now, current_app.config["OTP_MAX_ATTEMPTS"]),
        ).fetchone()
        if not row:
            return None
        matches = hmac.compare_digest(row["otp_hash"], _digest(handle, code))
        if not re.fullmatch(r"[0-9]{6}", code) or not matches:
            return None
        user = users.get_active(row["user_id"]) if row["user_id"] is not None else None
        if not user or user["role"] == "superadmin" or user["session_version"] != row["session_version"]:
            return None
        db.execute("UPDATE password_reset_challenges SET used_at = %s WHERE challenge_hash = %s",
                   (now, tokens._hash(handle)))
        return tokens.issue(user["id"], tokens.RESET_PASSWORD, current_app.config["RESET_GRANT_SECONDS"])
