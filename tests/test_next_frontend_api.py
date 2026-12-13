import pytest
from conftest import ESTIMATE


@pytest.mark.parametrize(("role", "portal"), [("user", "/api/login"), ("admin", "/api/admin/login")])
def test_next_login_and_csrf_session(make_user, make_browser, role, portal):
    make_user("tariq", role=role, login=False)
    browser = make_browser()
    credentials = {"identifier": "tariq", "password": "tariqpass1"}
    assert browser.c.post(portal, data=credentials).status_code == 400

    sign_in = browser.get(portal + "?next=/estimates")
    csrf = sign_in.get_json()["csrf"]
    assert sign_in.headers["Cache-Control"] == "no-store"
    failed = browser.c.post(portal, data=dict(credentials, csrf=csrf, password="bad"))
    assert failed.status_code == 401 and failed.get_json()["messages"]

    response = browser.c.post(portal + "?next=/estimates", data=dict(credentials, csrf=csrf))
    assert response.get_json() == {"destination": "/estimates"}
    session = browser.get("/api/session").get_json()
    assert session["user"]["role"] == role and session["csrf"] != csrf
    saved = browser.c.post("/api/estimates", headers={"X-CSRF-Token": session["csrf"]}, json=ESTIMATE)
    assert saved.status_code == 201


def test_next_estimate_preload_is_owned(make_user, make_browser):
    owner = make_user("ali")
    other = make_user("sara")
    saved = owner.api("POST", "/api/estimates", ESTIMATE).get_json()["estimate"]
    url = f"/api/estimates/{saved['id']}"
    assert owner.get(url).get_json()["estimate"] == saved
    assert other.get(url).status_code == 404
    assert make_browser().get(url).status_code == 401


def test_next_password_change_keeps_only_the_current_session(make_user, make_browser):
    current = make_user("ali")
    other = make_browser()
    assert other.login("ali", "alipass1").status_code == 302

    csrf = current.get("/api/session").get_json()["csrf"]
    data = {"current": "alipass1", "password": "Newsecret123", "confirm": "Newsecret123"}
    assert current.c.post("/api/account/password", data=data).status_code == 400
    result = current.c.post("/api/account/password", data=dict(data, csrf=csrf))
    assert result.status_code == 200
    assert current.get("/api/session").status_code == 200
    assert other.get("/api/session").status_code == 401


def test_edit_estimate_updates_original_and_requires_owner_and_csrf(make_user):
    owner = make_user("ali")
    other = make_user("sara", role="admin")
    saved = owner.api("POST", "/api/estimates", ESTIMATE).get_json()["estimate"]
    url = f"/api/estimates/{saved['id']}"
    changes = dict(ESTIMATE, title="Updated estimate", total=456,
                   inputs=dict(ESTIMATE["inputs"], cc="1800"),
                   lines=[{"label": "Registration", "amount": 456}])

    assert owner.c.put(url, json=changes).status_code == 400
    assert other.api("PUT", url, changes).status_code == 404
    assert owner.api("PUT", url, dict(changes, lines=[])).status_code == 400
    assert owner.get(url).get_json()["estimate"] == saved

    result = owner.api("PUT", url, changes)
    assert result.status_code == 200
    updated = result.get_json()["estimate"]
    assert updated["id"] == saved["id"]
    assert updated["created_at"] == saved["created_at"]
    assert updated["title"] == changes["title"]
    assert updated["inputs"]["cc"] == "1800"
    assert updated["lines"] == changes["lines"]
    assert updated["total"] == changes["total"]
    assert owner.get("/api/estimates").get_json()["estimates"] == [updated]
    assert b"Save changes" in owner.get(f"/?estimate={saved['id']}&edit=1").data
