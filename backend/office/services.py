"""Customer/ledger business rules. All reads and writes are explicitly owner scoped."""

import re
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from zoneinfo import ZoneInfo

from flask import g

from ..db import get_db, insert_id
from ..services import audit
from .words import rupees_in_words

METHODS = ("Cash", "Bank transfer", "JazzCash", "Easypaisa", "Cheque", "Other")
ZERO = Decimal("0.00")


class Problem(ValueError):
    def __init__(self, message, status=400, fields=None, **extra):
        super().__init__(message)
        self.status = status
        self.payload = dict(error=message, fields=fields or {}, **extra)


def money(value):
    return f"{Decimal(str(value or 0)):.2f}"


def today():
    return datetime.now(ZoneInfo("Asia/Karachi")).date().isoformat()


def text(data, key, maximum, required=False):
    value = data.get(key, "")
    if not isinstance(value, str) or len(value.strip()) > maximum or (required and not value.strip()):
        raise Problem(
            "Please check the highlighted field.", fields={key: [f"Enter {key} (maximum {maximum} characters)."]}
        )
    return value.strip()


def amount(value):
    try:
        if isinstance(value, (bool, float)):
            raise InvalidOperation
        result = Decimal(str(value))
        if (
            not result.is_finite()
            or result <= 0
            or result > Decimal("999999999999.99")
            or result != result.quantize(Decimal(".01"))
        ):
            raise InvalidOperation
        return result
    except (InvalidOperation, ValueError, TypeError):
        raise Problem(
            "Enter a positive amount with at most two decimal places.",
            fields={"amount": ["Enter a valid positive amount."]},
        ) from None


def log(event, detail):
    audit.log(event, user=g.user, detail=detail)


def lock_owner(owner):
    db = get_db()
    query = "SELECT id FROM users WHERE id=%s FOR UPDATE" if db.postgres else "SELECT id FROM users WHERE id=%s"
    db.execute(query, (owner,)).fetchone()


def get_customer(owner, customer_id):
    row = get_db().execute("SELECT * FROM office_customers WHERE owner=%s AND id=%s", (owner, customer_id)).fetchone()
    if not row:
        raise Problem("Not found.", 404)
    return dict(row)


def clean_customer(data):
    result = {
        key: text(data, key, limit, key == "name")
        for key, limit in [("name", 120), ("phone", 40), ("cnic", 15), ("address", 500), ("notes", 2000)]
    }
    result["name"] = " ".join(result["name"].split())
    if result["cnic"] and not re.fullmatch(r"\d{5}-\d{7}-\d", result["cnic"]):
        raise Problem("Use CNIC format 35202-1234567-1.", fields={"cnic": ["Use 35202-1234567-1 format."]})
    return result


def duplicate(owner, data, exclude=0):
    rows = (
        get_db()
        .execute(
            "SELECT * FROM office_customers WHERE owner=%s AND normalized_name=%s AND is_active=TRUE AND id<>%s",
            (owner, data["name"].casefold(), exclude),
        )
        .fetchall()
    )
    for row in rows:
        if not row["phone"] or not data["phone"] or re.sub(r"\D", "", row["phone"]) == re.sub(r"\D", "", data["phone"]):
            return dict(row)
    return None


def save_customer(owner, data, customer_id=None):
    data = clean_customer(data)
    db = get_db()
    with db.transaction():
        lock_owner(owner)
        if customer_id:
            get_customer(owner, customer_id)
        existing = duplicate(owner, data, customer_id or 0)
        if existing:
            raise Problem(f"{existing['name']} already has an account.", 409, existing_id=existing["id"])
        values = tuple(data[key] for key in ("name", "phone", "cnic", "address", "notes"))
        if customer_id:
            db.execute(
                "UPDATE office_customers SET "
                "name=%s,phone=%s,cnic=%s,address=%s,notes=%s,normalized_name=%s,updated_at=CURRENT_TIMESTAMP"
                " WHERE owner=%s AND id=%s",
                (*values, data["name"].casefold(), owner, customer_id),
            )
        else:
            customer_id = insert_id(
                db,
                "INSERT INTO office_customers(name,phone,cnic,address,notes,normalized_name,owner) "
                "VALUES(%s,%s,%s,%s,%s,%s,%s)",
                (*values, data["name"].casefold(), owner),
            )
            log("customer_added", f"C-{customer_id:04d}")
    return get_customer(owner, customer_id)


