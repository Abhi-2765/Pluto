from pydantic import BaseModel, ConfigDict, Field

from db.models.holdings import HoldingCategory, SipFrequency, SipStatus


class HoldingBase(BaseModel):
    name: str = Field(min_length=1)
    category: HoldingCategory
    invested: int = Field(default=0, ge=0)
    is_sip: bool = False
    sip_amount: int | None = Field(default=None, gt=0)
    sip_status: SipStatus | None = None
    sip_frequency: SipFrequency | None = None
    next_sip_date: str | None = None
    is_archived: bool = False


class HoldingCreate(HoldingBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class HoldingUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    category: HoldingCategory | None = None
    invested: int | None = Field(default=None, ge=0)
    is_sip: bool | None = None
    sip_amount: int | None = Field(default=None, gt=0)
    sip_status: SipStatus | None = None
    sip_frequency: SipFrequency | None = None
    next_sip_date: str | None = None
    is_archived: bool | None = None


class HoldingResponse(HoldingBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
