from pydantic import BaseModel, ConfigDict, Field

from db.models.splits_friends import PaidBy


class SplitFriendBase(BaseModel):
    friend_id: int = Field(description="ID of the friend record in friends table")
    category_id: int | None = Field(default=None, description="Optional category ID")
    title: str = Field(min_length=1, description="Short title/description of the split")
    paid_by: PaidBy = Field(description="Who paid the bill (user or friend)")
    amount: int = Field(gt=0, description="Total split amount in minor units")
    user_share_pct: float = Field(
        default=50.0, ge=0, le=100, description="User's share percentage (0-100)"
    )
    settled: bool = Field(default=False, description="Whether the split has been settled")
    account_id: int | None = Field(default=None, description="Optional bank account ID")
    tx_date: str = Field(min_length=1, description="Split transaction date (ISO-8601 string)")
    note: str | None = Field(default=None, description="Optional split note")


class SplitFriendCreate(SplitFriendBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class SplitFriendUpdate(BaseModel):
    category_id: int | None = Field(default=None, description="Optional category ID")
    title: str | None = Field(default=None, min_length=1, description="Short title/description of the split")
    paid_by: PaidBy | None = Field(default=None, description="Who paid the bill (user or friend)")
    amount: int | None = Field(default=None, gt=0, description="Total split amount in minor units")
    user_share_pct: float | None = Field(
        default=None, ge=0, le=100, description="User's share percentage (0-100)"
    )
    settled: bool | None = Field(default=None, description="Whether the split has been settled")
    account_id: int | None = Field(default=None, description="Optional bank account ID")
    tx_date: str | None = Field(default=None, min_length=1, description="Split transaction date (ISO-8601 string)")
    note: str | None = Field(default=None, description="Optional split note")


class SplitFriendResponse(SplitFriendBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
