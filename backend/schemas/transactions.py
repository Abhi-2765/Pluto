from pydantic import BaseModel, ConfigDict, Field

from db.models.transactions import TransactionDirection, TransactionKind


class TransactionBase(BaseModel):
    kind: TransactionKind
    direction: TransactionDirection
    amount: int = Field(gt=0)
    personal_share: int | None = Field(default=None, ge=0)
    category_id: int | None = None
    title: str = Field(min_length=1)
    note: str | None = None
    account_id: int | None = None
    to_account_id: int | None = None
    credit_card_id: int | None = None
    budget_id: int | None = None
    source_type: str = "manual"
    source_id: int | None = None
    tx_date: str = Field(min_length=1)
    metadata_json: str | None = None


class TransactionCreate(TransactionBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class TransactionUpdate(BaseModel):
    kind: TransactionKind | None = None
    direction: TransactionDirection | None = None
    amount: int | None = Field(default=None, gt=0)
    personal_share: int | None = Field(default=None, ge=0)
    category_id: int | None = None
    title: str | None = Field(default=None, min_length=1)
    note: str | None = None
    account_id: int | None = None
    to_account_id: int | None = None
    credit_card_id: int | None = None
    budget_id: int | None = None
    source_type: str | None = None
    source_id: int | None = None
    tx_date: str | None = Field(default=None, min_length=1)
    metadata_json: str | None = None


class TransactionResponse(TransactionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
