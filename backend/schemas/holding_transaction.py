from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from db.models.holding_transaction import TxType


class HoldingTransactionBase(BaseModel):
    holding_id: int
    tx_type: TxType
    amount: int = Field(gt=0)
    account_id: int
    tx_date: date
    note: str = ""


class HoldingTransactionCreate(HoldingTransactionBase):
    public_id: str = Field(min_length=1)


class HoldingTransactionUpdate(BaseModel):
    tx_type: TxType | None = None
    amount: int | None = Field(default=None, gt=0)
    account_id: int | None = None
    tx_date: date | None = None
    note: str | None = None


class HoldingTransactionResponse(HoldingTransactionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    created_at: int
    updated_at: int
