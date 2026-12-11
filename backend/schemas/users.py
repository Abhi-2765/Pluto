from pydantic import BaseModel, ConfigDict, EmailStr, Field

from helpers.timestamp import get_timestamp


class User(BaseModel):
    public_id: str = Field(min_length=9, max_length=9)
    name: str = Field(min_length=6, max_length=20, pattern=r"^[a-zA-Z]+$", frozen=True)
    email: EmailStr
    phone: str | None = Field(default=None, pattern=r"^\d{10}$", min_length=10, max_length=10)


class UserCreate(User):
    biometric_enabled: bool
    pin: str | None = Field(default=None, min_length=4, max_length=4, pattern=r"^\d+$")
    created_at: int = Field(default_factory=get_timestamp)
    updated_at: int = Field(default_factory=get_timestamp)


class UserUpdate(BaseModel):
    email: EmailStr | None = None
    phone: str | None = Field(default=None, pattern=r"^\d{10}$", min_length=10, max_length=10)
    biometric_enabled: bool | None = None
    pin: str | None = Field(default=None, min_length=4, max_length=4, pattern=r"^\d+$")
    updated_at: int = Field(default_factory=get_timestamp)


class UserResponse(User):
    model_config = ConfigDict(from_attributes=True)

    biometric_enabled: bool
    created_at: int = Field(default_factory=get_timestamp)
    updated_at: int = Field(default_factory=get_timestamp)
