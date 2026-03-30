"""
Password hashing utilities — wraps passlib/bcrypt.
"""
from passlib.context import CryptContext

# Uses bcrypt automatically (bcrypt is the strongest widely-supported scheme)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(raw: str) -> str:
    """Hash a raw password using bcrypt."""
    return pwd_context.hash(raw)


def verify_password(raw: str, hashed: str) -> bool:
    """Verify a raw password against a bcrypt hash."""
    return pwd_context.verify(raw, hashed)
