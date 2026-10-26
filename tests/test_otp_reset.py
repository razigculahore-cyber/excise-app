"""Module 1 regression tests: mocked SMTP, isolated databases, explicit login portals."""
import re

import pytest

from backend.db import get_db
from backend.services import mail, tokens, users

EMAIL = "resetter@example.com"
OLD_PASSWORD = "Originalsecret123"
NEW_PASSWORD = "Replacement456"


@pytest.fixture()
def email_user(app):
    with app.app_context():
        uid = users.create_public(EMAIL, "Reset User", OLD_PASSWORD, username="resetter")
        users.mark_email_verified(uid)
        return uid


def emailed_code(outbox):
    match = re.search(r"code is: ([0-9]{6})", outbox[-1].get_body(("plain",)).get_content())
    assert match is not None, "Expected a six-digit code in the mocked email"
    return match[1]


def request_code(browser, outbox):
    response = browser.post("/forgot-password", {"email": EMAIL})
    assert response.status_code == 302
    assert response.headers["Location"] == "/forgot-password/verify"
    return emailed_code(outbox)


def verify_code(browser, code):
    return browser.post("/forgot-password/verify", {"code": code})


def reset(browser, password=NEW_PASSWORD, confirm=NEW_PASSWORD):
    return browser.post("/reset-password", {"password": password, "confirm": confirm})


def clear_cooldown(app):
    with app.app_context():
        get_db().execute("DELETE FROM rate_events WHERE kind = %s", ("otp:cooldown",))


def test_otp_end_to_end_revokes_sessions_and_legacy_links(app, email_user, browser, make_browser, outbox):
    phone = make_browser()
    assert phone.login(EMAIL, OLD_PASSWORD).status_code == 302
    with app.app_context():
        legacy = tokens.issue(email_user, tokens.RESET_PASSWORD, 1800)
    code = request_code(browser, outbox)
    assert verify_code(browser, code).headers["Location"] == "/reset-password"
    assert browser.get("/reset-password").status_code == 200
    assert phone.get("/").status_code == 200  # Verification itself never changes the password.
    assert reset(browser).headers["Location"] == "/login"
    assert phone.get("/").status_code == 302
    assert make_browser().login(EMAIL, OLD_PASSWORD).status_code == 401
    assert make_browser().login("resetter", NEW_PASSWORD).status_code == 302
    with app.app_context():
        assert tokens.peek(legacy, tokens.RESET_PASSWORD) is None
        assert get_db().execute("SELECT COUNT(*) AS n FROM auth_tokens WHERE used_at IS NULL").fetchone()["n"] == 0
        count = get_db().execute("SELECT COUNT(*) AS n FROM password_reset_challenges WHERE used_at IS NULL").fetchone()
        assert count["n"] == 0


def test_unknown_email_matches_known_response_without_sending(app, email_user, browser, make_browser, outbox):
    known = browser.post("/forgot-password", {"email": EMAIL}, follow_redirects=True)
    unknown = make_browser().post("/forgot-password", {"email": "unknown@example.com"}, follow_redirects=True)
    assert known.status_code == unknown.status_code == 200
    for response in (known, unknown):
        assert "If an eligible account matches" in response.get_data(as_text=True)
    assert len(outbox) == 1


def test_no_plaintext_code_in_database_cookie_or_response(app, email_user, browser, outbox, caplog):
    code = request_code(browser, outbox)
    with app.app_context():
        row = get_db().execute("SELECT * FROM password_reset_challenges").fetchone()
        assert len(row["otp_hash"]) == 64 and row["otp_hash"] != code
        assert row["expires_at"] - row["created_at"] == 300
    with browser.c.session_transaction() as state:
        assert code not in state.values()
        assert not any("code" in key or "otp_hash" in key for key in state)
    assert code not in browser.get("/forgot-password/verify").get_data(as_text=True)
    assert code not in caplog.text


def test_otp_wrong_attempts_are_bounded_even_for_correct_code(app, email_user, browser, outbox):
    code = request_code(browser, outbox)
    wrong = f"{(int(code) + 1) % 1_000_000:06d}"
    for _ in range(5):
        assert verify_code(browser, wrong).status_code == 400
    assert verify_code(browser, code).status_code == 400
    with app.app_context():
        assert get_db().execute("SELECT attempts FROM password_reset_challenges").fetchone()["attempts"] == 5


@pytest.mark.parametrize("value", ["12345", "1234567", "abcdef", "１２３４５６", ""])
def test_malformed_otp_rejected(email_user, browser, outbox, value):
    request_code(browser, outbox)
    assert verify_code(browser, value).status_code == 400


def test_expired_code_rejected(app, email_user, browser, outbox):
    code = request_code(browser, outbox)
    with app.app_context():
        get_db().execute("UPDATE password_reset_challenges SET expires_at = 0")
    assert verify_code(browser, code).status_code == 400


