from pydantic import BaseModel, ConfigDict, EmailStr, Field

from helpers.timestamp import get_timestamp


class UserBase(BaseModel):
    public_id: str = Field(
        min_length=9, max_length=9, description="Client-visible 9-character unique public ID"
    )
    name: str = Field(
        min_length=6,
        max_length=20,
        pattern=r"^[a-zA-Z]+$",
        frozen=True,
        description="User's alphabetic display name (6-20 chars, immutable)",
    )
    email: EmailStr = Field(description="User's unique email address")
    phone: str | None = Field(
        default=None,
        pattern=r"^\d{10}$",
        min_length=10,
        max_length=10,
        description="Optional 10-digit phone number",
    )


class UserCreate(UserBase):
    biometric_enabled: bool = Field(description="Whether biometric unlock is enabled")
    pin: str | None = Field(
        default=None,
        min_length=4,
        max_length=4,
        pattern=r"^\d+$",
        description="Optional 4-digit PIN (hashed before storing in pin_hash)",
    )
    created_at: int = Field(
        default_factory=get_timestamp, description="Unix timestamp (seconds) when created"
    )
    updated_at: int = Field(
        default_factory=get_timestamp, description="Unix timestamp (seconds) when last updated"
    )


class UserUpdate(BaseModel):
    email: EmailStr | None = Field(default=None, description="User's unique email address")
    phone: str | None = Field(
        default=None,
        pattern=r"^\d{10}$",
        min_length=10,
        max_length=10,
        description="Optional 10-digit phone number",
    )
    biometric_enabled: bool | None = Field(
        default=None, description="Whether biometric unlock is enabled"
    )
    pin: str | None = Field(
        default=None,
        min_length=4,
        max_length=4,
        pattern=r"^\d+$",
        description="Optional 4-digit PIN (hashed before storing in pin_hash)",
    )
    updated_at: int = Field(
        default_factory=get_timestamp, description="Unix timestamp (seconds) when last updated"
    )


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    biometric_enabled: bool = Field(description="Whether biometric unlock is enabled")
    created_at: int = Field(
        default_factory=get_timestamp, description="Unix timestamp (seconds) when created"
    )
    updated_at: int = Field(
        default_factory=get_timestamp, description="Unix timestamp (seconds) when last updated"
    )
