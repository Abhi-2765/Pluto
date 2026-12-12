from pydantic import BaseModel, ConfigDict, Field

from db.models.bank_accounts import AccountType


class BankAccountBase(BaseModel):
    name: str = Field(min_length=1, description="Display name of the bank account")
    kind: AccountType = Field(
        default=AccountType.SAVINGS, description="Account type (savings, salary, current)"
    )
    is_primary: bool = Field(default=False, description="Whether this is the user's primary account")
    balance: int = Field(default=0, ge=0, description="Current balance in minor currency units (e.g. paise)")
    sort_order: int = Field(default=0, description="Display sort order in lists")
    is_archived: bool = Field(default=False, description="Whether the account is archived")


class BankAccountCreate(BankAccountBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class BankAccountUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, description="Display name of the bank account")
    kind: AccountType | None = Field(default=None, description="Account type (savings, salary, current)")
    is_primary: bool | None = Field(default=None, description="Whether this is the user's primary account")
    balance: int | None = Field(default=None, ge=0, description="Current balance in minor currency units (e.g. paise)")
    sort_order: int | None = Field(default=None, description="Display sort order in lists")
    is_archived: bool | None = Field(default=None, description="Whether the account is archived")


class BankAccountResponse(BankAccountBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
