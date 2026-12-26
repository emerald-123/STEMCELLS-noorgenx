import os
import pytest
from fastapi.testclient import TestClient

os.environ["ENTITLEMENT_SECRET"] = "x" * 48
os.environ.pop("ALLOW_MOCK_CHECKOUT", None)
os.environ.pop("STRIPE_SECRET_KEY", None)

from apps.api.main import app
from apps.api.entitlements import issue_token, verify_token

client = TestClient(app)
URL = "/api/v1/dossier/export?paper_id=corneal_limbal&format=txt"


def test_no_token_is_refused():
    assert client.get(URL).status_code == 401


def test_forged_and_expired_tokens_are_refused():
    good = issue_token("a@b.c", ["corneal_limbal"], "paid", 60)
    body, sig = good.split(".")
    assert client.get(URL, headers={"Authorization": f"Bearer {body}.{sig[:-2]}AA"}).status_code == 401
    assert client.get(URL, headers={"Authorization": "Bearer " + issue_token("a", ["corneal_limbal"], "paid", -10)}).status_code == 401


def test_token_covers_only_its_dossier():
    tok = issue_token("a@b.c", ["skin_epidermis"], "paid", 60)
    assert client.get(URL, headers={"Authorization": f"Bearer {tok}"}).status_code == 403


def test_valid_token_downloads():
    tok = issue_token("a@b.c", ["corneal_limbal"], "paid", 60)
    assert client.get(URL, headers={"Authorization": f"Bearer {tok}"}).status_code == 200
    adm = issue_token("x@y.z", ["*"], "admin", 60)
    assert client.get(URL, headers={"Authorization": f"Bearer {adm}"}).status_code == 200


def test_mock_payment_refused_in_production_mode():
    r = client.post("/api/v1/billing/verify-entitlement", json={"gateway": "stripe", "reference": "cs_test_mock_1", "paper_id": "corneal_limbal"})
    assert r.status_code == 403
    r = client.post("/api/v1/billing/stripe/create-checkout", json={"paper_id": "corneal_limbal", "paper_title": "t", "lead_email": "a@b.c"})
    assert r.status_code == 503


def test_admin_endpoint_refuses_without_config_or_bad_token():
    os.environ.pop("ADMIN_EMAILS", None)
    assert client.post("/api/v1/entitlement/admin", json={"id_token": "x"}).status_code == 503
    os.environ["ADMIN_EMAILS"] = "owner@example.com"
    os.environ["FIREBASE_PROJECT_ID"] = "demo"
    assert client.post("/api/v1/entitlement/admin", json={"id_token": "not-a-jwt"}).status_code == 401


def test_no_secret_fails_closed():
    saved = os.environ.pop("ENTITLEMENT_SECRET")
    try:
        assert client.get(URL, headers={"Authorization": "Bearer a.b"}).status_code == 503
    finally:
        os.environ["ENTITLEMENT_SECRET"] = saved
