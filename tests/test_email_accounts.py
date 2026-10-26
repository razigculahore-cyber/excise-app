"""Separate user/admin sign-in pages, email sign-up, verification and password reset."""
import re

import pytest
from conftest import ESTIMATE, flashes, link_in, uid_of

from backend.db import get_db
from backend.services import tokens, users

PW = "Strongpass123"
SIGNUP = {"username": "ayesha", "full_name": "Ayesha Khan", "email": "Ayesha@Example.com",
          "password": PW, "confirm": PW, "terms": "1"}


def signup(browser, follow=False, **changes):
    if "email" in changes and "username" not in changes:
        local = changes["email"].strip().split("@")[0].lower()
        if re.fullmatch(r"[a-zA-Z0-9_.-]+", local):
            changes["username"] = local
    return browser.post("/signup", {**SIGNUP, **changes}, follow_redirects=follow)


def verified_user(app, browser, outbox):
    signup(browser)
    assert browser.get(link_in(outbox[-1], "/verify-email/")).status_code == 302
    return users_row(app, "ayesha@example.com")


def users_row(app, email):
    with app.app_context():
        return users.get_by_email(email)


def sign_in(browser, identifier, password, url="/login"):
    return browser.post(url, {"identifier": identifier, "password": password})


def hrefs(resp):
    return re.findall(r'href="([^"]+)"', resp.get_data(as_text=True))


def test_public_signup_enabled_by_default_and_email_login_works(monkeypatch, tmp_path, database_url, outbox):
    from conftest import Browser

    from backend import create_app

    monkeypatch.delenv("ALLOW_SIGNUP", raising=False)
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("SECRET_KEY", "test")
    monkeypatch.setenv("HTTPS", "0")
    default_app = create_app({
        "TESTING": True, "DATABASE_URL": database_url, "REQUIRE_EMAIL_VERIFICATION": True,
        "SMTP_HOST": "mail.test", "MAIL_FROM": "test@example.com", "PUBLIC_BASE_URL": "https://excise.test",
    }, instance_dir=str(tmp_path))
    assert default_app.config["ALLOW_SIGNUP"] is True
    visitor = Browser(default_app.test_client())
    page = visitor.get("/login").get_data(as_text=True)
    assert "Don't have an account?" in page
    assert '<a href="/signup">Create Account</a>' in page
    assert "Ask an administrator to create one for you" not in page
    assert visitor.get("/signup").status_code == 200
    assert signup(visitor, role="superadmin", is_admin="1").status_code == 302
    assert sign_in(visitor, "ayesha@example.com", PW).status_code == 403
    assert visitor.get(link_in(outbox[-1], "/verify-email/")).headers["Location"] == "/login"
    assert sign_in(visitor, "ayesha@example.com", PW).headers["Location"] == "/"
    assert visitor.api("GET", "/api/me").get_json()["role"] == "user"
    assert visitor.get("/admin/users").status_code == 403


def test_disabled_signup_never_shows_administrator_approval_message(app, browser):
    app.config["ALLOW_SIGNUP"] = False
    assert "Ask an administrator to create one for you" not in browser.get("/login").get_data(as_text=True)


# ------------------------------------------------------------------ navigation

def test_admin_page_user_login_button_opens_the_user_page(browser):
    page = browser.get("/admin/login")
    assert page.status_code == 200 and "Sign in as Admin" in page.get_data(as_text=True)
    assert "/login" in hrefs(page)
    user_page = browser.get("/login").get_data(as_text=True)
    assert "Sign in as Admin" not in user_page and "Admin Login" in user_page


def test_user_page_admin_login_button_opens_the_admin_page(browser):
    assert "/admin/login" in hrefs(browser.get("/login"))
    assert "Sign in as Admin" in browser.get("/admin/login").get_data(as_text=True)


def test_signed_out_redirects_go_to_the_matching_sign_in_page(browser):
    assert browser.get("/").headers["Location"] == "/login?next=/"
    assert browser.get("/admin/users").headers["Location"] == "/admin/login?next=/admin/users"


def test_no_redirect_loops_when_signed_in(make_user):
    ali = make_user("ali")
    assert ali.get("/login").headers["Location"] == "/"
    assert ali.get("/admin/login").status_code == 200   # explicit sign-out notice, no silent role switch
    assert ali.get("/").status_code == 200
    adam = make_user("adam", role="admin")
    assert adam.get("/admin/login").headers["Location"] == "/admin/users"
    assert adam.get("/admin/users").status_code == 200


def test_admin_sign_in_keeps_the_intended_destination(make_user, make_browser, boss):
    make_user("adam", role="admin", login=False)
    b = make_browser()
    resp = sign_in(b, "adam", "adampass1", "/admin/login?next=/admin/users")
    assert resp.headers["Location"] == "/admin/users"
    b2 = make_browser()
    assert sign_in(b2, "boss", "adminpass1", "/admin/login?next=//evil.example").headers["Location"] == "/"


