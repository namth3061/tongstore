from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "TongStore API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False  # secure default: prod without DEBUG=true enforces reCAPTCHA. Dev sets DEBUG=true in .env.
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DATABASE_URL: str = "postgresql+asyncpg://postgres:Aa123456@localhost:5432/tongstore"

    # JWT -- MUST be set in .env for production
    JWT_SECRET_KEY: str = "changeme-very-secret-key-min-32-chars!!"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7  # admin/staff refresh session
    JWT_CUSTOMER_REFRESH_TOKEN_EXPIRE_DAYS: int = 30  # storefront customer refresh session

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    redis_auth_prefix: str
    redis_auth_ttl_seconds: int

    # Business rules
    tax_percent: int
    low_stock_threshold: int

    # reCAPTCHA v3 — siteverify; pairs with NEXT_PUBLIC_RECAPTCHA_SITE_KEY on the frontend
    recaptcha_secret_key: str
    recaptcha_min_score: float | None = None

    # Google OAuth
    google_client_id: str
    google_client_secret: str
    google_redirect_uri: str

    # App URLs
    app_base_url: str

    # Optional override for absolute upload URLs (e.g. http://localhost:8000 in local .env).
    # If empty, app_base_url is used when it is not localhost — production should set
    # APP_BASE_URL=http://tongsport.com (nginx must serve /uploads from this API).
    public_api_base_url: str = ""

    # Media upload (presigned PUT → /api/v1/uploads/direct/*). nginx client_max_body_size
    # on that location must be >= upload_max_video_mb.
    upload_max_image_mb: int = 20
    upload_max_video_mb: int = 300
    upload_presign_ttl_seconds: int = 900

    # Telegram notifications
    telegram_enabled: bool = False
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""

    # SuperAI shipping (https://docs.superai.vn/guide/)
    superai_api_base: str = "https://api.superai.vn"
    superai_token: str = ""
    superai_key: str = ""
    superai_pickup_code: str = ""
    superai_pickup_phone: str = ""
    superai_pickup_address: str = ""
    superai_pickup_province: str = ""
    superai_pickup_district: str = ""
    superai_pickup_commune: str = ""
    superai_pickup_name: str = ""
    superai_default_weight_grams: int = 200
    # Webhook nhận cập nhật đơn từ SuperAI (POST về callback URL).
    # secret: token bí mật gắn vào callback URL (?secret=) để chống gọi giả mạo.
    # base_url: URL công khai của API này (nếu trống, dùng public_api_base_url → app_base_url).
    superai_webhook_secret: str = ""
    superai_webhook_base_url: str = ""
    # API key riêng (Access-Token có scope webhook) dùng cho /webhooks/register|info.
    # SUPERAI_TOKEN mặc định có scopes:[] nên bị 401 ở endpoint webhook → dùng key này.
    # Trống thì fallback về superai_token.
    superai_webhook_api_key: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False,
        extra="ignore",
    )


settings = Settings()
