from pydantic import BaseModel, ConfigDict, Field


class GoalBase(BaseModel):
    linked_account_id: int | None = Field(
        default=None, description="Optional linked bank account ID"
    )
    linked_holding_id: int | None = Field(
        default=None, description="Optional linked investment holding ID"
    )
    name: str = Field(min_length=1, description="Display name of the savings goal")
    where_saving: str = Field(default="", description="Description of where funds are held")
    saved_amount: int = Field(default=0, ge=0, description="Amount saved so far in minor units")
    target_amount: int = Field(gt=0, description="Target goal amount in minor units")
    monthly_pace: int | None = Field(
        default=None, ge=0, description="Planned monthly contribution in minor units"
    )
    target_date: str = Field(min_length=1, description="Target completion date (ISO-8601 string)")
    is_archived: bool = Field(default=False, description="Whether the goal is archived")


class GoalCreate(GoalBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class GoalUpdate(BaseModel):
    linked_account_id: int | None = Field(default=None, description="Optional linked bank account ID")
    linked_holding_id: int | None = Field(default=None, description="Optional linked investment holding ID")
    name: str | None = Field(default=None, min_length=1, description="Display name of the savings goal")
    where_saving: str | None = Field(default=None, description="Description of where funds are held")
    saved_amount: int | None = Field(default=None, ge=0, description="Amount saved so far in minor units")
    target_amount: int | None = Field(default=None, gt=0, description="Target goal amount in minor units")
    monthly_pace: int | None = Field(default=None, ge=0, description="Planned monthly contribution in minor units")
    target_date: str | None = Field(default=None, min_length=1, description="Target completion date (ISO-8601 string)")
    is_archived: bool | None = Field(default=None, description="Whether the goal is archived")


class GoalResponse(GoalBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
