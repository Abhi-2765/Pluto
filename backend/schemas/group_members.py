from pydantic import BaseModel, ConfigDict, Field


class GroupMemberBase(BaseModel):
    group_id: int = Field(description="ID of the friends group")
    user_id: str = Field(min_length=1, description="Public ID of the member user")


class GroupMemberCreate(GroupMemberBase):
    pass


class GroupMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    group_id: int = Field(description="ID of the friends group")
    user_id: int = Field(description="Internal ID of the member user")
