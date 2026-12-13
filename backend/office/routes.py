"""Authenticated office JSON API, using existing session and CSRF protections."""

import csv
import io
import re
from datetime import date, datetime
from decimal import Decimal

from flask import Blueprint, Response, g, jsonify, request

from ..security import api_login_required
from . import services as s

bp = Blueprint("office", __name__, url_prefix="/api/office")


def plain(value):
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return s.money(value)
    if isinstance(value, dict):
        return {k: plain(v) for k, v in value.items()}
    if isinstance(value, list):
        return [plain(v) for v in value]
    return value


def response(value, status=200):
    return jsonify(plain(value)), status


@bp.errorhandler(s.Problem)
def problem(error):
    return jsonify(error.payload), error.status


def body():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        raise s.Problem("Expected a JSON object.")
    return payload


def paginate(rows):
    try:
        page = max(1, int(request.args.get("page", 1)))
        size = min(100, max(1, int(request.args.get("page_size", 25))))
    except ValueError:
        raise s.Problem("Page and page size must be numbers.") from None
    return dict(results=rows[(page - 1) * size : page * size], count=len(rows))


@bp.route("/business/", methods=["GET", "PUT"], strict_slashes=False)
@api_login_required
def business():
    return response(s.business(g.user["id"], body() if request.method == "PUT" else None))


@bp.route("/customers/", methods=["GET", "POST"], strict_slashes=False)
@api_login_required
def customers():
    owner = g.user["id"]
    if request.method == "POST":
        row = s.save_customer(owner, body())
        return response(s.account(owner, row["id"]), 201)
    rows = s.customers(owner)
    active = [r for r in rows if r["is_active"]]
    summary = dict(
        customers=len(active),
        to_receive=s.money(sum(max(Decimal(r["balance"]), 0) for r in active)),
        advances_held=s.money(sum(max(-Decimal(r["balance"]), 0) for r in active)),
    )
    if request.args.get("archived") != "1":
        rows = active
    query = request.args.get("q", "").strip().casefold()
    if query:
        digits = re.sub(r"\D", "", query)
        rows = [
            r
            for r in rows
            if query in r["name"].casefold()
            or (len(digits) >= 3 and any(digits in re.sub(r"\D", "", r[k]) for k in ("phone", "cnic")))
        ]
    return response(dict(**paginate(rows), summary=summary))


@bp.route("/customers/<int:customer_id>/", methods=["GET", "PUT", "DELETE"], strict_slashes=False)
@api_login_required
def customer(customer_id):
    owner = g.user["id"]
    if request.method == "DELETE":
        s.remove_customer(owner, customer_id)
        return "", 204
    if request.method == "PUT":
        s.save_customer(owner, body(), customer_id)
    return response(s.account(owner, customer_id))


@bp.post("/customers/<int:customer_id>/archive/", strict_slashes=False)
@api_login_required
def archive(customer_id):
    s.remove_customer(g.user["id"], customer_id, archive=True)
    return response(s.account(g.user["id"], customer_id))


@bp.route("/customers/<int:customer_id>/entries/", methods=["GET", "POST"], strict_slashes=False)
@api_login_required
def entries(customer_id):
    owner = g.user["id"]
    if request.method == "POST":
        row, _created = s.post_entry(owner, customer_id, body())
        return response(dict(entry=row, customer=s.account(owner, customer_id)), 201)
    return response(paginate(s.entries(owner, customer_id)))


@bp.post("/entries/<int:entry_id>/void/", strict_slashes=False)
@api_login_required
def void(entry_id):
    customer_id = s.void_entry(g.user["id"], entry_id, body().get("reason", ""))
    return response(s.account(g.user["id"], customer_id))


@bp.get("/customers/<int:customer_id>/statement/", strict_slashes=False)
@api_login_required
def statement(customer_id):
    owner = g.user["id"]
    return response(
        dict(
            customer=s.account(owner, customer_id),
            entries=s.entries(owner, customer_id),
            business=s.business(owner),
            statement_date=s.today(),
        )
    )


def csv_response(name, headings, rows):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headings)
    for row in rows:
        safe = []
        for value in row:
            value = str(value if value is not None else "")
            if value.lstrip().startswith(("=", "+", "-", "@", "\t", "\r")):
                value = "'" + value
            safe.append(value)
        writer.writerow(safe)
    return Response(
        "\ufeff" + output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


@bp.get("/customers/export.csv", strict_slashes=False)
@api_login_required
def export():
    rows = s.customers(g.user["id"])
    if request.args.get("archived") != "1":
        rows = [r for r in rows if r["is_active"]]
    return csv_response(
        "customer-balances.csv",
        ["Account no.", "Customer", "Phone", "CNIC", "Total charged", "Total received", "Balance due", "Last entry"],
        (
            [r[k] for k in ("account_no", "name", "phone", "cnic", "charged", "received", "balance", "last_entry_date")]
            for r in rows
        ),
    )


@bp.get("/customers/<int:customer_id>/statement.csv", strict_slashes=False)
@api_login_required
def statement_csv(customer_id):
    owner = g.user["id"]
    customer = s.account(owner, customer_id)
    rows = s.entries(owner, customer_id)
    return csv_response(
        customer["account_no"] + "-statement.csv",
        ["Date", "Particulars", "Reference", "Paid by", "Charged", "Received", "Balance"],
        (
            [
                r["date"],
                r["description"],
                r["ref"],
                r["method"],
                r["amount"] if r["kind"] == "charge" else "",
                r["amount"] if r["kind"] == "payment" else "",
                r["running_balance"],
            ]
            for r in rows
            if not r["voided"]
        ),
    )
