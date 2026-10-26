"""Authentication database failures stay actionable in logs without leaking secrets."""
import logging

import psycopg
import pytest

from backend.db import DatabaseUnavailable


@pytest.mark.parametrize("exception,state", [
    (psycopg.errors.UndefinedColumn, "42703"),
    (psycopg.errors.UndefinedTable, "42P01"),
])
def test_login_schema_failure_reports_setup_and_safe_stack(browser, monkeypatch, caplog, exception, state):
    def fail(_email):
        raise exception("postgresql://user:private-password@host/db token=private-otp")
    monkeypatch.setattr("backend.services.users.get_by_email", fail)
    with caplog.at_level(logging.ERROR):
        response = browser.post("/login?next=/", {"identifier": "test@example.com", "password": "test-only"})
    body = response.get_data(as_text=True)
    assert response.status_code == 503 and "Database setup required" in body
    assert "database schema needs an update" in body
    assert state in caplog.text and exception.__name__ in caplog.text
    assert "_check_credentials" in caplog.text and "get_by_login" in caplog.text
    for secret in ("private-password", "private-otp", "postgresql://"):
        assert secret not in body and secret not in caplog.text
    assert state not in body and "Traceback" not in body


def test_connection_failure_logs_underlying_type_without_credentials(browser, monkeypatch, caplog):
    def fail(_email):
        try:
            raise psycopg.OperationalError("postgresql://user:private-password@host/db")
        except psycopg.Error:
            raise DatabaseUnavailable("safe connection failure") from None
    monkeypatch.setattr("backend.services.users.get_by_email", fail)
    with caplog.at_level(logging.ERROR):
        response = browser.post("/login", {"identifier": "test@example.com", "password": "test-only"})
    assert response.status_code == 503 and "Database unavailable" in response.get_data(as_text=True)
    assert "OperationalError" in caplog.text
    assert "private-password" not in caplog.text


def test_permission_failure_is_not_misreported_as_missing_migration(browser, monkeypatch, caplog):
    def fail(_email):
        raise psycopg.errors.InsufficientPrivilege("private details")
    monkeypatch.setattr("backend.services.users.get_by_email", fail)
    with caplog.at_level(logging.ERROR):
        response = browser.post("/login", {"identifier": "test@example.com", "password": "test-only"})
    assert response.status_code == 503
    assert "42501" in caplog.text and "InsufficientPrivilege" in caplog.text
    assert "Database setup required" not in response.get_data(as_text=True)
    assert "private details" not in caplog.text


def test_api_schema_failure_returns_safe_json(app, monkeypatch, caplog):
    def fail():
        raise psycopg.errors.UndefinedTable("relation rate_events missing; private details")
    monkeypatch.setattr("backend.db.get_db", fail)
    with caplog.at_level(logging.ERROR):
        response = app.test_client().get("/api/health")
    assert response.status_code == 503
    assert response.get_json() == {"error": "The database schema needs an update. Contact the administrator."}
    assert "42P01" in caplog.text and "private details" not in caplog.text