def find_or_create_customer(owner, name, phone="", cnic=""):
    data = clean_customer(dict(name=name, phone=phone, cnic=cnic))
    with get_db().transaction():
        lock_owner(owner)
        existing = duplicate(owner, data)
        if not existing:
            return save_customer(owner, data), True
        get_db().execute(
            "UPDATE office_customers SET phone=%s,cnic=%s,updated_at=CURRENT_TIMESTAMP WHERE owner=%s AND id=%s",
            (existing["phone"] or phone, existing["cnic"] or cnic, owner, existing["id"]),
        )
        return get_customer(owner, existing["id"]), False


def customers(owner):
    rows = (
        get_db()
        .execute(
            """SELECT c.*,COALESCE(SUM(CASE WHEN e.kind='charge' AND e.voided_at IS NULL
 THEN e.amount ELSE 0 END),0) AS charged,
 COALESCE(SUM(CASE WHEN e.kind='payment' AND e.voided_at IS NULL
 THEN e.amount ELSE 0 END),0) AS received,
 MAX(e.date) AS last_entry_date,COUNT(e.id) AS entry_count FROM office_customers c
 LEFT JOIN office_entries e ON e.customer=c.id AND e.owner=c.owner
 WHERE c.owner=%s GROUP BY c.id ORDER BY c.name,c.id""",
            (owner,),
        )
        .fetchall()
    )
    results = []
    for item in rows:
        row = dict(item)
        row["account_no"] = f"C-{row['id']:04d}"
        row["charged"], row["received"] = money(row["charged"]), money(row["received"])
        balance = Decimal(row["charged"]) - Decimal(row["received"])
        row["balance"] = money(balance)
        formatted = f"{abs(balance):,.2f}".removesuffix(".00")
        row["balance_label"] = f"Rs {formatted} {'due' if balance > 0 else 'advance'}" if balance else "Settled"
        row["balance_in_words"] = rupees_in_words(balance)
        row["is_active"] = bool(row["is_active"])
        results.append(row)
    return results


def account(owner, customer_id):
    get_customer(owner, customer_id)
    return next(row for row in customers(owner) if row["id"] == customer_id)


def entries(owner, customer_id):
    get_customer(owner, customer_id)
    rows = (
        get_db()
        .execute(
            "SELECT e.*,u.username AS entered_by FROM office_entries e JOIN users u ON "
            "u.id=e.created_by WHERE e.owner=%s AND e.customer=%s ORDER BY e.date,e.id",
            (owner, customer_id),
        )
        .fetchall()
    )
    balance = ZERO
    result = []
    for item in rows:
        row = dict(item)
        row["amount"] = money(row["amount"])
        row["voided"] = row["voided_at"] is not None
        if not row["voided"]:
            balance += Decimal(row["amount"]) * (1 if row["kind"] == "charge" else -1)
        row["running_balance"] = money(balance)
        result.append(row)
    return result


