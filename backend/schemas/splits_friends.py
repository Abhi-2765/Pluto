from pydantic import BaseModel, ConfigDict, Field

from db.models.splits_friends import PaidBy


class SplitFriendBase(BaseModel):
    friend_id: int
    category_id: int | None = None
    title: str = Field(min_length=1)
    paid_by: PaidBy
    amount: int = Field(gt=0)
    user_share_pct: float = Field(default=50.0, ge=0, le=100)
    settled: bool = False
    account_id: int | None = None
    tx_date: str = Field(min_length=1)
    note: str | None = None


class SplitFriendCreate(SplitFriendBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class SplitFriendUpdate(BaseModel):
    category_id: int | None = None
    title: str | None = Field(default=None, min_length=1)
    paid_by: PaidBy | None = None
    amount: int | None = Field(default=None, gt=0)
    user_share_pct: float | None = Field(default=None, ge=0, le=100)
    settled: bool | None = None
    account_id: int | None = None
    tx_date: str | None = Field(default=None, min_length=1)
    note: str | None = None


class SplitFriendResponse(SplitFriendBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
