"""Transactional email (verification and password-reset links) over SMTP, configured from the environment.

Nothing here logs message bodies: they contain single-use links.
"""
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import make_msgid
from urllib.parse import urlsplit

from flask import current_app, render_template, request, url_for


class MailNotConfigured(Exception):
    pass


class MailFailed(Exception):
    pass


def problem() -> str | None:
    """What's missing before email can be sent, or None when it's ready."""
    cfg = current_app.config
    missing = [name for name in ("SMTP_HOST", "MAIL_FROM") if not cfg[name]]
    if cfg["APP_ENV"] == "production" and not cfg["PUBLIC_BASE_URL"]:
        missing.append("PUBLIC_BASE_URL")
    if missing:
        return "Email is not configured: set " + ", ".join(missing) + " (see .env.example)."
    if cfg["PUBLIC_BASE_URL"]:
        try:
            origin = urlsplit(cfg["PUBLIC_BASE_URL"])
            if (origin.scheme not in ("http", "https") or not origin.hostname or origin.username
                    or origin.password or origin.query or origin.fragment or origin.path not in ("", "/")
                    or (cfg["APP_ENV"] == "production" and origin.scheme != "https")):
                return "PUBLIC_BASE_URL must be a valid HTTPS origin in production."
        except ValueError:
            return "PUBLIC_BASE_URL must be a valid origin."
    if cfg["SMTP_SECURITY"] not in ("starttls", "ssl", "none"):
        return "SMTP_SECURITY must be starttls, ssl or none."
    if cfg["SMTP_SECURITY"] == "none" and cfg["APP_ENV"] == "production":
        return "SMTP_SECURITY=none is only for a local test mail catcher, never production."
    return None


def link(endpoint: str, **values) -> str:
    """Absolute URL for an emailed link, built from PUBLIC_BASE_URL rather than the request's Host header."""
    base = current_app.config["PUBLIC_BASE_URL"] or request.host_url.rstrip("/")
    return base + url_for(endpoint, **values)


def send_template(to: str, subject: str, template: str, **context) -> None:
    """Render email/<template>.txt and .html and send them. Raises MailNotConfigured or MailFailed."""
    reason = problem()
    if reason:
        raise MailNotConfigured(reason)
    cfg = current_app.config
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = cfg["MAIL_FROM"]
    msg["To"] = to
    msg["Message-ID"] = make_msgid()
    msg.set_content(render_template(f"email/{template}.txt", **context))
    msg.add_alternative(render_template(f"email/{template}.html", **context), subtype="html")
    try:
        _deliver(msg)
    except (smtplib.SMTPException, OSError) as e:
        # The class name is enough to diagnose; the message could echo server details
        current_app.logger.warning("Email delivery failed: %s", type(e).__name__)
        raise MailFailed() from None


def _deliver(msg: EmailMessage) -> None:
    cfg = current_app.config
    context = ssl.create_default_context()
    if cfg["SMTP_SECURITY"] == "ssl":
        server = smtplib.SMTP_SSL(cfg["SMTP_HOST"], cfg["SMTP_PORT"], timeout=10, context=context)
    else:
        server = smtplib.SMTP(cfg["SMTP_HOST"], cfg["SMTP_PORT"], timeout=10)
    with server:
        if cfg["SMTP_SECURITY"] == "starttls":
            server.starttls(context=context)
        if cfg["SMTP_USERNAME"]:
            server.login(cfg["SMTP_USERNAME"], cfg["SMTP_PASSWORD"])
        server.send_message(msg)