def test_admin_page_rejects_normal_users_like_a_wrong_password(make_user, make_browser):
    make_user("ali", login=False)
    b = make_browser()
    resp = sign_in(b, "ali", "alipass1", "/admin/login")
    assert resp.status_code == 401 and "Wrong admin username or password" in flashes(resp)
    assert b.get("/").status_code == 302          # no session was started
    assert sign_in(b, "ali", "alipass1").status_code == 302   # the user page still works


def test_admin_page_accepts_admin_and_superadmin(make_user, make_browser, boss):
    make_user("adam", role="admin", login=False)
    for name, pw in (("adam", "adampass1"), ("boss", "adminpass1")):
        b = make_browser()
        assert sign_in(b, name, pw, "/admin/login").headers["Location"] == "/admin/users"
        assert b.get("/admin/users").status_code == 200


def test_no_admin_signup_anywhere(browser):
    for url in ("/login", "/admin/login", "/signup"):
        page = browser.get(url).get_data(as_text=True)
        assert 'name="role"' not in page
    assert "/signup" not in hrefs(browser.get("/admin/login"))
    assert browser.get("/admin/signup").status_code == 404


# ------------------------------------------------------------------ sign-up

def test_signup_creates_unverified_user_and_sends_email(app, browser, outbox):
    resp = signup(browser)
    assert resp.status_code == 302 and resp.headers["Location"].startswith("/check-email")
    assert "sent=1" in resp.headers["Location"]
    user = users_row(app, "AYESHA@example.com")
    assert user["email"] == "ayesha@example.com" and user["role"] == "user"
    assert user["email_verified_at"] is None
    assert user["password_hash"] != PW and PW not in user["password_hash"]
    assert len(outbox) == 1 and outbox[0]["To"] == "ayesha@example.com"
    assert link_in(outbox[0], "/verify-email/")
    assert "ayesha@example.com" in browser.get(resp.headers["Location"]).get_data(as_text=True)


def test_signup_cannot_choose_a_role(app, browser):
    signup(browser, role="superadmin", is_admin="1")
    assert users_row(app, "ayesha@example.com")["role"] == "user"


def test_duplicate_email_rejected_case_insensitively(browser, make_browser):
    signup(browser)
    resp = signup(make_browser(), email="  AYESHA@example.COM ")
    assert resp.status_code == 409 and "already exists" in resp.get_data(as_text=True)


@pytest.mark.parametrize("password,confirm,message", [
    ("short1", "short1", "at least 10"),
    ("onlyletterspassword", "onlyletterspassword", "letters and numbers"),
    ("12345678901", "12345678901", "letters and numbers"),
    ("Password12345", "Password12345", "too easy"),
    ("ayesha123456", "ayesha123456", "too easy"),
    ("Strongpass123", "Strongpass124", "don&#39;t match"),
])
def test_weak_or_mismatched_passwords_rejected(app, browser, password, confirm, message):
    resp = signup(browser, password=password, confirm=confirm)
    assert resp.status_code == 400 and message in resp.get_data(as_text=True)
    assert users_row(app, "ayesha@example.com") is None


@pytest.mark.parametrize("changes,message", [
    ({"email": "not-an-email"}, "valid email"),
    ({"email": ""}, "Enter your email"),
    ({"username": ""}, "username"),
    ({"terms": ""}, "Accept the Terms"),
])
def test_signup_field_validation(app, browser, changes, message):
    resp = signup(browser, **changes)
    body = resp.get_data(as_text=True)
    assert resp.status_code == 400 and message in body and 'aria-invalid="true"' in body


def test_signup_respects_allow_signup(app, browser):
    app.config["ALLOW_SIGNUP"] = False
    assert signup(browser).headers["Location"] == "/login"
    assert "/signup" not in hrefs(browser.get("/login"))


def test_signup_is_rate_limited_per_ip(app, make_browser):
    app.config["SIGNUP_LIMIT"] = (2, 3600)
    assert signup(make_browser(), email="a1@example.com").status_code == 302
    assert signup(make_browser(), email="a2@example.com").status_code == 302
    assert signup(make_browser(), email="a3@example.com").status_code == 429


def test_missing_smtp_config_is_reported_not_faked(app, browser, outbox):
    app.config["SMTP_HOST"] = ""
    resp = signup(browser, follow=True)
    body = resp.get_data(as_text=True)
    assert "was not sent" in body and "SMTP_HOST" in body
    assert "We sent a confirmation link" not in body and outbox == []


def test_production_hides_mail_config_details(app, browser):
    app.config.update(SMTP_HOST="", APP_ENV="production")
    body = signup(browser, follow=True).get_data(as_text=True)
    assert "was not sent" in body and "SMTP_HOST" not in body


