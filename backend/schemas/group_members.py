from pydantic import BaseModel, ConfigDict, Field


class GroupMemberBase(BaseModel):
    group_id: int
    user_id: str = Field(min_length=1)


class GroupMemberCreate(GroupMemberBase):
    pass


class GroupMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    group_id: int
    user_id: int
