from pydantic import BaseModel, ConfigDict, Field

from db.models.transactions import TransactionDirection, TransactionKind


class TransactionBase(BaseModel):
    kind: TransactionKind = Field(
        description="Transaction kind (expense, income, investment, transfer, lending)"
    )
    direction: TransactionDirection = Field(
        description="Cashflow direction (outflow, inflow, transfer)"
    )
    amount: int = Field(gt=0, description="Transaction amount in minor units")
    personal_share: int | None = Field(
        default=None, ge=0, description="User's personal share for split transactions"
    )
    category_id: int | None = Field(default=None, description="Optional category ID")
    title: str = Field(min_length=1, description="Short title/merchant of the transaction")
    note: str | None = Field(default=None, description="Optional transaction note")
    account_id: int | None = Field(default=None, description="Source/primary bank account ID")
    to_account_id: int | None = Field(
        default=None, description="Destination bank account ID for transfers"
    )
    credit_card_id: int | None = Field(default=None, description="Linked credit card ID")
    budget_id: int | None = Field(default=None, description="Linked budget ID")
    source_type: str = Field(default="manual", description="Origin of record (e.g. manual, import)")
    source_id: int | None = Field(default=None, description="Optional ID in the source entity")
    tx_date: str = Field(min_length=1, description="Transaction date (ISO-8601 string)")
    metadata_json: str | None = Field(default=None, description="Optional JSON metadata payload")


class TransactionCreate(TransactionBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class TransactionUpdate(BaseModel):
    kind: TransactionKind | None = Field(default=None, description="Transaction kind (expense, income, investment, transfer, lending)")
    direction: TransactionDirection | None = Field(
        default=None, description="Cashflow direction (outflow, inflow, transfer)"
    )
    amount: int | None = Field(default=None, gt=0, description="Transaction amount in minor units")
    personal_share: int | None = Field(default=None, ge=0, description="User's personal share for split transactions")
    category_id: int | None = Field(default=None, description="Optional category ID")
    title: str | None = Field(default=None, min_length=1, description="Short title/merchant of the transaction")
    note: str | None = Field(default=None, description="Optional transaction note")
    account_id: int | None = Field(default=None, description="Source/primary bank account ID")
    to_account_id: int | None = Field(
        default=None, description="Destination bank account ID for transfers"
    )
    credit_card_id: int | None = Field(default=None, description="Linked credit card ID")
    budget_id: int | None = Field(default=None, description="Linked budget ID")
    source_type: str | None = Field(default=None, description="Origin of record (e.g. manual, import)")
    source_id: int | None = Field(default=None, description="Optional ID in the source entity")
    tx_date: str | None = Field(default=None, min_length=1, description="Transaction date (ISO-8601 string)")
    metadata_json: str | None = Field(default=None, description="Optional JSON metadata payload")


class TransactionResponse(TransactionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