# ------------------------------------------------------------------ verification

def test_unverified_account_cannot_sign_in(app, browser):
    signup(browser)
    resp = sign_in(browser, "ayesha@example.com", PW)
    assert resp.status_code == 403 and "Confirm your email" in flashes(resp)
    assert browser.get("/").status_code == 302


def test_verification_then_sign_in_with_email_and_use_calculator(app, browser, make_browser, outbox):
    signup(browser)
    page = browser.get(link_in(outbox[0], "/verify-email/"), follow_redirects=True)
    assert page.status_code == 200 and "Email confirmed" in page.get_data(as_text=True)
    assert "/login" in hrefs(page)
    assert users_row(app, "ayesha@example.com")["email_verified_at"]

    b = make_browser()
    resp = sign_in(b, "Ayesha@Example.com", PW)
    assert resp.status_code == 302 and resp.headers["Location"] == "/"
    assert b.get("/").status_code == 200
    assert b.api("POST", "/api/estimates", ESTIMATE).status_code in (200, 201)
    assert b.get("/admin/users").status_code == 403


def test_verification_link_is_single_use(browser, outbox):
    signup(browser)
    link = link_in(outbox[0], "/verify-email/")
    assert browser.get(link).status_code == 302
    resp = browser.get(link)
    assert resp.status_code == 400 and "no longer valid" in resp.get_data(as_text=True)


def test_expired_verification_link_fails(app, browser, outbox):
    signup(browser)
    with app.app_context():
        get_db().execute("UPDATE auth_tokens SET expires_at = 0")
    assert browser.get(link_in(outbox[0], "/verify-email/")).status_code == 400
    assert users_row(app, "ayesha@example.com")["email_verified_at"] is None


def test_garbage_and_wrong_purpose_tokens_fail(browser, outbox):
    assert browser.get("/verify-email/" + "x" * 43).status_code == 400
    assert browser.get("/verify-email/short").status_code == 400


def test_resend_replaces_old_link_and_is_generic(app, browser, make_browser, outbox):
    signup(browser)
    first = link_in(outbox[0], "/verify-email/")
    resp = make_browser().post("/verify-email/resend", {"email": "ayesha@example.com"})
    assert resp.status_code == 302 and len(outbox) == 2
    unknown = make_browser().post("/verify-email/resend", {"email": "nobody@example.com"}, follow_redirects=True)
    assert len(outbox) == 2 and "If an account matches" in flashes(unknown)
    assert browser.get(first).status_code == 400          # superseded
    assert browser.get(link_in(outbox[1], "/verify-email/")).status_code == 302


def test_resend_is_rate_limited(app, browser, make_browser, outbox):
    signup(browser)
    app.config["EMAIL_LIMIT_PER_ADDRESS"] = (2, 3600)
    b = make_browser()
    assert b.post("/verify-email/resend", {"email": "ayesha@example.com"}).status_code == 302
    assert b.post("/verify-email/resend", {"email": "ayesha@example.com"}).status_code == 302
    assert b.post("/verify-email/resend", {"email": "ayesha@example.com"}).status_code == 429
    assert len(outbox) == 3      # sign-up + two resends


def test_verification_can_be_switched_off(app, browser):
    app.config["REQUIRE_EMAIL_VERIFICATION"] = False
    assert signup(browser).headers["Location"] == "/"
    assert browser.get("/").status_code == 200


# ------------------------------------------------------------------ password reset


def legacy_link(app):
    """Previously emailed links remain supported; new requests now send OTPs."""
    with app.app_context():
        user = users.get_by_email("ayesha@example.com")
        return "/reset-password/" + tokens.issue(user["id"], tokens.RESET_PASSWORD, 1800)

def test_forgot_password_flow(app, browser, make_browser, outbox):
    verified_user(app, browser, outbox)
    phone = make_browser()
    sign_in(phone, "ayesha@example.com", PW)
    assert phone.get("/").status_code == 200

    b = make_browser()
    link = legacy_link(app)
    resp = b.get(link)
    assert resp.headers["Location"] == "/reset-password"          # token moved out of the URL
    assert b.get("/reset-password").status_code == 200
    assert b.post("/reset-password", {"password": "short", "confirm": "short"}).status_code == 400
    resp = b.post("/reset-password", {"password": "Newsecret456", "confirm": "Newsecret456"})
    assert resp.headers["Location"] == "/login"

    assert phone.get("/").status_code == 302                      # other sessions ended
    assert sign_in(make_browser(), "ayesha@example.com", PW).status_code == 401
    assert sign_in(make_browser(), "ayesha@example.com", "Newsecret456").status_code == 302


