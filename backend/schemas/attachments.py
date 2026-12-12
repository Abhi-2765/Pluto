from pydantic import BaseModel, ConfigDict, Field


class AttachmentBase(BaseModel):
    transaction_id: int | None = Field(
        default=None, description="ID of the linked transaction, if attached to one"
    )
    group_expense_id: int | None = Field(
        default=None, description="ID of the linked group expense, if attached to one"
    )
    file_name: str = Field(min_length=1, description="Original filename of the attachment")
    local_uri: str = Field(min_length=1, description="Local storage URI or path of the file")
    mime_type: str | None = Field(default=None, description="MIME type of the file (e.g. image/png)")


class AttachmentCreate(AttachmentBase):
    public_id: str = Field(min_length=1, description="Client-visible unique public identifier")
    user_id: str = Field(min_length=1, description="Public ID of the owning user")


class AttachmentResponse(AttachmentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Internal primary key")
    public_id: str = Field(description="Client-visible unique public identifier")
    user_id: int = Field(description="Internal ID of the owning user")
    created_at: int = Field(description="Unix timestamp (seconds) when created")
