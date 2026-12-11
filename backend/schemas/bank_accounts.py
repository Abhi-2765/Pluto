from pydantic import BaseModel, ConfigDict, Field

from db.models.bank_accounts import AccountType


class BankAccountBase(BaseModel):
    name: str = Field(min_length=1)
    kind: AccountType = AccountType.SAVINGS
    is_primary: bool = False
    balance: int = Field(default=0, ge=0)
    sort_order: int = 0
    is_archived: bool = False


class BankAccountCreate(BankAccountBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class BankAccountUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    kind: AccountType | None = None
    is_primary: bool | None = None
    balance: int | None = Field(default=None, ge=0)
    sort_order: int | None = None
    is_archived: bool | None = None


class BankAccountResponse(BankAccountBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