def test_reset_link_is_single_use(app, browser, make_browser, outbox):
    verified_user(app, browser, outbox)
    link = legacy_link(app)
    b = make_browser()
    b.get(link)
    assert b.post("/reset-password", {"password": "Newsecret456", "confirm": "Newsecret456"}).status_code == 302
    b2 = make_browser()
    b2.get(link)
    resp = b2.get("/reset-password")
    assert resp.status_code == 400 and "no longer valid" in resp.get_data(as_text=True)


def test_expired_reset_link_fails(app, browser, make_browser, outbox):
    verified_user(app, browser, outbox)
    link = legacy_link(app)
    with app.app_context():
        get_db().execute("UPDATE auth_tokens SET expires_at = 0 WHERE purpose = 'reset_password'")
    b = make_browser()
    b.get(link)
    assert b.post("/reset-password", {"password": "Newsecret456", "confirm": "Newsecret456"}).status_code == 400
    assert sign_in(make_browser(), "ayesha@example.com", PW).status_code == 302


def test_forgot_password_does_not_reveal_accounts(app, make_user, make_browser, outbox):
    make_user("ali", login=False)       # username account: no email to send to
    known = make_browser().post("/forgot-password", {"email": "ali@example.com"}, follow_redirects=True)
    unknown = make_browser().post("/forgot-password", {"email": "zz@example.com"}, follow_redirects=True)
    assert flashes(known) == flashes(unknown) and outbox == []


def test_superadmin_cannot_be_reset_by_email(app, boss, make_browser, outbox):
    with app.app_context():
        get_db().execute("UPDATE users SET email = 'boss@example.com', email_verified_at = now()"
                         " WHERE username = 'boss'")
    make_browser().post("/forgot-password", {"email": "boss@example.com"})
    assert outbox == []
    boss.logout()
    assert boss.login("boss", "adminpass1").status_code == 302


# ------------------------------------------------------------------ existing accounts and sessions

def test_username_accounts_still_sign_in(make_user, make_browser):
    make_user("Sana", login=False)
    assert sign_in(make_browser(), "sana", "Sanapass1").status_code == 302
    b = make_browser()      # the old form field name still works too
    assert b.post("/login", {"username": "sana", "password": "Sanapass1"}).status_code == 302


def test_email_users_estimates_stay_private(app, browser, make_browser, make_user, outbox):
    verified_user(app, browser, outbox)
    b = make_browser()
    sign_in(b, "ayesha@example.com", PW)
    b.api("POST", "/api/estimates", ESTIMATE)
    ali = make_user("ali")
    assert ali.api("GET", "/api/estimates").get_json()["estimates"] == []
    assert len(b.api("GET", "/api/estimates").get_json()["estimates"]) == 1


def test_remember_me_sets_a_lasting_cookie(make_user, make_browser):
    make_user("ali", login=False)
    short = make_browser().post("/login", {"identifier": "ali", "password": "alipass1"})
    long = make_browser().post("/login", {"identifier": "ali", "password": "alipass1", "remember": "1"})
    assert "Expires=" not in short.headers["Set-Cookie"]
    assert "Expires=" in long.headers["Set-Cookie"] and "HttpOnly" in long.headers["Set-Cookie"]


def test_expired_session_is_rejected(make_user):
    ali = make_user("ali")
    with ali.c.session_transaction() as s:
        s["exp"] = 0
    assert ali.get("/").status_code == 302


def test_login_starts_a_fresh_session(make_user, make_browser):
    make_user("ali", login=False)
    b = make_browser()
    with b.c.session_transaction() as s:
        s["planted"] = "x"
    b.post("/login", {"identifier": "ali", "password": "alipass1"})
    with b.c.session_transaction() as s:
        assert "planted" not in s and "csrf" not in s


def test_new_pages_render(browser):
    for url in ("/forgot-password", "/verify-email/resend", "/check-email", "/terms", "/privacy", "/signup"):
        assert browser.get(url).status_code == 200, url
    assert browser.get("/favicon.ico").headers["Location"].endswith("/static/favicon.ico")
    for path in ("favicon.svg", "favicon.ico", "apple-touch-icon.png", "img/logo-mark.svg",
                 "img/logo-mark-inverse.svg"):
        assert browser.get("/static/" + path).status_code == 200, path


def test_email_and_reset_routes_require_csrf(browser):
    for url in ("/forgot-password", "/verify-email/resend", "/reset-password", "/admin/login"):
        assert browser.c.post(url, data={"email": "a@example.com"}).status_code == 400, url


def test_account_listing_still_works_for_superadmin(app, browser, boss, outbox):
    verified_user(app, browser, outbox)
    assert "ayesha" in boss.get("/admin/users").get_data(as_text=True)
    assert boss.get(f"/admin/users/{uid_of(app, 'ayesha')}").status_code == 200
