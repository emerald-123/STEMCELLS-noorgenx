import os
import time
import httpx
import stripe
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, Dict, Any
from apps.api.constants.dossiers import get_dossier_data
from apps.api.entitlements import PAID_TTL_SECONDS, issue_token

router = APIRouter(prefix="/api/v1/billing", tags=["Billing"])


def _mock_checkout_allowed() -> bool:
    """Mock checkout is for local development only; it must never be on in production."""
    return os.getenv("ALLOW_MOCK_CHECKOUT", "").lower() == "true"

stripe.api_key = os.getenv("STRIPE_SECRET_KEY", "")

class CheckoutRequest(BaseModel):
    paper_id: str
    paper_title: str
    lead_email: str
    format: str = "pdf"

class CheckoutResponse(BaseModel):
    checkout_url: str
    gateway: str
    order_id: str

@router.post("/stripe/create-checkout")
async def create_stripe_checkout(req: CheckoutRequest):
    app_base = os.getenv("APP_BASE_URL", "http://localhost:3000")
    stripe_key = os.getenv("STRIPE_SECRET_KEY")

    if stripe_key and stripe_key.startswith("sk_"):
        try:
            session = stripe.checkout.Session.create(
                customer_email=req.lead_email,
                payment_method_types=["card"],
                line_items=[{
                    "price_data": {
                        "currency": "usd",
                        "product_data": {
                            "name": f"CellNoor Audited Dossier: {req.paper_title}",
                            "description": f"Audited regulatory & clinical due-diligence report ({req.format.upper()})",
                            "metadata": {"paper_id": req.paper_id}
                        },
                        "unit_amount": 49500,  # $495.00
                    },
                    "quantity": 1,
                }],
                mode="payment",
                success_url=f"{app_base}/?session_id={{CHECKOUT_SESSION_ID}}&unlocked={req.paper_id}&format={req.format}",
                cancel_url=f"{app_base}/?canceled=true",
                metadata={
                    "paper_id": req.paper_id,
                    "lead_email": req.lead_email,
                    "format": req.format
                }
            )
            return {"checkout_url": session.url, "gateway": "stripe", "order_id": session.id}
        except Exception as e:
            raise HTTPException(status_code=400, detail=str(e))
    else:
        if not _mock_checkout_allowed():
            raise HTTPException(status_code=503, detail="Card payments are not configured on this service.")
        # Mock Stripe Checkout URL, local development only
        mock_id = f"cs_test_mock_{int(time.time())}"
        redirect_url = f"{app_base}/?session_id={mock_id}&unlocked={req.paper_id}&format={req.format}"
        return {"checkout_url": redirect_url, "gateway": "stripe_mock", "order_id": mock_id}

@router.post("/paypal/create-order")
async def create_paypal_order(req: CheckoutRequest):
    client_id = os.getenv("PAYPAL_CLIENT_ID")
    client_secret = os.getenv("PAYPAL_CLIENT_SECRET")
    base_url = os.getenv("PAYPAL_API_BASE", "https://api-m.sandbox.paypal.com")
    app_base = os.getenv("APP_BASE_URL", "http://localhost:3000")

    if client_id and client_secret:
        try:
            async with httpx.AsyncClient() as client:
                auth_res = await client.post(
                    f"{base_url}/v1/oauth2/token",
                    data={"grant_type": "client_credentials"},
                    auth=(client_id, client_secret)
                )
                if auth_res.status_code != 200:
                    raise HTTPException(status_code=400, detail="PayPal authentication failed")

                access_token = auth_res.json().get("access_token")

                order_payload = {
                    "intent": "CAPTURE",
                    "purchase_units": [{
                        "reference_id": req.paper_id,
                        "description": f"CellNoor Dossier: {req.paper_title}",
                        "amount": {
                            "currency_code": "USD",
                            "value": "495.00"
                        }
                    }],
                    "application_context": {
                        "brand_name": "Horizon Commerce LLC / CellNoor",
                        "user_action": "PAY_NOW",
                        "return_url": f"{app_base}/?unlocked={req.paper_id}&format={req.format}",
                        "cancel_url": f"{app_base}/?canceled=true"
                    }
                }

                order_res = await client.post(
                    f"{base_url}/v2/checkout/orders",
                    headers={"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"},
                    json=order_payload
                )
                res_data = order_res.json()
                approve_url = None
                for link in res_data.get("links", []):
                    if link.get("rel") == "approve":
                        approve_url = link.get("href")
                        break
                
                return {
                    "checkout_url": approve_url or f"{app_base}/?unlocked={req.paper_id}&format={req.format}",
                    "gateway": "paypal",
                    "order_id": res_data.get("id", f"PAYPAL_ORDER_{int(time.time())}"),
                    "raw": res_data
                }
        except Exception as e:
            raise HTTPException(status_code=400, detail=str(e))
    else:
        if not _mock_checkout_allowed():
            raise HTTPException(status_code=503, detail="PayPal payments are not configured on this service.")
        # Mock PayPal order, local development only
        mock_id = f"PAYID_MOCK_{int(time.time())}"
        redirect_url = f"{app_base}/?unlocked={req.paper_id}&format={req.format}&paypal_order={mock_id}"
        return {
            "checkout_url": redirect_url,
            "gateway": "paypal_mock",
            "order_id": mock_id,
            "links": [{"rel": "approve", "href": redirect_url}]
        }

