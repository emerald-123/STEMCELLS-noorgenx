import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from apps.api.entitlements import ADMIN_TTL_SECONDS, issue_token

router = APIRouter(prefix="/api/v1/entitlement", tags=["Entitlement"])


class AdminRequest(BaseModel):
    id_token: str


@router.post("/admin")
def admin_entitlement(req: AdminRequest):
    """Exchange a Firebase ID token for an all-dossier admin entitlement.

    The token's signature, audience and expiry are verified against Google's
    public keys. The account must have a verified email on the ADMIN_EMAILS
    allow-list (comma-separated, set on the service, never in the repo).
    """
    allowed = {e.strip().lower() for e in os.environ.get("ADMIN_EMAILS", "").split(",") if e.strip()}
    project_id = os.environ.get("FIREBASE_PROJECT_ID", "")
    if not allowed or not project_id:
        raise HTTPException(status_code=503, detail="Admin sign-in is not configured on this service.")
    try:
        from google.auth.transport import requests as g_requests
        from google.oauth2 import id_token as g_id_token

        info = g_id_token.verify_firebase_token(req.id_token, g_requests.Request(), audience=project_id)
    except Exception:
        raise HTTPException(status_code=401, detail="Sign-in could not be verified.")
    email = str(info.get("email", "")).lower()
    if not info.get("email_verified") or email not in allowed:
        raise HTTPException(status_code=403, detail="This account is not authorised as an administrator.")
    return {"token": issue_token(email, ["*"], "admin", ADMIN_TTL_SECONDS), "kind": "admin", "expires_in": ADMIN_TTL_SECONDS}
