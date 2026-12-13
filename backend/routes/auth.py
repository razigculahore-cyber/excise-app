"""Sign in (user and admin), sign up, email verification, password reset, sign out and change password.

There is no web setup page: the Super Admin is created from the terminal (`flask create-superadmin`)
or by the SQLite migration, so no visitor can make themselves an admin. Website sign-ups are always
normal users. /login and /admin/login are separate endpoints, so url_for() always builds the right one.
"""
import time

from flask import (
    Blueprint,
    abort,
    current_app,
    flash,
    g,
    get_flashed_messages,
    jsonify,
    redirect,
    render_template,
    request,
    session,
    url_for,
)

from ..db import get_db
from ..permissions import USER, is_admin
from ..security import _load_user, api_login_required, client_ip, csrf_token, login_required, safe_next, start_session
from ..services import audit, mail, otp, ratelimit, tokens, users

bp = Blueprint("auth", __name__)

GENERIC_EMAIL_SENT = "If an account matches that address, we've sent a link to it. Check your inbox and spam folder."
GENERIC_OTP_SENT = "If an eligible account matches that address, we've sent a verification code."


def _mail_unavailable(reason: str) -> str:
    # Developers see exactly what to configure; visitors in production see a plain message
    if current_app.config["APP_ENV"] == "production":
        return "Email can't be sent right now. Please try again later or contact the administrator."
    return reason


def _identifier() -> str:
    # "username" is the field name older sign-in forms (and saved password managers) used
    return (request.form.get("identifier") or request.form.get("username") or "").strip()


def _login_page(template: str, status: int = 200, **context):
    if not request.path.startswith("/api/"):
        return render_template(template, **context), status
    return jsonify(
        csrf=csrf_token(),
        messages=get_flashed_messages(),
        allow_signup=current_app.config["ALLOW_SIGNUP"],
        signed_in=bool(context.get("signed_in")),
        unverified=context.get("unverified"),
    ), status


def _login_success(target: str):
    if request.path.startswith("/api/"):
        return jsonify(destination=target)
    return redirect(target)


def _check_credentials(identifier: str, template: str, **context):
    """Shared sign-in checks. Returns (user, None) on success or (None, response) on failure."""
    cfg = current_app.config
    pw = request.form.get("password", "")
    ip = client_ip()
    context = {"identifier": identifier, **context}
    if len(identifier) > 254:
        flash("Wrong email/username or password.", "error")
        return None, _login_page(template, 401, identifier="")

    user = users.get_by_login(identifier)
    account_key = str(user["id"]) if user else identifier.lower()[:254]
    if not (ratelimit.allow("login:ip", ip, cfg["LOGIN_LIMIT_PER_IP"])
            and ratelimit.allow("login:account", account_key, cfg["LOGIN_LIMIT_PER_ACCOUNT"])):
        flash("Too many sign-in attempts. Please try again later.", "error")
        return None, _login_page(template, 429, **context)

    if users.recent_failures(identifier, ip) >= cfg["MAX_FAILED_ATTEMPTS"]:
        audit.log("login_locked", username=identifier, ip=ip)
        flash(f"Too many wrong attempts. Try again in {cfg['LOCKOUT_SECONDS'] // 60} minutes.", "error")
        return None, _login_page(template, 429, **context)

    password_ok = users.verify(user, pw)
    if user and user["is_active"] and password_ok:
        return user, None

    users.record_failure(identifier, ip)
    audit.log("login_failed", username=identifier, ip=ip)
    if user and not user["is_active"] and password_ok:
        flash("This account is disabled. Ask the admin to enable it.", "error")
    else:
        flash(context.get("wrong_message", "Wrong email/username or password."), "error")
    return None, _login_page(template, 401, **context)


def _finish_sign_in(user, remember: bool = False) -> None:
    ip = client_ip()
    users.clear_failures(_identifier(), ip)
    users.touch_login(user["id"])
    audit.log("login", user, ip=ip)
    start_session(user, remember=remember)


@bp.route("/api/login", methods=["GET", "POST"])
@bp.route("/login", methods=["GET", "POST"])
def login():
    signed_in = _load_user()
    if signed_in is not None:
        if signed_in["role"] == USER:
            return _login_success(safe_next(request.args.get("next")))
        return _login_page("auth/login.html", signed_in=signed_in, identifier="")

    identifier = ""
    if request.method == "POST":
        identifier = _identifier()
        user, failed = _check_credentials(identifier, "auth/login.html")
        if failed:
            return failed
        if user["role"] != USER:
            users.record_failure(identifier, client_ip())
            audit.log("login_failed", username=identifier, detail="wrong sign-in portal", ip=client_ip())
            flash("Wrong email/username or password.", "error")
            return _login_page("auth/login.html", 401, identifier=identifier)
        if users.needs_verification(user) and current_app.config["REQUIRE_EMAIL_VERIFICATION"]:
            # The password was right, so saying why is safe and saves a support call
            flash("Confirm your email address before signing in. We can send a new link.", "error")
            return _login_page("auth/login.html", 403, identifier=identifier, unverified=user["email"])
        _finish_sign_in(user, remember=request.form.get("remember") == "1")
        return _login_success(safe_next(request.args.get("next")))

    return _login_page("auth/login.html", identifier=identifier)


