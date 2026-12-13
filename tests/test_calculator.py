"""The calculator is unchanged: same page, same fee engine, same result for the reference example."""
import hashlib
import json
import shutil
import subprocess
from pathlib import Path

import pytest

ENGINE = Path(__file__).resolve().parent.parent / "public" / "static" / "js" / "estimator.js"
# Original estimator.js with only the save handler removed.
ENGINE_SHA256 = "c8fa18e24de2fc70e62ffe771b1cc4a9c049c19ebc6faa3b97b42424f52d0653"


def test_calculator_page_loads_the_fee_engine(make_user):
    page = make_user("ali").get("/").get_data(as_text=True)
    assert "estimator.js" in page and 'id="form"' in page and "Fee calculator" in page


def test_estimator_js_is_served(make_user):
    resp = make_user("ali").get("/static/js/estimator.js")
    assert resp.status_code == 200 and resp.data == ENGINE.read_bytes()


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js is not installed")
def test_reference_estimate_total_is_unchanged():
    example = {"txn": "nrt", "vehicle": "car", "cc": "1300", "invoiceValue": "5200000", "filer": True,
               "invoiceDate": "2026-07-01", "regDate": "2026-10-20"}
    script = f"console.log(require({json.dumps(str(ENGINE))}).compute({json.dumps(example)}).total)"
    out = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True, timeout=30)  # noqa: S603, S607
    assert out.stdout.strip() == "408190"


def test_fee_engine_unchanged_outside_save_handler():
    source = ENGINE.read_bytes().replace(b"\r\n", b"\n")
    source = source.replace(b"    initEstimateEditing();\n", b"", 1)
    save_start = source.index(b"  function initEstimateEditing() {")
    save_end = source.index(b"  function fallbackCopy(", save_start)
    assert hashlib.sha256(source[:save_start] + source[save_end:]).hexdigest() == ENGINE_SHA256
