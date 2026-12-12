from pydantic import BaseModel, ConfigDict, Field, model_validator


class FriendBase(BaseModel):
    friend_id: int | None = Field(
        default=None, description="Linked registered user ID if the friend is a Pluto user"
    )
    name: str | None = Field(
        default=None, description="Display name for the friend (required if friend_id is null)"
    )
    is_archived: bool = Field(default=False, description="Whether the friend entry is archived")

    @model_validator(mode="after")
    def validate_friend_identity(self) -> "FriendBase":
        if self.friend_id is None and (self.name is None or not self.name.strip()):
            raise ValueError("Either friend_id or a non-empty name is required")
        return self


class FriendCreate(FriendBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class FriendUpdate(BaseModel):
    friend_id: int | None = Field(default=None, description="Linked registered user ID if the friend is a Pluto user")
    name: str | None = Field(default=None, description="Display name for the friend (required if friend_id is null)")
    is_archived: bool | None = Field(default=None, description="Whether the friend entry is archived")


class FriendResponse(FriendBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
    updated_at: int = Field(description="Unix timestamp (seconds) when last updated")
