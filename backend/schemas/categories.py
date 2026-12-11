from pydantic import BaseModel, ConfigDict, Field

from db.models.categories import CategoryType


class CategoryBase(BaseModel):
    name: str = Field(min_length=1)
    type: CategoryType = CategoryType.EXPENSE
    emoji: str = Field(min_length=1)
    color: str = Field(min_length=1)
    group_name: str | None = None
    sort_order: int = 0
    is_archived: bool = False


class CategoryCreate(CategoryBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    type: CategoryType | None = None
    emoji: str | None = Field(default=None, min_length=1)
    color: str | None = Field(default=None, min_length=1)
    group_name: str | None = None
    sort_order: int | None = None
    is_archived: bool | None = None


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