@bp.route("/api/admin/login", methods=["GET", "POST"])
@bp.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    signed_in = _load_user()
    if signed_in is not None:
        if is_admin(signed_in):
            return _login_success(safe_next(request.args.get("next") or url_for("admin.user_list")))
        return _login_page("auth/admin_login.html", signed_in=signed_in, identifier="")

    identifier = ""
    if request.method == "POST":
        identifier = _identifier()
        user, failed = _check_credentials(identifier, "auth/admin_login.html",
                                          wrong_message="Wrong admin username or password.")
        if failed:
            return failed
        if not is_admin(user):
            # Same answer as a wrong password, so this page can't be used to test normal accounts
            users.record_failure(identifier, client_ip())
            audit.log("login_failed", username=identifier, detail="admin sign-in by non-admin", ip=client_ip())
            flash("Wrong admin username or password.", "error")
            return _login_page("auth/admin_login.html", 401, identifier=identifier)
        _finish_sign_in(user)
        return _login_success(safe_next(request.args.get("next") or url_for("admin.user_list")))

    return _login_page("auth/admin_login.html", identifier=identifier)


def _send_verification(user) -> str | None:
    """Email a fresh verification link. Returns an error message, or None once the email was accepted."""
    hours = current_app.config["VERIFY_TOKEN_HOURS"]
    reason = mail.problem()
    if reason:
        return _mail_unavailable(reason)
    token = tokens.issue(user["id"], tokens.VERIFY_EMAIL, hours * 3600)
    try:
        mail.send_template(user["email"], "Confirm your email · Excise Fee Estimator", "verify",
                           user=user, link=mail.link("auth.verify_email", token=token), hours=hours)
    except mail.MailFailed:
        return _mail_unavailable("The mail server refused the message. Check the SMTP settings and try again.")
    return None


@bp.route("/signup", methods=["GET", "POST"])
def signup():
    if not current_app.config["ALLOW_SIGNUP"]:
        flash("Sign-up is turned off. Ask the admin to create an account for you.", "error")
        return redirect(url_for("auth.login"))
    if _load_user() is not None:
        return redirect(url_for("main.calculator"))

    form = {"username": "", "full_name": "", "email": "", "terms": ""}
    if request.method == "POST":
        form = {k: request.form.get(k, "").strip() for k in form}
        form["email"] = users.normalize_email(form["email"])
        pw = request.form.get("password", "")
        errors = {}
        if problem := users.username_problem(form["username"]):
            errors["username"] = problem
        elif not all(c.isascii() and (c.isalnum() or c in "_.-") for c in form["username"]):
            errors["username"] = "Use letters, numbers, dots, underscores or hyphens."
        if len(form["full_name"]) > 100:
            errors["full_name"] = "Full name must be 100 characters or fewer."
        if problem := users.email_problem(form["email"]):
            errors["email"] = problem
        if problem := users.strong_password_problem(pw, request.form.get("confirm", ""), form["email"]):
            errors["password"] = problem
        if form["terms"] != "1":
            errors["terms"] = "Accept the Terms and Privacy Policy to continue."
        username_taken = users.get_by_username(form["username"]) is not None
        email_username_taken = users.get_by_username(form["email"]) is not None
        if username_taken:
            errors["username"] = "An account with this username already exists. Choose another."
        if email_username_taken:
            errors["email"] = "An account with this email already exists. Sign in or contact an administrator."
        email_taken = users.get_by_email(form["email"]) is not None
        if email_taken:
            errors["email"] = "An account with this email already exists. Sign in or use Forgot Password."
        if errors:
            status = 409 if username_taken or email_username_taken or email_taken else 400
            return render_template("auth/signup.html", form=form, errors=errors), status

        if not ratelimit.allow("signup", client_ip(), current_app.config["SIGNUP_LIMIT"]):
            flash("Too many sign-ups from this network. Please try again later.", "error")
            return render_template("auth/signup.html", form=form, errors={}), 429
        try:
            # Always a normal user with an unconfirmed address: nothing in the request can choose the role
            uid = users.create_public(form["email"], form["full_name"] or form["username"], pw,
                                      username=form["username"])
        except users.EmailTaken:
            errors["email"] = "An account with this username or email already exists. Sign in or reset your password."
            return render_template("auth/signup.html", form=form, errors=errors), 409
        user = users.get(uid)
        audit.log("signup", user, ip=client_ip())

        if not current_app.config["REQUIRE_EMAIL_VERIFICATION"]:
            users.touch_login(uid)
            start_session(user)
            flash("Account created successfully. You're ready to calculate and save estimates.", "ok")
            return redirect(url_for("main.calculator"))
        error = _send_verification(user)
        session["pending_email"] = user["email"]
        if error:
            flash("Your account was created, but the confirmation email was not sent. " + error, "error")
        return redirect(url_for("auth.check_email", sent="0" if error else "1"))

    return render_template("auth/signup.html", form=form, errors={})


