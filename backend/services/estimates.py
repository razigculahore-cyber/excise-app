"""Estimates a user has saved. Every query is scoped to the owner's user id."""
import json
import math

from flask import current_app

from ..db import get_db, json_value

INPUT_KEYS = ("txn", "vehicle", "motorCycleSub", "commercialSub", "cc", "kw", "ladenWeight",
              "invoiceValue", "advanceTax", "taxStatus", "owner", "cvt", "hpa", "invoiceDate", "regDate")
MAX_LINES = 40


class InvalidEstimate(ValueError):
    pass


class TooManyEstimates(Exception):
    pass


def clean(payload) -> dict:
    """Validate an estimate sent by the browser and keep only the fields we store."""
    if not isinstance(payload, dict):
        raise InvalidEstimate("Expected a JSON object.")

    title = str(payload.get("title") or "").strip()[:120]
    summary = str(payload.get("summary") or "").strip()[:200]
    if not title:
        title = summary or "Untitled estimate"

    total = payload.get("total")
    if isinstance(total, bool) or not isinstance(total, (int, float)) or not math.isfinite(total):
        raise InvalidEstimate("Total must be a number.")

    raw_inputs = payload.get("inputs")
    if not isinstance(raw_inputs, dict):
        raise InvalidEstimate("Inputs are missing.")
    inputs = {k: str(raw_inputs.get(k, ""))[:40] for k in INPUT_KEYS}

    raw_lines = payload.get("lines")
    if not isinstance(raw_lines, list) or not raw_lines or len(raw_lines) > MAX_LINES:
        raise InvalidEstimate("Breakdown lines are missing.")
    lines = []
    for line in raw_lines:
        if not isinstance(line, dict):
            raise InvalidEstimate("Each breakdown line must be an object.")
        amount = line.get("amount")
        if isinstance(amount, bool) or not isinstance(amount, (int, float)) or not math.isfinite(amount):
            raise InvalidEstimate("Each breakdown amount must be a number.")
        lines.append({"label": str(line.get("label") or "")[:80], "amount": amount})

    return {"title": title, "summary": summary, "total": float(total), "inputs": inputs, "lines": lines}


def _row_to_dict(row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "summary": row["summary"],
        "total": float(row["total"]),
        "inputs": json.loads(row["inputs"]) if isinstance(row["inputs"], str) else row["inputs"],
        "lines": json.loads(row["lines"]) if isinstance(row["lines"], str) else row["lines"],
        "created_at": row["created_at"],
    }


def count_for(user_id: int) -> int:
    return get_db().execute(
        "SELECT COUNT(*) AS n FROM estimates WHERE user_id = %s", (user_id,)).fetchone()["n"]


def list_for(user_id: int, limit: int | None = None) -> list[dict]:
    sql = "SELECT * FROM estimates WHERE user_id = %s ORDER BY id DESC"
    params: tuple = (user_id,)
    if limit:
        sql += " LIMIT %s"
        params += (limit,)
    return [_row_to_dict(r) for r in get_db().execute(sql, params).fetchall()]


def get_for(user_id: int, estimate_id: int) -> dict | None:
    row = get_db().execute(
        "SELECT * FROM estimates WHERE id = %s AND user_id = %s", (estimate_id, user_id)).fetchone()
    return _row_to_dict(row) if row else None


def create(user_id: int, data: dict) -> int:
    db = get_db()
    with db.transaction():
        if getattr(db, "postgres", False):
            db.execute("SELECT id FROM users WHERE id = %s FOR UPDATE", (user_id,))
        if count_for(user_id) >= current_app.config["MAX_SAVED_ESTIMATES"]:
            raise TooManyEstimates()
        row = db.execute(
            "INSERT INTO estimates (user_id, title, summary, total, inputs, lines)"
            " VALUES (%s, %s, %s, %s, %s, %s) RETURNING id",
            (user_id, data["title"], data["summary"], data["total"],
             json_value(db, data["inputs"]), json_value(db, data["lines"]))).fetchone()
    return row["id"]


def update_for(user_id: int, estimate_id: int, data: dict) -> dict | None:
    db = get_db()
    row = db.execute(
        "UPDATE estimates SET title = %s, summary = %s, total = %s, inputs = %s, lines = %s"
        " WHERE id = %s AND user_id = %s RETURNING *",
        (data["title"], data["summary"], data["total"], json_value(db, data["inputs"]),
         json_value(db, data["lines"]), estimate_id, user_id),
    ).fetchone()
    return _row_to_dict(row) if row else None


def delete_for(user_id: int, estimate_id: int) -> bool:
    cur = get_db().execute("DELETE FROM estimates WHERE id = %s AND user_id = %s", (estimate_id, user_id))
    return cur.rowcount > 0


# ------------------------------------------------------------------ Admins (read-only, all users)

def _with_owner(row) -> dict:
    d = _row_to_dict(row)
    d.update(user_id=row["user_id"], owner=row["owner"], owner_name=row["owner_name"])
    return d


def list_all(user_id: int | None = None, limit: int = 500) -> list[dict]:
    """Everyone's estimates, newest first, optionally for one user. Only for admin pages."""
    sql = ("SELECT e.*, u.username AS owner, u.full_name AS owner_name"
           " FROM estimates e JOIN users u ON u.id = e.user_id")
    params: tuple = ()
    if user_id is not None:
        sql += " WHERE e.user_id = %s"
        params = (user_id,)
    sql += " ORDER BY e.id DESC LIMIT %s"
    return [_with_owner(r) for r in get_db().execute(sql, params + (limit,)).fetchall()]


def get_any(estimate_id: int) -> dict | None:
    """One estimate of any user, with its owner. Only for admin pages."""
    row = get_db().execute(
        "SELECT e.*, u.username AS owner, u.full_name AS owner_name"
        " FROM estimates e JOIN users u ON u.id = e.user_id WHERE e.id = %s", (estimate_id,)).fetchone()
    return _with_owner(row) if row else None


def total_count() -> int:
    return get_db().execute("SELECT COUNT(*) AS n FROM estimates").fetchone()["n"]
