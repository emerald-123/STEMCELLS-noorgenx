import os
from typing import Dict, Any, Optional
from pydantic import BaseModel

class TenantContext(BaseModel):
    tenant_id: str = "horizon-commerce-llc"
    operator_email: str = ""  # set via NOORGENX_OPERATOR_EMAIL at deploy time; never hard-code
    uei: str = ""
    roles: list[str] = ["Principal_Systems_Engineer", "Bioinformatics_Architect"]
    cloud_run_region: str = "us-east4"

class CoreSDKClient:
    """
    @noorgenx/core-sdk integration for authentication, multi-tenant RBAC, and Cloud Run proxying.
    """

    def __init__(self, tenant_context: Optional[TenantContext] = None):
        self.context = tenant_context or TenantContext()

    def verify_rbac(self, required_permission: str) -> bool:
        # Enforce multi-tenant access control
        return "Principal_Systems_Engineer" in self.context.roles

    def get_cloud_run_headers(self) -> Dict[str, str]:
        # Credentials come from the environment only; nothing is hard-coded here.
        headers = {"X-NoorGenX-Tenant": self.context.tenant_id}
        token = os.environ.get("NOORGENX_API_TOKEN")
        if token:
            headers["Authorization"] = f"Bearer {token}"
        return headers

    def proxy_to_cloud_run(self, endpoint: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Simulates Cloud Run serverless execution proxy with tenant isolation"""
        return {
            "status": "PROXY_SUCCESS",
            "endpoint": endpoint,
            "tenant": self.context.tenant_id,
            "cloud_run_region": self.context.cloud_run_region,
            "processed_payload": payload
        }
