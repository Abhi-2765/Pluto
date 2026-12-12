from pydantic import BaseModel, ConfigDict, Field


class FriendsGroupBase(BaseModel):
    name: str = Field(min_length=1, description="Display name of the friends group")
    initials: str = Field(min_length=1, description="Short initials/monogram for the group avatar")
    is_archived: bool = Field(default=False, description="Whether the group is archived")


class FriendsGroupCreate(FriendsGroupBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")


class FriendsGroupUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, description="Display name of the friends group")
    initials: str | None = Field(default=None, min_length=1, description="Short initials/monogram for the group avatar")
    is_archived: bool | None = Field(default=None, description="Whether the group is archived")


class FriendsGroupResponse(FriendsGroupBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
