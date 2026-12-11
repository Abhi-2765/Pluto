from pydantic import BaseModel, ConfigDict, Field


class GroupExpenseBase(BaseModel):
    group_id: int
    category_id: int | None = None
    title: str = Field(min_length=1)
    paid_by_user_id: int | None = None
    total_paid: int = Field(gt=0)
    split_json: str = Field(min_length=1)
    tx_date: str = Field(min_length=1)
    note: str | None = None


class GroupExpenseCreate(GroupExpenseBase):
    public_id: str = Field(min_length=1)


class GroupExpenseUpdate(BaseModel):
    category_id: int | None = None
    title: str | None = Field(default=None, min_length=1)
    paid_by_user_id: int | None = None
    total_paid: int | None = Field(default=None, gt=0)
    split_json: str | None = Field(default=None, min_length=1)
    tx_date: str | None = Field(default=None, min_length=1)
    note: str | None = None


class GroupExpenseResponse(GroupExpenseBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    created_at: int
    updated_at: int
