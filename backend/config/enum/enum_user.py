try:
    from enum import StrEnum  # Python 3.11+
except ImportError:  # Python 3.10 and older
    from enum import Enum

    class StrEnum(str, Enum):
        """Backport of enum.StrEnum: str-valued members whose str() is the value."""
        def __str__(self) -> str:
            return str(self.value)


class UserRole(StrEnum):
    ADMIN = "admin"
    USER  = "user"


class UserStatus(StrEnum):
    ACTIVE   = "active"
    INACTIVE = "inactive"
    BANNED   = "banned"
