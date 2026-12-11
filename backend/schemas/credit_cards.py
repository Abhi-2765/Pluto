from pydantic import BaseModel, ConfigDict, Field, model_validator

from db.models.credit_cards import CardNetwork


class CreditCardBase(BaseModel):
    linked_account_id: int
    name: str = Field(min_length=1)
    network: CardNetwork = CardNetwork.OTHER
    outstanding: int = Field(default=0, ge=0)
    credit_limit: int = Field(gt=0)
    billing_day: int = Field(ge=1, le=31)
    due_day: int = Field(ge=1, le=31)
    is_archived: bool = False

    @model_validator(mode="after")
    def validate_outstanding_within_limit(self) -> "CreditCardBase":
        if self.outstanding > self.credit_limit:
            raise ValueError("outstanding cannot exceed credit_limit")
        return self


class CreditCardCreate(CreditCardBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class CreditCardUpdate(BaseModel):
    linked_account_id: int | None = None
    name: str | None = Field(default=None, min_length=1)
    network: CardNetwork | None = None
    outstanding: int | None = Field(default=None, ge=0)
    credit_limit: int | None = Field(default=None, gt=0)
    billing_day: int | None = Field(default=None, ge=1, le=31)
    due_day: int | None = Field(default=None, ge=1, le=31)
    is_archived: bool | None = None


class CreditCardResponse(CreditCardBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
