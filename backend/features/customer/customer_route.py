"""
Customer router — public endpoints (register, login).
Auth-protected endpoints are in customer_auth_route.py.
Prefix: /api/v1/customers
"""
from fastapi import APIRouter, Depends, status, HTTPException

from container import customer_service
from features.customer.customer_schema import (
    CustomerCreate,
    CustomerCreateResponse,
    LoginRequest,
    LoginResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
    GoogleOAuthRequest,
    GoogleOAuthResponse,
)
from features.customer.customer_controller import CustomerController
from features.customer.customer_service import CustomerService
from core.recaptcha import verify_recaptcha

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.post("/register", response_model=CustomerCreateResponse, status_code=status.HTTP_201_CREATED)
async def register(
    data: CustomerCreate,
    svc: CustomerService = Depends(customer_service),
):
    """Customer self-registration."""
    ctrl = CustomerController(svc)
    return await ctrl.register(data)


@router.post("/login", response_model=LoginResponse)
async def login(
    credentials: LoginRequest,
    svc: CustomerService = Depends(customer_service),
):
    """
    Customer login.
    Returns access_token + refresh_token.
    """
    # Verify reCAPTCHA token (skipped when DEBUG=true)
    if credentials.recaptcha_token:
        valid = await verify_recaptcha(credentials.recaptcha_token, action="login")
        if not valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="reCAPTCHA verification failed.",
            )
    ctrl = CustomerController(svc)
    return await ctrl.login(credentials)


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
async def forgot_password(
    data: ForgotPasswordRequest,
    svc: CustomerService = Depends(customer_service),
):
    """Send a password-reset link to the given email."""
    await svc.forgot_password(str(data.email))
    return ForgotPasswordResponse()


@router.post("/reset-password", response_model=ResetPasswordResponse)
async def reset_password(
    data: ResetPasswordRequest,
    svc: CustomerService = Depends(customer_service),
):
    """Reset password using a one-time token."""
    try:
        await svc.reset_password(data.token, data.new_password)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return ResetPasswordResponse()


@router.post("/auth/google", response_model=GoogleOAuthResponse)
async def google_oauth(
    data: GoogleOAuthRequest,
    svc: CustomerService = Depends(customer_service),
):
    """
    Exchange a Google authorization code for TongStore JWT tokens.

    The code is obtained by redirecting the browser to:
      https://accounts.google.com/o/oauth2/v2/auth
        ?client_id={google_client_id}
        &redirect_uri={google_redirect_uri}
        &response_type=code
        &scope=openid%20email%20profile
        &access_type=offline
        &prompt=consent

    Google redirects back to this endpoint with ?code=...
    This route handles both GET (redirect) and POST (API call).
    """
    from features.customer.customer_controller import CustomerController
    ctrl = CustomerController(svc)
    try:
        return await ctrl.google_oauth(data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
