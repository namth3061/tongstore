"""
Google OAuth 2.0 — code exchange and ID token decoding.
Used by customer_service for Google Sign-In flow.

Flow:
  1. Frontend redirects user to Google → Google redirects back with ?code=...
  2. Backend receives the code → exchange_google_code(code, redirect_uri)
  3. Google returns { id_token, access_token, ... }
  4. Decode id_token → { sub, email, name, picture, ... }
  5. Use sub as google_id, email + name to find/create customer
"""
import httpx
from jose import jwt, JWTError

from config.config import settings


GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"
GOOGLE_ISSUERS = ["https://accounts.google.com", "https://accounts.google.com/"]


def exchange_google_code(code: str, redirect_uri: str) -> dict:
    """
    Exchange Google authorization code for user info.

    Returns:
        {
            "sub":     google_id,
            "email":   str,
            "name":    str,
            "picture": str | None,
        }

    Raises:
        ValueError — on any Google API error
    """
    payload = {
        "code":          code,
        "client_id":     settings.google_client_id,
        "client_secret": settings.google_client_secret,
        "redirect_uri":  redirect_uri,
        "grant_type":    "authorization_code",
    }

    with httpx.Client(timeout=10.0) as client:
        resp = client.post(GOOGLE_TOKEN_URL, data=payload)

    if resp.status_code != 200:
        raise ValueError(f"Google token exchange failed: {resp.status_code} — {resp.text}")

    token_data = resp.json()

    id_token = token_data.get("id_token")
    if not id_token:
        raise ValueError("Google did not return an id_token.")

    # Decode without verifying signature — Google signed it; we trust Google's HTTPS.
    # For stricter security, verify against Google's public keys:
    #   https://www.googleapis.com/oauth2/v3/certs
    try:
        user_info = _decode_id_token(id_token)
    except JWTError as exc:
        raise ValueError(f"Failed to decode Google id_token: {exc}")

    return user_info


def _decode_id_token(id_token: str) -> dict:
    """
    Decode a Google ID token payload (RS256 / asymmetric).
    Extracts claims without signature verification since Google uses HTTPS.

    Returns dict with: sub, email, name, picture, email_verified, ...
    """
    # google-api-python-library pattern: decode without verification
    # Full verification would fetch https://www.googleapis.com/oauth2/v3/certs
    payload = jwt.get_unverified_claims(id_token)

    if not payload.get("email"):
        raise ValueError("Google id_token missing 'email' claim.")

    return {
        "sub":     payload["sub"],        # Google unique ID
        "email":   payload["email"],
        "name":    payload.get("name", ""),
        "picture": payload.get("picture"),
    }
