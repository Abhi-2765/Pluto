from pydantic import BaseModel, ConfigDict, Field

from db.models.loans import LoanFrequency


class LoanBase(BaseModel):
    linked_account_id: int | None = Field(
        default=None, description="Optional linked bank account ID for repayments"
    )
    name: str = Field(min_length=1, description="Display name of the loan")
    outstanding: int = Field(default=0, ge=0, description="Remaining principal in minor units")
    emi_amount: int = Field(gt=0, description="Installment (EMI) amount in minor units")
    interest_rate_bps: int = Field(
        default=0, description="Interest rate in basis points (e.g. 850 = 8.50%)"
    )
    interest_period: LoanFrequency = Field(description="Interest compounding/calculation period")
    repayment_frequency: LoanFrequency = Field(description="Installment repayment frequency")
    due_day: int = Field(ge=1, le=31, description="Day of month payment is due (1-31)")
    paid_installments: int = Field(default=0, ge=0, description="Number of installments already paid")
    total_installments: int = Field(gt=0, description="Total number of scheduled installments")
    is_current_period_paid: bool = Field(
        default=False, description="Whether the current period's installment is paid"
    )
    is_archived: bool = Field(default=False, description="Whether the loan is archived")


class LoanCreate(LoanBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class LoanUpdate(BaseModel):
    linked_account_id: int | None = Field(default=None, description="Optional linked bank account ID for repayments")
    name: str | None = Field(default=None, min_length=1, description="Display name of the loan")
    outstanding: int | None = Field(default=None, ge=0, description="Remaining principal in minor units")
    emi_amount: int | None = Field(default=None, gt=0, description="Installment (EMI) amount in minor units")
    interest_rate_bps: int | None = Field(default=None, description="Interest rate in basis points (e.g. 850 = 8.50%)")
    interest_period: LoanFrequency | None = Field(default=None, description="Interest compounding/calculation period")
    repayment_frequency: LoanFrequency | None = Field(
        default=None, description="Installment repayment frequency"
    )
    due_day: int | None = Field(default=None, ge=1, le=31, description="Day of month payment is due (1-31)")
    paid_installments: int | None = Field(default=None, ge=0, description="Number of installments already paid")
    total_installments: int | None = Field(default=None, gt=0, description="Total number of scheduled installments")
    is_current_period_paid: bool | None = Field(
        default=None, description="Whether the current period's installment is paid"
    )
    is_archived: bool | None = Field(default=None, description="Whether the loan is archived")


class LoanResponse(LoanBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
