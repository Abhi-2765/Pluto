from pydantic import BaseModel, ConfigDict, Field


class FriendsGroupBase(BaseModel):
    name: str = Field(min_length=1)
    initials: str = Field(min_length=1)
    is_archived: bool = False


class FriendsGroupCreate(FriendsGroupBase):
    public_id: str = Field(min_length=1)


class FriendsGroupUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    initials: str | None = Field(default=None, min_length=1)
    is_archived: bool | None = None


class FriendsGroupResponse(FriendsGroupBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    created_at: int
    updated_at: int
