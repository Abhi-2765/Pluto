from pydantic import BaseModel, ConfigDict, Field, model_validator

from db.models.credit_cards import CardNetwork


class CreditCardBase(BaseModel):
    linked_account_id: int = Field(description="ID of the bank account used to pay this card")
    name: str = Field(min_length=1, description="Display name of the credit card")
    network: CardNetwork = Field(default=CardNetwork.OTHER, description="Card network (visa, mastercard, etc.)")
    outstanding: int = Field(default=0, ge=0, description="Current outstanding balance in minor units")
    credit_limit: int = Field(gt=0, description="Total credit limit in minor units")
    billing_day: int = Field(ge=1, le=31, description="Day of month the billing cycle closes (1-31)")
    due_day: int = Field(ge=1, le=31, description="Day of month payment is due (1-31)")
    is_archived: bool = Field(default=False, description="Whether the credit card is archived")

    @model_validator(mode="after")
    def validate_outstanding_within_limit(self) -> "CreditCardBase":
        if self.outstanding > self.credit_limit:
            raise ValueError("outstanding cannot exceed credit_limit")
        return self


class CreditCardCreate(CreditCardBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class CreditCardUpdate(BaseModel):
    linked_account_id: int | None = Field(default=None, description="ID of the bank account used to pay this card")
    name: str | None = Field(default=None, min_length=1, description="Display name of the credit card")
    network: CardNetwork | None = Field(default=None, description="Card network (visa, mastercard, etc.)")
    outstanding: int | None = Field(default=None, ge=0, description="Current outstanding balance in minor units")
    credit_limit: int | None = Field(default=None, gt=0, description="Total credit limit in minor units")
    billing_day: int | None = Field(default=None, ge=1, le=31, description="Day of month the billing cycle closes (1-31)")
    due_day: int | None = Field(default=None, ge=1, le=31, description="Day of month payment is due (1-31)")
    is_archived: bool | None = Field(default=None, description="Whether the credit card is archived")


class CreditCardResponse(CreditCardBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
