from pydantic import BaseModel, ConfigDict, Field, model_validator


class FriendBase(BaseModel):
    friend_id: int | None = None
    name: str | None = None
    is_archived: bool = False

    @model_validator(mode="after")
    def validate_friend_identity(self) -> "FriendBase":
        if self.friend_id is None and (self.name is None or not self.name.strip()):
            raise ValueError("Either friend_id or a non-empty name is required")
        return self


class FriendCreate(FriendBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class FriendUpdate(BaseModel):
    friend_id: int | None = None
    name: str | None = None
    is_archived: bool | None = None


class FriendResponse(FriendBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
    updated_at: int
