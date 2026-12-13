"""Offline behavioral coverage; PostgreSQL DDL/concurrency require a local test server."""

from decimal import Decimal
from pathlib import Path

import pytest
from flask import g

from backend.db import get_db
from backend.office.services import find_or_create_customer, post_charge
from backend.office.words import rupees_in_words


@pytest.fixture(autouse=True)
def office_schema(app):
    if not app.config["DATABASE_URL"].startswith("offline://"):
        return
    with app.app_context():
        sql = Path("migrations/005_office_accounts.sql").read_text(encoding="utf-8-sig").split("REVOKE ALL")[0]
        sql = sql.replace("BIGSERIAL PRIMARY KEY", "INTEGER PRIMARY KEY AUTOINCREMENT")
        get_db().raw.executescript(sql)


def create(browser, name="Ahmed Khan", phone="03001234567"):
    response = browser.api("POST", "/api/office/customers/", {"name": name, "phone": phone})
    assert response.status_code == 201, response.json
    return response.json


def entry(browser, customer, amount, kind="charge", **extra):
    return browser.api(
        "POST",
        f"/api/office/customers/{customer['id']}/entries/",
        dict(amount=amount, kind=kind, date="2026-11-05", **extra),
    )


def test_signed_out_and_csrf(browser, make_user):
    for path in [
        "business/",
        "customers/",
        "customers/1/",
        "customers/1/entries/",
        "customers/export.csv",
        "customers/1/statement/",
        "customers/1/statement.csv",
    ]:
        assert browser.get("/api/office/" + path).status_code == 401
    signed_in = make_user("ali")
    assert signed_in.c.post("/api/office/customers/", json={"name": "Test"}).status_code == 400
    assert signed_in.api("POST", "/api/office/customers/", []).status_code == 400


def test_ownership_and_exports(make_user):
    a, b = make_user("ali"), make_user("sara")
    customer = create(a)
    posted = entry(a, customer, "5000.00").json["entry"]
    for suffix in ["", "entries/", "statement/", "statement.csv"]:
        assert b.get(f"/api/office/customers/{customer['id']}/{suffix}").status_code == 404
    assert b.api("PUT", f"/api/office/customers/{customer['id']}/", {"name": "Other"}).status_code == 404
    assert b.api("POST", f"/api/office/customers/{customer['id']}/archive/", {}).status_code == 404
    assert b.api("POST", f"/api/office/entries/{posted['id']}/void/", {"reason": "Wrong owner"}).status_code == 404
    assert b.get("/api/office/customers/").json["count"] == 0
    assert b.get("/api/office/customers/").json["summary"]["to_receive"] == "0.00"
    assert b"Ahmed Khan" not in b.get("/api/office/customers/export.csv").data


def test_decimal_balance_void_advance_and_archive(make_user):
    a = make_user("ali")
    customer = create(a)
    charge = entry(a, customer, "417190.00").json["entry"]
    assert entry(a, customer, "2500.00", method="ignored").status_code == 201
    assert entry(a, customer, "100000.00", "payment", method="JazzCash").status_code == 201
    url = f"/api/office/customers/{customer['id']}/"
    assert a.get(url).json["balance"] == "319690.00"
    assert a.get(url).json["balance_label"] == "Rs 319,690 due"
    assert a.api("POST", f"/api/office/entries/{charge['id']}/void/", {}).status_code == 400
    assert a.api("POST", f"/api/office/entries/{charge['id']}/void/", {"reason": "Correction"}).status_code == 200
    register = a.get(url + "entries/").json["results"]
    assert register[0]["voided"] is True and register[0]["running_balance"] == "0.00"
    assert a.api("DELETE", url).status_code == 409
    assert a.api("POST", url + "archive/", {}).status_code == 200
    assert entry(a, customer, "1.00").status_code == 409
    assert a.get("/api/office/customers/").json["count"] == 0
    assert a.get("/api/office/customers/?archived=1").json["count"] == 1
    advance = create(a, "Advance customer")
    assert entry(a, advance, "5000.00", "payment").json["customer"]["balance_label"] == "Rs 5,000 advance"


def test_duplicate_normalization_and_fill(make_user, app):
    a = make_user("ali")
    customer = create(a, "Ahmed   Khan", "")
    duplicate = a.api("POST", "/api/office/customers/", {"name": " ahmed KHAN ", "phone": "0300"})
    assert duplicate.status_code == 409 and duplicate.json["existing_id"] == customer["id"]
    with app.test_request_context():
        from backend.services import users

        g.user = users.get_by_login("ali")
        found, created = find_or_create_customer(g.user["id"], "Ahmed Khan", "0300", "35202-1234567-1")
        assert not created and found["phone"] == "0300" and found["cnic"] == "35202-1234567-1"


