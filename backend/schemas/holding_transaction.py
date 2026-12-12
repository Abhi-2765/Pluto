from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from db.models.holding_transaction import TxType


class HoldingTransactionBase(BaseModel):
    holding_id: int = Field(description="ID of the parent investment holding")
    tx_type: TxType = Field(description="Transaction type (Buy, Sell, SIP)")
    amount: int = Field(gt=0, description="Transaction amount in minor units")
    account_id: int = Field(description="ID of the bank account used")
    tx_date: date = Field(description="Date of the holding transaction")
    note: str = Field(default="", description="Optional transaction note")


class HoldingTransactionCreate(HoldingTransactionBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")


class HoldingTransactionUpdate(BaseModel):
    tx_type: TxType | None = Field(default=None, description="Transaction type (Buy, Sell, SIP)")
    amount: int | None = Field(default=None, gt=0, description="Transaction amount in minor units")
    account_id: int | None = Field(default=None, description="ID of the bank account used")
    tx_date: date | None = Field(default=None, description="Date of the holding transaction")
    note: str | None = Field(default=None, description="Optional transaction note")


class HoldingTransactionResponse(HoldingTransactionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