def test_otp_and_reset_authorization_cannot_be_replayed(app, email_user, browser, make_browser, outbox):
    code = request_code(browser, outbox)
    with browser.c.session_transaction() as state:
        handle = state["reset_challenge"]
    assert verify_code(browser, code).status_code == 302
    with browser.c.session_transaction() as state:
        grant = state["reset_token"]
    other = make_browser()
    with other.c.session_transaction() as state:
        state["reset_challenge"] = handle
    assert verify_code(other, code).status_code == 400
    assert reset(browser).status_code == 302
    with other.c.session_transaction() as state:
        state["reset_token"] = grant
    assert reset(other).status_code == 400


def test_otp_is_bound_to_requesting_browser(email_user, browser, make_browser, outbox):
    code = request_code(browser, outbox)
    assert verify_code(make_browser(), code).headers["Location"] == "/forgot-password"


def test_resend_cooldown_and_replacement(app, email_user, browser, outbox):
    first = request_code(browser, outbox)
    assert browser.post("/forgot-password/resend").status_code == 429
    assert len(outbox) == 1
    clear_cooldown(app)
    assert browser.post("/forgot-password/resend").status_code == 302
    second = emailed_code(outbox)
    # Inspect the old handle directly, so even the rare identical random code cannot mask replay.
    with app.app_context():
        rows = get_db().execute("SELECT used_at FROM password_reset_challenges ORDER BY created_at").fetchall()
        assert rows[0]["used_at"] is not None
    assert len(first) == 6
    assert verify_code(browser, second).status_code == 302


def test_request_limit_and_verification_ip_limit(app, email_user, browser, outbox):
    app.config["EMAIL_LIMIT_PER_ADDRESS"] = (1, 3600)
    code = request_code(browser, outbox)
    clear_cooldown(app)
    assert browser.post("/forgot-password/resend").status_code == 429
    app.config["OTP_VERIFY_LIMIT_PER_IP"] = (1, 300)
    assert verify_code(browser, "bad").status_code == 400
    assert verify_code(browser, code).status_code == 429


def test_no_reset_without_verification(browser):
    assert reset(browser).status_code == 400


def test_password_validation_and_grant_expiration(app, email_user, browser, outbox):
    assert verify_code(browser, request_code(browser, outbox)).status_code == 302
    assert reset(browser, confirm="Different456").status_code == 400
    assert reset(browser, password="weak", confirm="weak").status_code == 400
    with app.app_context():
        get_db().execute("UPDATE auth_tokens SET expires_at = 0 WHERE purpose = %s", (tokens.RESET_PASSWORD,))
    assert reset(browser).status_code == 400


def test_reset_is_atomic_on_failure(app, email_user, browser, outbox, monkeypatch):
    assert verify_code(browser, request_code(browser, outbox)).status_code == 302
    with browser.c.session_transaction() as state:
        grant = state["reset_token"]
    def fail(_uid):
        raise RuntimeError("simulated failure")
    with monkeypatch.context() as patch:
        patch.setattr(users, "mark_email_verified", fail)
        with pytest.raises(RuntimeError, match="simulated failure"):
            reset(browser)
    with app.app_context():
        assert users.verify(users.get(email_user), OLD_PASSWORD)
        assert users.get(email_user)["session_version"] == 1
        assert tokens.peek(grant, tokens.RESET_PASSWORD) == email_user
    assert reset(browser).status_code == 302


def test_any_password_change_revokes_pending_otp_and_link(app, email_user, browser, outbox):
    code = request_code(browser, outbox)
    with app.app_context():
        token = tokens.issue(email_user, tokens.RESET_PASSWORD, 1800)
        users.set_password(email_user, NEW_PASSWORD)
        assert tokens.peek(token, tokens.RESET_PASSWORD) is None
    assert verify_code(browser, code).status_code == 400


@pytest.mark.parametrize("role", ["admin", "superadmin"])
def test_privileged_accounts_cannot_use_user_login(role, make_user, make_browser):
    make_user("privileged", role=role, password=OLD_PASSWORD, login=False)
    visitor = make_browser()
    assert visitor.post("/login", {"identifier": "privileged", "password": OLD_PASSWORD}).status_code == 401
    assert visitor.api("GET", "/api/me").status_code == 401
    response = visitor.post("/admin/login", {"identifier": "privileged", "password": OLD_PASSWORD})
    assert response.headers["Location"] == "/admin/users"


def test_authenticated_portal_switch_requires_explicit_logout(make_user):
    user = make_user("ali")
    page = user.get("/admin/login").get_data(as_text=True)
    assert "Sign out and continue" in page and 'name="password"' not in page
    assert user.api("GET", "/api/me").get_json()["role"] == "user"
    assert user.post("/logout?portal=admin").headers["Location"] == "/admin/login"
    assert 'name="password"' in user.get("/admin/login").get_data(as_text=True)
    admin = make_user("adam", role="admin")
    assert "Sign out and continue" in admin.get("/login").get_data(as_text=True)