def post_entry(owner, customer_id, data, source_type="", source_id=""):
    value = amount(data.get("amount"))
    kind = data.get("kind", "payment")
    if kind not in ("charge", "payment"):
        raise Problem("Choose charge or payment.", fields={"kind": ["Invalid entry type."]})
    day = data.get("date") or today()
    try:
        if not isinstance(day, str) or date.fromisoformat(day).isoformat() != day:
            raise ValueError
    except (ValueError, TypeError):
        raise Problem("Enter a valid date.", fields={"date": ["Use YYYY-MM-DD."]}) from None
    method = data.get("method", "Cash") if kind == "payment" else ""
    if kind == "payment" and method not in METHODS:
        raise Problem("Choose a payment method.", fields={"method": ["Invalid method."]})
    reference = text(data, "ref", 60)
    description = text(data, "description", 300) or ("Payment received" if kind == "payment" else "Charge")
    db = get_db()
    with db.transaction():
        lock_owner(owner)
        customer = get_customer(owner, customer_id)
        if not customer["is_active"]:
            raise Problem("This account is archived. New entries are disabled.", 409)
        if source_type:
            found = db.execute(
                "SELECT * FROM office_entries WHERE owner=%s AND source_type=%s AND source_id=%s AND voided_at IS NULL",
                (owner, source_type, str(source_id)),
            ).fetchone()
            if found:
                if found["customer"] != customer_id:
                    raise Problem("This source is already posted to another account.", 409)
                return dict(found), False
        entry_id = insert_id(
            db,
            "INSERT INTO "
            "office_entries(owner,customer,kind,date,amount,method,ref,description,source_type,source_id,created_by)"
            " VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
            (
                owner,
                customer_id,
                kind,
                day,
                money(value),
                method,
                reference,
                description,
                source_type,
                str(source_id),
                owner,
            ),
        )
        log(
            "payment_recorded" if kind == "payment" else "charge_added",
            f"C-{customer_id:04d} {money(value)} {reference}",
        )
    return next(row for row in entries(owner, customer_id) if row["id"] == entry_id), True


def post_charge(owner, customer, *, amount, date, ref="", description="", source_type="", source_id="", user=None):
    return post_entry(
        owner,
        customer["id"] if isinstance(customer, dict) else customer,
        dict(kind="charge", amount=amount, date=date, ref=ref, description=description),
        source_type,
        source_id,
    )


def void_entry(owner, entry_id, reason):
    reason = text({"reason": reason}, "reason", 300, True)
    db = get_db()
    with db.transaction():
        lock_owner(owner)
        row = db.execute("SELECT * FROM office_entries WHERE owner=%s AND id=%s", (owner, entry_id)).fetchone()
        if not row:
            raise Problem("Not found.", 404)
        if row["voided_at"]:
            raise Problem("This entry is already voided.", 409)
        db.execute(
            "UPDATE office_entries SET voided_at=CURRENT_TIMESTAMP,voided_by=%s,void_reason=%s WHERE "
            "owner=%s AND id=%s",
            (owner, reason, owner, entry_id),
        )
        log("entry_voided", f"C-{row['customer']:04d} {money(row['amount'])} {row['ref']} {reason}")
    return row["customer"]


def remove_customer(owner, customer_id, archive=False):
    db = get_db()
    with db.transaction():
        lock_owner(owner)
        customer = account(owner, customer_id)
        if archive:
            db.execute(
                "UPDATE office_customers SET is_active=FALSE,updated_at=CURRENT_TIMESTAMP WHERE owner=%s AND id=%s",
                (owner, customer_id),
            )
        elif customer["entry_count"]:
            raise Problem("Accounts with entries can only be archived.", 409)
        else:
            db.execute("DELETE FROM office_customers WHERE owner=%s AND id=%s", (owner, customer_id))
        log("customer_archived" if archive else "customer_deleted", customer["account_no"])


def business(owner, data=None):
    db = get_db()
    if data is not None:
        values = tuple(
            text(data, key, limit, key == "name")
            for key, limit in [("name", 120), ("address", 500), ("phone", 40), ("ntn", 40)]
        )
        db.execute(
            "INSERT INTO office_business(owner,name,address,phone,ntn) VALUES(%s,%s,%s,%s,%s) ON "
            "CONFLICT(owner) DO UPDATE SET "
            "name=excluded.name,address=excluded.address,phone=excluded.phone,ntn=excluded.ntn,updated_at=CURRENT_TIMESTAMP",
            (owner, *values),
        )
    row = db.execute("SELECT * FROM office_business WHERE owner=%s", (owner,)).fetchone()
    return dict(row) if row else dict(name="Bellagio Consultants", address="", phone="", ntn="")
