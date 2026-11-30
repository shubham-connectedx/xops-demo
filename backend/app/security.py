from __future__ import annotations

import hashlib
import hmac
import os


def get_webhook_secret() -> str:
    return os.getenv("GITHUB_WEBHOOK_SECRET", "xops-dev-webhook-secret")


def compute_signature(payload: bytes, secret: str | None = None) -> str:
    key = (secret if secret is not None else get_webhook_secret()).encode("utf-8")
    digest = hmac.new(key, payload, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_github_signature(
    payload: bytes,
    signature_header: str | None,
    secret: str | None = None,
) -> bool:
    """Verify GitHub X-Hub-Signature-256 header using constant-time comparison."""
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = compute_signature(payload, secret=secret)
    return hmac.compare_digest(expected, signature_header.strip())
