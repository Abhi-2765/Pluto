from pydantic import BaseModel, ConfigDict, Field

from db.models.categories import CategoryType


class CategoryBase(BaseModel):
    name: str = Field(min_length=1, description="Display name of the category")
    type: CategoryType = Field(
        default=CategoryType.EXPENSE,
        description="Category type (Expense, Income, Transfer, Lending, Investment)",
    )
    emoji: str = Field(min_length=1, description="Emoji icon representing the category")
    color: str = Field(min_length=1, description="Hex color code or token for the category")
    group_name: str | None = Field(default=None, description="Optional grouping label")
    sort_order: int = Field(default=0, description="Display sort order in lists")
    is_archived: bool = Field(default=False, description="Whether the category is archived")


class CategoryCreate(CategoryBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, description="Display name of the category")
    type: CategoryType | None = Field(default=None, description="Category type (Expense, Income, Transfer, Lending, Investment)")
    emoji: str | None = Field(default=None, min_length=1, description="Emoji icon representing the category")
    color: str | None = Field(default=None, min_length=1, description="Hex color code or token for the category")
    group_name: str | None = Field(default=None, description="Optional grouping label")
    sort_order: int | None = Field(default=None, description="Display sort order in lists")
    is_archived: bool | None = Field(default=None, description="Whether the category is archived")


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
