"""CSRF protection, security headers and the login / admin / Super Admin guards."""
import secrets
import time
from functools import wraps

from flask import abort, current_app, g, jsonify, redirect, request, session, url_for

from .permissions import is_admin, is_superadmin
from .services import users

# Fonts come from Google; everything else is served by this app. No inline scripts.
CSP = ("default-src 'self'; "
       "style-src 'self' https://fonts.googleapis.com; "
       "font-src https://fonts.gstatic.com; "
       "img-src 'self' data:; "
       "frame-ancestors 'none'; base-uri 'self'; form-action 'self'")


def csrf_token() -> str:
    if "csrf" not in session:
        session["csrf"] = secrets.token_hex(16)
    return session["csrf"]


def check_csrf():
    if request.method in ("POST", "PUT", "PATCH", "DELETE"):
        sent = request.form.get("csrf") or request.headers.get("X-CSRF-Token", "")
        if not sent or not sent.isascii() or not secrets.compare_digest(sent, session.get("csrf", "")):
            if request.path.startswith("/api/"):
                return jsonify(error="CSRF token missing or expired. Refresh the page."), 400
            abort(400, "Form expired. Go back, refresh the page and try again.")
    return None


def security_headers(resp):
    # Stop the browser showing protected pages from cache after logout
    resp.headers["Cache-Control"] = "no-store"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["Referrer-Policy"] = "same-origin"
    resp.headers["Content-Security-Policy"] = CSP
    if current_app.config["SESSION_COOKIE_SECURE"]:
        resp.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return resp


def client_ip() -> str:
    # Behind Vercel, ProxyFix (TRUST_PROXY=1) has already put the visitor's address here
    return request.remote_addr or "?"


def _session_seconds(remember: bool) -> int:
    cfg = current_app.config
    return cfg["REMEMBER_DAYS"] * 86400 if remember else cfg["SESSION_HOURS"] * 3600


def start_session(user, remember: bool = False) -> None:
    """Sign `user` in on this browser. Clearing first gives a fresh session (and CSRF token), so
    nothing set before sign-in carries over. Remembers the account's session version (see _load_user).
    Without "Remember me" the cookie ends with the browser and expires after SESSION_HOURS idle."""
    session.clear()
    session.permanent = remember
    session["user_id"] = user["id"]
    session["ver"] = user["session_version"]
    session["remember"] = remember
    session["exp"] = time.time() + _session_seconds(remember)


def safe_next(target: str | None) -> str:
    # Only allow redirects back into this site
    if (target and target.startswith("/") and not target.startswith("//") and "\\" not in target
            and not any(ord(c) < 32 or ord(c) == 127 for c in target)):
        return target
    return url_for("main.calculator")


def _load_user():
    """The signed-in, active user, or None. A password, role or status change since sign-in
    bumps the account's session_version, which signs out every older session."""
    uid = session.get("user_id")
    if uid is None:
        return None
    if session.get("exp", 0) < time.time():
        return None
    user = users.get_active(uid)
    if user is None or user["session_version"] != session.get("ver"):
        return None
    if users.needs_verification(user) and current_app.config["REQUIRE_EMAIL_VERIFICATION"]:
        return None
    session["exp"] = time.time() + _session_seconds(bool(session.get("remember")))
    return user


def login_url(path: str) -> str:
    """Where to send a signed-out visitor: admin pages go to the admin sign-in, keeping the destination."""
    endpoint = "auth.admin_login" if path.startswith("/admin/") else "auth.login"
    return url_for(endpoint, next=path)


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        user = _load_user()
        if user is None:
            session.clear()
            return redirect(login_url(request.path))
        g.user = user
        return view(*args, **kwargs)
    return wrapped


def admin_required(view):
    """Admins and the Super Admin."""
    @wraps(view)
    @login_required
    def wrapped(*args, **kwargs):
        if not is_admin(g.user):
            abort(403)
        return view(*args, **kwargs)
    return wrapped


def superadmin_required(view):
    @wraps(view)
    @login_required
    def wrapped(*args, **kwargs):
        if not is_superadmin(g.user):
            abort(403)
        return view(*args, **kwargs)
    return wrapped


def api_login_required(view):
    """Like login_required, but answers with JSON 401 instead of redirecting."""
    @wraps(view)
    def wrapped(*args, **kwargs):
        user = _load_user()
        if user is None:
            return jsonify(error="Not signed in."), 401
        g.user = user
        return view(*args, **kwargs)
    return wrapped
