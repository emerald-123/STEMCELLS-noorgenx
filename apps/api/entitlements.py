"""Server-side dossier entitlements.

A dossier download needs a signed entitlement token issued by this service,
either after a verified payment (billing router) or after a Firebase-verified
admin sign-in (entitlement router). Nothing the browser stores or sends in a
URL can grant access by itself: the token is an HMAC-SHA256 signature over its
claims, made with ENTITLEMENT_SECRET, which only this service holds.

The service fails closed: with no ENTITLEMENT_SECRET configured no token can be
issued or accepted.
"""
import base64
import hashlib
import hmac
import json
import os
import time
from typing import Iterable, Optional

from fastapi import HTTPException

PAID_TTL_SECONDS = 30 * 24 * 3600
ADMIN_TTL_SECONDS = 8 * 3600


def _secret() -> bytes:
    secret = os.environ.get("ENTITLEMENT_SECRET", "")
    if len(secret) < 32:
        raise HTTPException(status_code=503, detail="Entitlements are not configured on this service.")
    return secret.encode("utf-8")


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def issue_token(subject: str, papers: Iterable[str], kind: str, ttl_seconds: int) -> str:
    claims = {
        "sub": subject,
        "kind": kind,  # "paid" or "admin"
        "papers": sorted(set(papers)),
        "exp": int(time.time()) + ttl_seconds,
    }
    body = _b64(json.dumps(claims, separators=(",", ":")).encode("utf-8"))
    sig = _b64(hmac.new(_secret(), body.encode("ascii"), hashlib.sha256).digest())
    return f"{body}.{sig}"


def verify_token(token: str) -> dict:
    try:
        body, sig = token.split(".", 1)
        expected = _b64(hmac.new(_secret(), body.encode("ascii"), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, expected):
            raise ValueError("bad signature")
        claims = json.loads(_unb64(body))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid entitlement token.")
    if int(claims.get("exp", 0)) < time.time():
        raise HTTPException(status_code=401, detail="Entitlement token has expired.")
    return claims


def require_entitlement(authorization: Optional[str], paper_ids: Iterable[str]) -> dict:
    """Raise 401/403 unless the bearer token covers one of paper_ids (or '*')."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="A dossier entitlement is required for this download.")
    claims = verify_token(authorization[7:].strip())
    granted = set(claims.get("papers", []))
    if "*" in granted or granted.intersection(paper_ids):
        return claims
    raise HTTPException(status_code=403, detail="Your entitlement does not cover this dossier.")
