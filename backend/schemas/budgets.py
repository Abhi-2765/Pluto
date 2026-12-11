from pydantic import BaseModel, ConfigDict, Field

from db.models.budgets import BudgetRecurrence


class BudgetBase(BaseModel):
    category_id: int | None = None
    name: str = Field(min_length=1)
    recurrence: BudgetRecurrence
    start_date: str | None = None
    end_date: str | None = None
    spent_amount: int = Field(default=0, ge=0)
    limit_amount: int = Field(gt=0)
    rollover_enabled: bool = False
    is_archived: bool = False


class BudgetCreate(BudgetBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class BudgetUpdate(BaseModel):
    category_id: int | None = None
    name: str | None = Field(default=None, min_length=1)
    recurrence: BudgetRecurrence | None = None
    start_date: str | None = None
    end_date: str | None = None
    spent_amount: int | None = Field(default=None, ge=0)
    limit_amount: int | None = Field(default=None, gt=0)
    rollover_enabled: bool | None = None
    is_archived: bool | None = None


class BudgetResponse(BudgetBase):
    model_config = ConfigDict(from_attributes=True)

    public_id: str
    user_id: int
    created_at: int
    updated_at: int
