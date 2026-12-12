from pydantic import BaseModel, ConfigDict, Field

from db.models.budgets import BudgetRecurrence


class BudgetBase(BaseModel):
    category_id: int | None = Field(default=None, description="Optional linked category ID")
    name: str = Field(min_length=1, description="Display name of the budget")
    recurrence: BudgetRecurrence = Field(description="Budget reset frequency")
    start_date: str | None = Field(default=None, description="Budget start date (ISO-8601 string)")
    end_date: str | None = Field(default=None, description="Budget end date (ISO-8601 string)")
    spent_amount: int = Field(default=0, ge=0, description="Amount spent so far in minor units")
    limit_amount: int = Field(gt=0, description="Maximum budget limit in minor units")
    rollover_enabled: bool = Field(
        default=False, description="Whether unused budget rolls over to the next period"
    )
    is_archived: bool = Field(default=False, description="Whether the budget is archived")


class BudgetCreate(BudgetBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class BudgetUpdate(BaseModel):
    category_id: int | None = Field(default=None, description="Optional linked category ID")
    name: str | None = Field(default=None, min_length=1, description="Display name of the budget")
    recurrence: BudgetRecurrence | None = Field(default=None, description="Budget reset frequency")
    start_date: str | None = Field(default=None, description="Budget start date (ISO-8601 string)")
    end_date: str | None = Field(default=None, description="Budget end date (ISO-8601 string)")
    spent_amount: int | None = Field(default=None, ge=0, description="Amount spent so far in minor units")
    limit_amount: int | None = Field(default=None, gt=0, description="Maximum budget limit in minor units")
    rollover_enabled: bool | None = Field(default=None, description="Whether unused budget rolls over to the next period")
    is_archived: bool | None = Field(default=None, description="Whether the budget is archived")


class BudgetResponse(BudgetBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