@bp.route("/check-email")
def check_email():
    if not current_app.config["REQUIRE_EMAIL_VERIFICATION"]:
        session.pop("pending_email", None)
        return redirect(url_for("auth.login"))
    return render_template("auth/check_email.html", email=session.get("pending_email", ""),
                           sent=request.args.get("sent") == "1")


@bp.route("/verify-email/<token>")
def verify_email(token: str):
    with get_db().transaction():
        uid = tokens.peek(token, tokens.VERIFY_EMAIL)
        if uid is not None:
            tokens.lock_user(uid)
            uid = tokens.consume(token, tokens.VERIFY_EMAIL)
        user = users.get(uid) if uid is not None else None
        if user is None:
            return render_template("auth/link_result.html", ok=False, title="Link expired or already used",
                                   text="This confirmation link is no longer valid. Request a new one below."), 400
        users.mark_email_verified(uid)
        audit.log("email_verified", user, ip=client_ip())
    session.pop("pending_email", None)
    flash("Email confirmed. Sign in with your username or email and password.", "ok")
    return redirect(url_for("auth.login"))


def _email_request_allowed(kind: str, email: str) -> bool:
    cfg = current_app.config
    return (ratelimit.allow(kind + ":ip", client_ip(), cfg["EMAIL_LIMIT_PER_IP"])
            and ratelimit.allow(kind + ":email", email, cfg["EMAIL_LIMIT_PER_ADDRESS"]))


@bp.route("/verify-email/resend", methods=["GET", "POST"])
def resend_verification():
    if not current_app.config["REQUIRE_EMAIL_VERIFICATION"]:
        session.pop("pending_email", None)
        return redirect(url_for("auth.login"))
    email = users.normalize_email(request.values.get("email", "") or session.get("pending_email", ""))
    if request.method == "POST":
        if users.email_problem(email):
            flash("Enter a valid email address.", "error")
            return render_template("auth/email_request.html", mode="verify", email=email), 400
        if reason := mail.problem():
            flash(_mail_unavailable(reason), "error")
            return render_template("auth/email_request.html", mode="verify", email=email), 503
        if not _email_request_allowed("resend", email):
            flash("Too many requests. Please wait a while before asking for another email.", "error")
            return render_template("auth/email_request.html", mode="verify", email=email), 429
        user = users.get_by_email(email)
        if user and user["is_active"] and users.needs_verification(user):
            _send_verification(user)
        flash(GENERIC_EMAIL_SENT, "ok")
        return redirect(url_for("auth.login"))
    return render_template("auth/email_request.html", mode="verify", email=email)


@bp.route("/forgot-password", methods=["GET", "POST"])
def forgot_password():
    email = users.normalize_email(request.form.get("email", ""))
    if request.method == "POST":
        if users.email_problem(email):
            flash("Enter a valid email address.", "error")
            return render_template("auth/email_request.html", mode="reset", email=email), 400
        if reason := mail.problem():
            flash(_mail_unavailable(reason), "error")
            return render_template("auth/email_request.html", mode="reset", email=email), 503
        return _request_otp(email)
    return render_template("auth/email_request.html", mode="reset", email=email)


def _request_otp(email: str):
    cfg = current_app.config
    if not _email_request_allowed("reset", email):
        flash("Too many requests. Please wait before asking for another code.", "error")
        return render_template("auth/email_request.html", mode="reset", email=email), 429
    if not ratelimit.allow("otp:cooldown", email, (1, cfg["OTP_RESEND_SECONDS"])):
        flash("Please wait 60 seconds between code requests.", "error")
        return render_template("auth/email_request.html", mode="reset", email=email), 429
    if reason := mail.problem():
        flash(_mail_unavailable(reason), "error")
        return render_template("auth/email_request.html", mode="reset", email=email), 503
    handle, code, eligible = otp.issue(email)
    if eligible:
        user = users.get_by_email(email)
        try:
            mail.send_template(email, "Your password reset code · Excise Fee Estimator", "otp",
                               user=user, code=code)
            audit.log("reset_requested", user, ip=client_ip())
        except mail.MailFailed:
            pass  # Same response for unknown accounts and failed delivery; mail logs only error class.
    session.pop("reset_token", None)
    session["reset_challenge"] = handle
    session["reset_email"] = email
    session["otp_expires"] = time.time() + cfg["OTP_SECONDS"]
    session["otp_resend"] = time.time() + cfg["OTP_RESEND_SECONDS"]
    flash(GENERIC_OTP_SENT, "ok")
    return redirect(url_for("auth.verify_reset_otp"))


