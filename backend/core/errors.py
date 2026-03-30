"""
Standardized API error responses — error code reference.

Usage in controllers:
    from core.errors import APIError
    raise APIError.VALIDATION_ERROR("price must be positive")
    raise APIError.NOT_FOUND("Product")
    raise APIError.DELETE_BLOCKED("Category has products")
"""
from fastapi import HTTPException, status


class APIError:
    """
    Factory for standardized API errors.
    Each method raises an HTTPException with a structured body.
    """

    # ── 400 ──────────────────────────────────────────────────────────────────

    @staticmethod
    def VALIDATION_ERROR(details: list | str) -> HTTPException:
        msg = details if isinstance(details, str) else "Request validation failed"
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": "VALIDATION_ERROR",
                "message": msg,
                "status_code": 400,
                "details": details if isinstance(details, list) else None,
            },
        )

    @staticmethod
    def INVALID_STATUS_TRANSITION(msg: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": "INVALID_STATUS_TRANSITION",
                "message": msg,
                "status_code": 400,
            },
        )

    @staticmethod
    def STOCK_INSUFFICIENT(product_name: str, available: int) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": "STOCK_INSUFFICIENT",
                "message": f"Not enough stock for '{product_name}' (available: {available})",
                "status_code": 400,
            },
        )

    # ── 401 ──────────────────────────────────────────────────────────────────

    @staticmethod
    def UNAUTHORIZED(msg: str = "Missing or invalid credentials") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "UNAUTHORIZED", "message": msg, "status_code": 401},
            headers={"WWW-Authenticate": "Bearer"},
        )

    @staticmethod
    def TOKEN_REVOKED() -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "UNAUTHORIZED", "message": "Token has been revoked", "status_code": 401},
            headers={"WWW-Authenticate": "Bearer"},
        )

    # ── 403 ──────────────────────────────────────────────────────────────────

    @staticmethod
    def FORBIDDEN(msg: str = "Insufficient permissions") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": "FORBIDDEN", "message": msg, "status_code": 403},
        )

    # ── 404 ──────────────────────────────────────────────────────────────────

    @staticmethod
    def NOT_FOUND(resource: str = "Resource") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "NOT_FOUND", "message": f"{resource} not found", "status_code": 404},
        )

    # ── 409 ──────────────────────────────────────────────────────────────────

    @staticmethod
    def DUPLICATE_EMAIL(email: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "error": "DUPLICATE_EMAIL",
                "message": f"Email '{email}' is already registered",
                "status_code": 409,
            },
        )

    @staticmethod
    def DUPLICATE_SLUG(slug: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "error": "DUPLICATE_SLUG",
                "message": f"Slug '{slug}' already exists",
                "status_code": 409,
            },
        )

    # ── 422 ──────────────────────────────────────────────────────────────────

    @staticmethod
    def DELETE_BLOCKED(msg: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "DELETE_BLOCKED",
                "message": msg,
                "status_code": 422,
            },
        )

    @staticmethod
    def NEGATIVE_STOCK(msg: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "NEGATIVE_STOCK",
                "message": msg,
                "status_code": 422,
            },
        )

    # ── 500 ──────────────────────────────────────────────────────────────────

    @staticmethod
    def INTERNAL_ERROR(msg: str = "An unexpected error occurred") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"error": "INTERNAL_ERROR", "message": msg, "status_code": 500},
        )
