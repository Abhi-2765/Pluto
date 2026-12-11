from pydantic import BaseModel, ConfigDict, Field


class LoanPaymentBase(BaseModel):
    loan_id: int
    account_id: int | None = None
    amount: int = Field(gt=0)
    paid_date: str = Field(min_length=1)
    note: str | None = None


class LoanPaymentCreate(LoanPaymentBase):
    public_id: str = Field(min_length=1)


class LoanPaymentUpdate(BaseModel):
    account_id: int | None = None
    amount: int | None = Field(default=None, gt=0)
    paid_date: str | None = Field(default=None, min_length=1)
    note: str | None = None


class LoanPaymentResponse(LoanPaymentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    created_at: int
