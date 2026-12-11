from pydantic import BaseModel, ConfigDict, Field


class GoalBase(BaseModel):
    linked_account_id: int | None = None
    linked_holding_id: int | None = None
    name: str = Field(min_length=1)
    where_saving: str = ""
    saved_amount: int = Field(default=0, ge=0)
    target_amount: int = Field(gt=0)
    monthly_pace: int | None = Field(default=None, ge=0)
    target_date: str = Field(min_length=1)
    is_archived: bool = False


class GoalCreate(GoalBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class GoalUpdate(BaseModel):
    linked_account_id: int | None = None
    linked_holding_id: int | None = None
    name: str | None = Field(default=None, min_length=1)
    where_saving: str | None = None
    saved_amount: int | None = Field(default=None, ge=0)
    target_amount: int | None = Field(default=None, gt=0)
    monthly_pace: int | None = Field(default=None, ge=0)
    target_date: str | None = Field(default=None, min_length=1)
    is_archived: bool | None = None


class GoalResponse(GoalBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