def test_posting_idempotent_and_repost_after_void(make_user, app):
    a = make_user("ali")
    customer = create(a)
    with app.test_request_context():
        from backend.services import users

        g.user = users.get_by_login("ali")
        kwargs = dict(amount=Decimal("12.50"), date="2026-11-05", source_type="invoice", source_id="42", user=g.user)
        first, created = post_charge(g.user["id"], customer, **kwargs)
        second, created_again = post_charge(g.user["id"], customer, **kwargs)
        assert created and not created_again and first["id"] == second["id"]
    assert a.api("POST", f"/api/office/entries/{first['id']}/void/", {"reason": "Reissue"}).status_code == 200
    with app.test_request_context():
        g.user = users.get_by_login("ali")
        third, created = post_charge(g.user["id"], customer, **kwargs)
        assert created and third["id"] != first["id"]


@pytest.mark.parametrize("value", ["0", "-1", "NaN", "Infinity", "1.001", "1000000000000"])
def test_invalid_money(make_user, value):
    a = make_user("ali")
    response = entry(a, create(a), value)
    assert response.status_code == 400 and "amount" in response.json["fields"]


def test_csv_injection_business_and_statement(make_user):
    a, b = make_user("ali"), make_user("sara")
    customer = create(a, '=HYPERLINK("bad")')
    entry(a, customer, "12.50", description="@formula", ref="=ref")
    csv = a.get("/api/office/customers/export.csv").data
    assert csv.startswith(b"\xef\xbb\xbf") and b"'=HYPERLINK" in csv
    statement = a.get(f"/api/office/customers/{customer['id']}/statement.csv").data
    assert b"'@formula" in statement and b"'=ref" in statement
    assert a.api("PUT", "/api/office/business/", {"name": "Ali office", "address": "Lahore"}).status_code == 200
    assert b.get("/api/office/business/").json["name"] == "Bellagio Consultants"
    statement = a.get(f"/api/office/customers/{customer['id']}/statement/").json
    assert statement["customer"]["balance_in_words"] == "Thirteen"
    assert statement["entries"][0]["date"] == "2026-11-05"


@pytest.mark.parametrize(
    "value,expected",
    [
        (0, "Zero"),
        (4500, "Four Thousand Five Hundred"),
        (100000, "One Lakh"),
        (412690, "Four Lakh Twelve Thousand Six Hundred Ninety"),
        (10000000, "One Crore"),
        (123456789, "Twelve Crore Thirty Four Lakh Fifty Six Thousand Seven Hundred Eighty Nine"),
    ],
)
def test_words(value, expected):
    assert rupees_in_words(Decimal(value)) == expected


def test_next_proxy_paths_do_not_redirect(make_user):
    browser = make_user("proxy_user")
    result = browser.api("POST", "/api/office/customers", {"name": "No slash customer"})
    assert result.status_code == 201 and "Location" not in result.headers
    assert browser.get("/api/office/customers").status_code == 200


def test_postgres_concurrent_posting(app, database_url, make_user):
    if database_url.startswith("offline://"):
        pytest.skip("Concurrency requires isolated local PostgreSQL")
    from concurrent.futures import ThreadPoolExecutor

    from backend.services import users

    browser = make_user("race_user")
    customer = create(browser)
    with app.app_context():
        user = dict(users.get_by_login("race_user"))

    def post():
        with app.test_request_context():
            g.user = user
            return post_charge(
                user["id"],
                customer,
                amount=Decimal("19.99"),
                date="2026-11-05",
                source_type="invoice",
                source_id="race",
                user=user,
            )

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: post(), range(2)))
    assert len({row["id"] for row, created in results}) == 1
    assert sorted(created for row, created in results) == [False, True]


def test_postgres_private_table_privileges(app, database_url):
    if database_url.startswith("offline://"):
        pytest.skip("Privileges require isolated local PostgreSQL")
    with app.app_context():
        db = get_db()
        for table in ("office_business", "office_customers", "office_entries"):
            # grantee 0 is PUBLIC; defaults must not accidentally expose application tables.
            assert not db.execute(
                "SELECT EXISTS(SELECT 1 FROM pg_class c, LATERAL "
                "aclexplode(COALESCE(c.relacl,acldefault('r',c.relowner))) a "
                "WHERE c.oid=%s::regclass AND a.grantee=0) AS exposed",
                (table,),
            ).fetchone()["exposed"]
            for role in ("anon", "authenticated"):
                if db.execute("SELECT 1 FROM pg_roles WHERE rolname=%s", (role,)).fetchone():
                    assert not db.execute(
                        "SELECT has_table_privilege(%s,%s,%s) AS exposed", (role, table, "SELECT")
                    ).fetchone()["exposed"]
