"""Public signup is immediate; email and OTP delivery belong to password recovery only."""
import re

import pytest

from backend.db import get_db
from backend.services import users

PASSWORD = "Strongsecret123"
SIGNUP = {"username": "freshuser", "email": "fresh@example.com", "password": PASSWORD,
          "confirm": PASSWORD, "terms": "1"}


@pytest.fixture()
def immediate_signup(app):
    app.config["REQUIRE_EMAIL_VERIFICATION"] = False
    return app


def test_default_signup_needs_no_mail_configuration(monkeypatch, tmp_path, database_url, outbox):
    from conftest import Browser

    from backend import create_app

    monkeypatch.delenv("REQUIRE_EMAIL_VERIFICATION", raising=False)
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("SECRET_KEY", "test")
    monkeypatch.setenv("HTTPS", "0")
    app = create_app({"TESTING": True, "DATABASE_URL": database_url, "ALLOW_SIGNUP": True,
                      "SMTP_HOST": "", "MAIL_FROM": ""}, instance_dir=str(tmp_path))
    assert app.config["REQUIRE_EMAIL_VERIFICATION"] is False
    visitor = Browser(app.test_client())
    response = visitor.post("/signup", {**SIGNUP, "role": "superadmin", "is_admin": "1"})
    assert response.status_code == 302 and response.headers["Location"] == "/"
    assert visitor.get("/").status_code == 200
    assert visitor.api("GET", "/api/me").get_json()["role"] == "user"
    assert visitor.get("/admin/users").status_code == 403
    assert outbox == []
    visitor.logout()
    assert visitor.login(SIGNUP["email"], PASSWORD).headers["Location"] == "/"
    assert visitor.get("/").status_code == 200


def test_existing_unconfirmed_account_can_login(immediate_signup, browser, outbox):
    with immediate_signup.app_context():
        uid = users.create_public(SIGNUP["email"], "Existing User", PASSWORD, username="existing")
        assert users.get(uid)["email_verified_at"] is None
    assert browser.login(SIGNUP["email"], PASSWORD).headers["Location"] == "/"
    assert browser.get("/").status_code == 200
    assert outbox == []


@pytest.mark.parametrize("path", ["/check-email", "/verify-email/resend"])
def test_old_confirmation_pages_redirect_without_mail(immediate_signup, browser, outbox, path):
    assert browser.get(path).headers["Location"] == "/login"
    if path.endswith("resend"):
        assert browser.post(path, {"email": SIGNUP["email"]}).headers["Location"] == "/login"
    assert outbox == []


@pytest.mark.parametrize("email", ["fresh@example.com", "FRESH@EXAMPLE.COM", " fresh@example.com "])
def test_one_email_one_account_with_different_username(immediate_signup, browser, make_browser, outbox, email):
    assert browser.post("/signup", SIGNUP).status_code == 302
    response = make_browser().post("/signup", {**SIGNUP, "username": "seconduser", "email": email})
    assert response.status_code == 409 and "email already exists" in response.get_data(as_text=True)
    with immediate_signup.app_context():
        assert users.count() == 1
    assert outbox == []


def test_database_constraint_rejects_duplicate_email(immediate_signup):
    with immediate_signup.app_context():
        users.create_public(SIGNUP["email"], "First", PASSWORD, username="first")
        with pytest.raises(users.EmailTaken):
            users.create_public(" FRESH@EXAMPLE.COM ", "Second", PASSWORD, username="second")
        assert users.count() == 1


def test_email_is_sent_only_when_forgot_password_is_requested(immediate_signup, browser, outbox):
    assert browser.post("/signup", SIGNUP).headers["Location"] == "/"
    assert outbox == []
    browser.logout()
    assert browser.login(SIGNUP["email"], PASSWORD).status_code == 302
    assert outbox == []
    response = browser.post("/forgot-password", {"email": SIGNUP["email"]})
    assert response.headers["Location"] == "/forgot-password/verify"
    assert len(outbox) == 1
    assert re.search(r"code is: [0-9]{6}", outbox[0].get_body(("plain",)).get_content())
    with immediate_signup.app_context():
        assert get_db().execute("SELECT COUNT(*) AS n FROM auth_tokens").fetchone()["n"] == 0
