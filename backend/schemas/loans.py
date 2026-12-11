from pydantic import BaseModel, ConfigDict, Field

from db.models.loans import LoanFrequency


class LoanBase(BaseModel):
    linked_account_id: int | None = None
    name: str = Field(min_length=1)
    outstanding: int = Field(default=0, ge=0)
    emi_amount: int = Field(gt=0)
    interest_rate_bps: int = 0
    interest_period: LoanFrequency
    repayment_frequency: LoanFrequency
    due_day: int = Field(ge=1, le=31)
    paid_installments: int = Field(default=0, ge=0)
    total_installments: int = Field(gt=0)
    is_current_period_paid: bool = False
    is_archived: bool = False


class LoanCreate(LoanBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class LoanUpdate(BaseModel):
    linked_account_id: int | None = None
    name: str | None = Field(default=None, min_length=1)
    outstanding: int | None = Field(default=None, ge=0)
    emi_amount: int | None = Field(default=None, gt=0)
    interest_rate_bps: int | None = None
    interest_period: LoanFrequency | None = None
    repayment_frequency: LoanFrequency | None = None
    due_day: int | None = Field(default=None, ge=1, le=31)
    paid_installments: int | None = Field(default=None, ge=0)
    total_installments: int | None = Field(default=None, gt=0)
    is_current_period_paid: bool | None = None
    is_archived: bool | None = None


class LoanResponse(LoanBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
