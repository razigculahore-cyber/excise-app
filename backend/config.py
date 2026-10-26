"""Settings, read once from the environment when the app starts."""
import os
import secrets
from datetime import timedelta

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INSTANCE_DIR = os.path.join(BASE_DIR, "instance")
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")
# Served at /static/... by Flask locally and by Vercel's CDN in production (Vercel serves public/ directly)
STATIC_DIR = os.path.join(BASE_DIR, "public", "static")

try:
    # On your computer, settings such as DATABASE_URL come from .env (never committed).
    # python-dotenv is a runtime package; on Vercel the variables are set in the dashboard.
    from dotenv import load_dotenv
    load_dotenv(os.path.join(BASE_DIR, ".env"))
except ImportError:
    pass


def _flag(name: str, default: bool) -> bool:
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


def load_secret_key(instance_dir: str) -> str:
    """Create a random secret key once and keep it, so logins survive restarts."""
    os.makedirs(instance_dir, exist_ok=True)
    path = os.path.join(instance_dir, "secret_key")
    if not os.path.exists(path):
        with open(path, "w") as f:
            f.write(secrets.token_hex(32))
    with open(path) as f:
        return f.read().strip()


def app_env() -> str:
    """'production' on Vercel (it sets VERCEL=1) unless APP_ENV says otherwise; else 'development'."""
    return os.environ.get("APP_ENV") or ("production" if os.environ.get("VERCEL") else "development")


def build_config(instance_dir: str = INSTANCE_DIR) -> dict:
    production = app_env() == "production"
    secret = os.environ.get("SECRET_KEY", "")
    if production and len(secret) < 32:
        # Vercel's disk is read-only and per-instance, so the key must come from the environment
        raise RuntimeError("SECRET_KEY must be set (at least 32 characters) when APP_ENV=production.")
    secure = _flag("HTTPS", production)
    if production and not secure:
        raise RuntimeError("HTTPS must be enabled in production so session cookies remain secure.")
    return {
        "APP_ENV": "production" if production else "development",
        "SECRET_KEY": secret or load_secret_key(instance_dir),
        # PostgreSQL connection string (Supabase PostgreSQL). Never hard-code it; set it in .env or on Vercel.
        "DATABASE_URL": os.environ.get("DATABASE_URL", ""),
        # Optional direct (non-pooled) connection for `flask init-db` and migrations
        "DATABASE_URL_UNPOOLED": os.environ.get("DATABASE_URL_UNPOOLED", ""),
        # Times are stored in UTC and shown in this zone
        "APP_TIMEZONE": os.environ.get("APP_TIMEZONE", "Asia/Karachi"),
        # Trust X-Forwarded-For/-Proto from one proxy (Vercel) so client IPs and https are seen correctly
        "TRUST_PROXY": _flag("TRUST_PROXY", production),
        "SESSION_COOKIE_HTTPONLY": True,
        "SESSION_COOKIE_SAMESITE": "Lax",
        # HTTPS=1 (the default in production): cookie only sent over https, and HSTS is switched on
        "SESSION_COOKIE_SECURE": secure,
        # The __Host- prefix makes browsers refuse the cookie unless it is Secure and for this site only
        "SESSION_COOKIE_NAME": "__Host-session" if secure else "session",
        # The cookie's upper bound. Each session also carries its own expiry (security.start_session):
        # SESSION_HOURS since last use, or REMEMBER_DAYS when "Remember me" was ticked.
        "PERMANENT_SESSION_LIFETIME": timedelta(days=30),
        "SESSION_HOURS": 8,
        "REMEMBER_DAYS": 30,
        "MAX_CONTENT_LENGTH": 256 * 1024,  # no request needs more; stops oversized posts early
        # Public signup creates Users only; operators may explicitly disable it.
        "ALLOW_SIGNUP": _flag("ALLOW_SIGNUP", True),
        # Signup needs no confirmation mail. Email OTPs are used for password recovery.
        "REQUIRE_EMAIL_VERIFICATION": _flag("REQUIRE_EMAIL_VERIFICATION", False),
        "MIN_PASSWORD_LENGTH": 10,
        "MIN_STRONG_PASSWORD_LENGTH": 10,  # sign-up and emailed password resets
        "MAX_FAILED_ATTEMPTS": 5,          # wrong passwords allowed...
        "LOCKOUT_SECONDS": 15 * 60,        # ...within this window before the account is locked
        "MAX_SAVED_ESTIMATES": 500,        # per user
        # Emailed links. PUBLIC_BASE_URL (e.g. https://excise.example.com) is required in production
        # so links never depend on the request's Host header.
        "PUBLIC_BASE_URL": os.environ.get("PUBLIC_BASE_URL", "").rstrip("/"),
        "VERIFY_TOKEN_HOURS": 24,
        "RESET_TOKEN_MINUTES": 30,
        "OTP_SECONDS": 300,
        "OTP_MAX_ATTEMPTS": 5,
        "OTP_RESEND_SECONDS": 60,
        "RESET_GRANT_SECONDS": 300,
        "OTP_VERIFY_LIMIT_PER_IP": (30, 5 * 60),
        "LOGIN_LIMIT_PER_IP": (50, 15 * 60),
        "LOGIN_LIMIT_PER_ACCOUNT": (20, 15 * 60),
        "SMTP_HOST": os.environ.get("SMTP_HOST", ""),
        "SMTP_PORT": int(os.environ.get("SMTP_PORT") or 587),
        "SMTP_USERNAME": os.environ.get("SMTP_USERNAME", ""),
        "SMTP_PASSWORD": os.environ.get("SMTP_PASSWORD", ""),
        # starttls (port 587), ssl (port 465) or none (a local test catcher such as Mailpit only)
        "SMTP_SECURITY": (os.environ.get("SMTP_SECURITY") or "starttls").strip().lower(),
        "MAIL_FROM": os.environ.get("MAIL_FROM", ""),
        # Requests allowed per window: (count, seconds)
        "SIGNUP_LIMIT": (5, 60 * 60),         # per IP
        "EMAIL_LIMIT_PER_IP": (10, 60 * 60),  # verification resends and reset requests
        "EMAIL_LIMIT_PER_ADDRESS": (3, 60 * 60),
    }
