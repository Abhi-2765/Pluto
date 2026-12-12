from pydantic import BaseModel, ConfigDict, Field


class LoanPaymentBase(BaseModel):
    loan_id: int = Field(description="ID of the parent loan")
    account_id: int | None = Field(
        default=None, description="Optional ID of the bank account used for payment"
    )
    amount: int = Field(gt=0, description="Payment amount in minor units")
    paid_date: str = Field(min_length=1, description="Date of payment (ISO-8601 string)")
    note: str | None = Field(default=None, description="Optional payment note")


class LoanPaymentCreate(LoanPaymentBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")


class LoanPaymentUpdate(BaseModel):
    account_id: int | None = Field(default=None, description="Optional ID of the bank account used for payment")
    amount: int | None = Field(default=None, gt=0, description="Payment amount in minor units")
    paid_date: str | None = Field(default=None, min_length=1, description="Date of payment (ISO-8601 string)")
    note: str | None = Field(default=None, description="Optional payment note")


class LoanPaymentResponse(LoanPaymentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