def test_distributed_login_and_password_spray_limits(app, make_user, make_browser):
    make_user("ali", login=False)
    app.config["LOGIN_LIMIT_PER_ACCOUNT"] = (1, 900)
    visitor = make_browser()
    assert visitor.post("/login", {"identifier": "ali", "password": "wrong"}).status_code == 401
    assert visitor.post("/login", {"identifier": "ali", "password": "alipass1"},
                        environ_overrides={"REMOTE_ADDR": "192.0.2.2"}).status_code == 429
    app.config["LOGIN_LIMIT_PER_IP"] = (1, 900)
    assert visitor.post("/login", {"identifier": "another", "password": "wrong"}).status_code == 429


@pytest.mark.parametrize("url", [
    "/forgot-password", "/forgot-password/verify", "/forgot-password/resend", "/reset-password",
])
def test_reset_post_routes_require_csrf(browser, url):
    assert browser.c.post(url).status_code == 400


def test_failed_delivery_keeps_unknown_and_known_responses_generic(email_user, browser, make_browser, monkeypatch):
    def fail(*_args, **_kwargs):
        raise mail.MailFailed()
    monkeypatch.setattr(mail, "send_template", fail)
    known = browser.post("/forgot-password", {"email": EMAIL})
    unknown = make_browser().post("/forgot-password", {"email": "missing@example.com"})
    assert known.status_code == unknown.status_code == 302
    assert known.headers["Location"] == unknown.headers["Location"]


def test_unknown_or_disabled_or_superadmin_never_receives_otp(app, browser, make_browser, boss, email_user, outbox):
    with app.app_context():
        users.set_active(email_user, False)
        get_db().execute("UPDATE users SET email = %s WHERE username = %s", ("boss@example.com", "boss"))
    for address in (EMAIL, "boss@example.com", "unknown@example.com"):
        assert make_browser().post("/forgot-password", {"email": address}).status_code == 302
    assert outbox == []


def test_otp_grant_has_five_minute_expiry(app, email_user, browser, outbox):
    assert verify_code(browser, request_code(browser, outbox)).status_code == 302
    with app.app_context():
        row = get_db().execute("SELECT * FROM auth_tokens WHERE purpose = %s", (tokens.RESET_PASSWORD,)).fetchone()
        assert row["expires_at"] - row["created_at"] == 300


def test_username_registration_and_both_identifiers(app, browser, outbox):
    payload = {"username": "new-user", "email": "new@example.com", "password": OLD_PASSWORD,
               "confirm": OLD_PASSWORD, "terms": "1", "role": "superadmin"}
    assert browser.post("/signup", payload).status_code == 302
    from conftest import link_in
    assert browser.get(link_in(outbox[0], "/verify-email/")).headers["Location"] == "/login"
    assert browser.login("new-user", OLD_PASSWORD).headers["Location"] == "/"
    assert browser.api("GET", "/api/me").get_json()["role"] == "user"
    browser.logout()
    assert browser.login("new@example.com", OLD_PASSWORD).status_code == 302


@pytest.mark.parametrize("username", ["", "with spaces", "x" * 41, "name@example.com", "<script>"])
def test_registration_rejects_invalid_username(browser, username):
    response = browser.post("/signup", {"username": username, "email": EMAIL,
                            "password": OLD_PASSWORD, "confirm": OLD_PASSWORD, "terms": "1"})
    assert response.status_code == 400


def test_duplicate_email_and_username_independently(browser, make_browser, outbox):
    data = {"username": "original", "email": EMAIL, "password": OLD_PASSWORD,
            "confirm": OLD_PASSWORD, "terms": "1"}
    assert browser.post("/signup", data).status_code == 302
    assert make_browser().post("/signup", {**data, "username": "another"}).status_code == 409
    assert make_browser().post("/signup", {**data, "email": "another@example.com"}).status_code == 409
    assert len(outbox) == 1


def test_signup_cannot_shadow_legacy_email_username(app, make_user, browser):
    make_user(EMAIL, login=False)
    response = browser.post("/signup", {"username": "new-identity", "email": EMAIL,
                            "password": OLD_PASSWORD, "confirm": OLD_PASSWORD, "terms": "1"})
    assert response.status_code == 409
    with app.app_context():
        assert users.get_by_email(EMAIL) is None


def test_production_rejects_insecure_cookie_configuration(monkeypatch, tmp_path):
    from backend.config import build_config
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", "k" * 48)
    monkeypatch.setenv("HTTPS", "0")
    with pytest.raises(RuntimeError, match="HTTPS"):
        build_config(str(tmp_path))


@pytest.mark.parametrize("origin", ["http://example.com", "https://example.com/path", "javascript:example"])
def test_production_mail_requires_https_origin(app, origin):
    app.config.update(APP_ENV="production", PUBLIC_BASE_URL=origin)
    with app.app_context():
        assert mail.problem() is not None


def test_non_ascii_csrf_is_rejected_without_server_error(browser):
    assert browser.c.post("/login", data={"csrf": "é"}).status_code == 400