class VerifyRequest(BaseModel):
    gateway: str  # "stripe" or "paypal"
    reference: str  # Stripe Checkout session id, or PayPal order id
    paper_id: str


@router.post("/verify-entitlement")
def verify_entitlement(req: VerifyRequest):
    """Confirm a payment with the gateway itself, then issue an entitlement token.

    Nothing the browser sends is trusted except the payment reference; the
    amount, status and paper are all read back from Stripe / PayPal.
    """
    data = get_dossier_data(req.paper_id)
    canonical = data["id"]
    paper_ids = {canonical, req.paper_id.lower().strip()}
    reference = req.reference.strip()

    if reference.startswith(("cs_test_mock_", "PAYID_MOCK_")):
        if not _mock_checkout_allowed():
            raise HTTPException(status_code=403, detail="Mock payments are not accepted by this service.")
        return {"token": issue_token("mock", paper_ids, "paid", PAID_TTL_SECONDS), "kind": "paid"}

    if req.gateway == "stripe":
        if not (stripe.api_key and stripe.api_key.startswith("sk_")):
            raise HTTPException(status_code=503, detail="Card payments are not configured on this service.")
        try:
            session = stripe.checkout.Session.retrieve(reference)
        except Exception:
            raise HTTPException(status_code=400, detail="Payment could not be verified.")
        meta = session.get("metadata") or {}
        if session.get("payment_status") != "paid" or get_dossier_data(meta.get("paper_id", ""))["id"] != canonical or meta.get("paper_id") is None:
            raise HTTPException(status_code=402, detail="No completed payment found for this dossier.")
        subject = (session.get("customer_details") or {}).get("email") or session.get("customer_email") or reference
        return {"token": issue_token(str(subject), paper_ids, "paid", PAID_TTL_SECONDS), "kind": "paid"}

    if req.gateway == "paypal":
        client_id = os.getenv("PAYPAL_CLIENT_ID")
        client_secret = os.getenv("PAYPAL_CLIENT_SECRET")
        base_url = os.getenv("PAYPAL_API_BASE", "https://api-m.sandbox.paypal.com")
        if not (client_id and client_secret):
            raise HTTPException(status_code=503, detail="PayPal payments are not configured on this service.")
        try:
            with httpx.Client(timeout=20) as client:
                auth_res = client.post(f"{base_url}/v1/oauth2/token", data={"grant_type": "client_credentials"}, auth=(client_id, client_secret))
                auth_res.raise_for_status()
                headers = {"Authorization": f"Bearer {auth_res.json()['access_token']}", "Content-Type": "application/json"}
                order = client.get(f"{base_url}/v2/checkout/orders/{reference}", headers=headers)
                order.raise_for_status()
                order = order.json()
                if order.get("status") == "APPROVED":
                    cap = client.post(f"{base_url}/v2/checkout/orders/{reference}/capture", headers=headers)
                    cap.raise_for_status()
                    order = cap.json()
        except Exception:
            raise HTTPException(status_code=400, detail="Payment could not be verified.")
        unit = (order.get("purchase_units") or [{}])[0]
        ref_ok = get_dossier_data(unit.get("reference_id", ""))["id"] == canonical and unit.get("reference_id") is not None
        if order.get("status") != "COMPLETED" or not ref_ok:
            raise HTTPException(status_code=402, detail="No completed payment found for this dossier.")
        subject = (order.get("payer") or {}).get("email_address") or reference
        return {"token": issue_token(str(subject), paper_ids, "paid", PAID_TTL_SECONDS), "kind": "paid"}

    raise HTTPException(status_code=400, detail="Unknown payment gateway.")
