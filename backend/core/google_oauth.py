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
GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = ("https://accounts.google.com", "https://accounts.google.com/")


async def exchange_google_code(code: str, redirect_uri: str) -> dict:
    """
    Exchange Google authorization code for verified user info.

    Returns:
        {
            "sub":     google_id,
            "email":   str,
            "name":    str,
            "picture": str | None,
        }

    Raises:
        ValueError — on any Google API error or id_token verification failure
    """
    payload = {
        "code":          code,
        "client_id":     settings.google_client_id,
        "client_secret": settings.google_client_secret,
        "redirect_uri":  redirect_uri,
        "grant_type":    "authorization_code",
    }

    # AsyncClient so the Google round-trip doesn't block the event loop.
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(GOOGLE_TOKEN_URL, data=payload)

    if resp.status_code != 200:
        raise ValueError(f"Google token exchange failed: {resp.status_code} — {resp.text}")

    id_token = resp.json().get("id_token")
    if not id_token:
        raise ValueError("Google did not return an id_token.")

    try:
        return await _decode_id_token(id_token)
    except JWTError as exc:
        raise ValueError(f"Invalid Google id_token: {exc}")


async def _fetch_google_certs() -> dict:
    """Fetch Google's OAuth2 JWKS (public signing keys) for id_token verification."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(GOOGLE_CERTS_URL)
    resp.raise_for_status()
    return resp.json()


async def _decode_id_token(id_token: str) -> dict:
    """
    Verify a Google ID token: RS256 signature against Google's JWKS, audience
    (our client_id), issuer, and expiry. Only then trust its claims.

    Returns dict with: sub, email, name, picture.
    """
    jwks = await _fetch_google_certs()
    # jwt.decode verifies signature (via JWKS), `aud` == our client_id, and `exp`.
    claims = jwt.decode(
        id_token,
        jwks,
        algorithms=["RS256"],
        audience=settings.google_client_id,
        options={"verify_at_hash": False},  # no access_token supplied to cross-check
    )

    if claims.get("iss") not in GOOGLE_ISSUERS:
        raise JWTError(f"Untrusted id_token issuer: {claims.get('iss')!r}")

    if not claims.get("email"):
        raise ValueError("Google id_token missing 'email' claim.")

    # Reject unverified emails: an id_token with email_verified=false lets an
    # attacker who controls an unconfirmed Google address claim someone else's
    # email and get auto-linked to their existing account in authenticate_google.
    email_verified = claims.get("email_verified")
    if email_verified not in (True, "true", "True"):
        raise ValueError("Google id_token email is not verified.")

    return {
        "sub":     claims["sub"],        # Google unique ID
        "email":   claims["email"],
        "name":    claims.get("name", ""),
        "picture": claims.get("picture"),
    }
