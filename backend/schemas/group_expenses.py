from pydantic import BaseModel, ConfigDict, Field


class GroupExpenseBase(BaseModel):
    group_id: int = Field(description="ID of the friends group")
    category_id: int | None = Field(default=None, description="Optional category ID")
    title: str = Field(min_length=1, description="Short title/description of the expense")
    paid_by_user_id: int | None = Field(default=None, description="Internal ID of the paying user")
    total_paid: int = Field(gt=0, description="Total amount paid in minor units")
    split_json: str = Field(min_length=1, description="JSON-encoded split breakdown across members")
    tx_date: str = Field(min_length=1, description="Expense date (ISO-8601 string)")
    note: str | None = Field(default=None, description="Optional expense note")


class GroupExpenseCreate(GroupExpenseBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")


class GroupExpenseUpdate(BaseModel):
    category_id: int | None = Field(default=None, description="Optional category ID")
    title: str | None = Field(default=None, min_length=1, description="Short title/description of the expense")
    paid_by_user_id: int | None = Field(default=None, description="Internal ID of the paying user")
    total_paid: int | None = Field(default=None, gt=0, description="Total amount paid in minor units")
    split_json: str | None = Field(default=None, min_length=1, description="JSON-encoded split breakdown across members")
    tx_date: str | None = Field(default=None, min_length=1, description="Expense date (ISO-8601 string)")
    note: str | None = Field(default=None, description="Optional expense note")


class GroupExpenseResponse(GroupExpenseBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