def _otp_page(error=None, status=200):
    email = session.get("reset_email", "")
    local, _, domain = email.partition("@")
    return render_template("auth/verify_otp.html", email=(local[:1] + "•••@" + domain) if email else "your email",
                           expires=session.get("otp_expires", 0), resend=session.get("otp_resend", 0),
                           error=error), status


@bp.route("/forgot-password/verify", methods=["GET", "POST"])
def verify_reset_otp():
    if not session.get("reset_challenge"):
        return redirect(url_for("auth.forgot_password"))
    if request.method == "POST":
        if not ratelimit.allow("otp:verify:ip", client_ip(), current_app.config["OTP_VERIFY_LIMIT_PER_IP"]):
            return _otp_page("Too many attempts. Wait a few minutes before trying again.", 429)
        code = request.form.get("code", "").strip()
        grant = otp.verify(session["reset_challenge"], code)
        if grant is None:
            return _otp_page("The code is incorrect, expired or no longer available. Request a new code.", 400)
        session["reset_token"] = grant
        session.pop("reset_challenge", None)
        session.pop("reset_email", None)
        return redirect(url_for("auth.reset_password_form"))
    return _otp_page()


@bp.post("/forgot-password/resend")
def resend_reset_otp():
    email = session.get("reset_email", "")
    if not session.get("reset_challenge") or users.email_problem(email):
        return redirect(url_for("auth.forgot_password"))
    return _request_otp(email)


@bp.route("/reset-password/<token>")
def reset_password(token: str):
    # Move the secret out of the address bar (and away from Referer headers and history) before showing the form
    session["reset_token"] = token
    return redirect(url_for("auth.reset_password_form"))


@bp.route("/reset-password", methods=["GET", "POST"])
def reset_password_form():
    token = session.get("reset_token", "")
    uid = tokens.peek(token, tokens.RESET_PASSWORD)
    user = users.get_active(uid) if uid is not None else None
    if user is None or user["role"] == "superadmin":
        session.pop("reset_token", None)
        return render_template("auth/link_result.html", ok=False, title="Link expired or already used",
                               text="This password-reset link is no longer valid. Request a new one below.",
                               mode="reset"), 400

    if request.method == "POST":
        pw = request.form.get("password", "")
        if problem := users.strong_password_problem(pw, request.form.get("confirm", ""), user["email"] or ""):
            return render_template("auth/reset_password.html", user=user, error=problem), 400
        if not tokens.reset_password(token, pw, client_ip()):
            abort(400, "This password-reset link was already used. Request a new one.")
        session.clear()
        flash("Your password was changed. Sign in with your new password.", "ok")
        return redirect(url_for("auth.login"))

    return render_template("auth/reset_password.html", user=user, error=None)


@bp.route("/terms")
def terms():
    return render_template("auth/legal.html", page="terms")


@bp.route("/privacy")
def privacy():
    return render_template("auth/legal.html", page="privacy")


@bp.route("/logout", methods=["POST"])
def logout():
    uid = session.get("user_id")
    user = users.get(uid) if uid is not None else None
    if user:
        audit.log("logout", user, ip=client_ip())
    session.clear()
    flash("You've been signed out.", "ok")
    endpoint = "auth.admin_login" if request.args.get("portal") == "admin" else "auth.login"
    return redirect(url_for(endpoint))


@bp.route("/account", methods=["GET", "POST"])
@login_required
def account():
    if request.method == "POST":
        problem = _change_password()
        if problem:
            flash(problem, "error")
        else:
            flash(ACCOUNT_UPDATED, "ok")
            return redirect(url_for("auth.account"))
    return render_template("auth/account.html")


ACCOUNT_UPDATED = "Password changed. Any other devices have been signed out."


def _change_password():
    if not users.verify(g.user, request.form.get("current", "")):
        return "Your current password is wrong."
    password = request.form.get("password", "")
    problem = users.strong_password_problem(password, request.form.get("confirm", ""), g.user["email"] or "")
    if problem:
        return problem
    # Signs out the account's other sessions; this browser stays signed in.
    session["ver"] = users.set_password(g.user["id"], password)
    audit.log("password_changed", g.user, ip=client_ip())
    return None


@bp.post("/api/account/password")
@api_login_required
def change_password():
    problem = _change_password()
    if problem:
        return jsonify(error=problem), 400
    return jsonify(message=ACCOUNT_UPDATED)
