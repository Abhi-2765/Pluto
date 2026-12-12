from pydantic import BaseModel, ConfigDict, Field

from db.models.holdings import HoldingCategory, SipFrequency, SipStatus


class HoldingBase(BaseModel):
    name: str = Field(min_length=1, description="Display name of the investment holding")
    category: HoldingCategory = Field(description="Asset category (Mutual Funds, Stocks, ETFs, etc.)")
    invested: int = Field(default=0, ge=0, description="Total amount invested in minor units")
    is_sip: bool = Field(default=False, description="Whether this holding has a recurring SIP")
    sip_amount: int | None = Field(default=None, gt=0, description="Recurring SIP installment amount")
    sip_status: SipStatus | None = Field(default=None, description="SIP status (Active, Skipped)")
    sip_frequency: SipFrequency | None = Field(default=None, description="SIP recurrence frequency")
    next_sip_date: str | None = Field(default=None, description="Next scheduled SIP date (ISO-8601 string)")
    is_archived: bool = Field(default=False, description="Whether the holding is archived")


class HoldingCreate(HoldingBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class HoldingUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, description="Display name of the investment holding")
    category: HoldingCategory | None = Field(default=None, description="Asset category (Mutual Funds, Stocks, ETFs, etc.)")
    invested: int | None = Field(default=None, ge=0, description="Total amount invested in minor units")
    is_sip: bool | None = Field(default=None, description="Whether this holding has a recurring SIP")
    sip_amount: int | None = Field(default=None, gt=0, description="Recurring SIP installment amount")
    sip_status: SipStatus | None = Field(default=None, description="SIP status (Active, Skipped)")
    sip_frequency: SipFrequency | None = Field(default=None, description="SIP recurrence frequency")
    next_sip_date: str | None = Field(default=None, description="Next scheduled SIP date (ISO-8601 string)")
    is_archived: bool | None = Field(default=None, description="Whether the holding is archived")


class HoldingResponse(HoldingBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
