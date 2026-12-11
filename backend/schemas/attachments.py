from pydantic import BaseModel, ConfigDict, Field


class AttachmentBase(BaseModel):
    transaction_id: int | None = None
    group_expense_id: int | None = None
    file_name: str = Field(min_length=1)
    local_uri: str = Field(min_length=1)
    mime_type: str | None = None


class AttachmentCreate(AttachmentBase):
    public_id: str = Field(min_length=1)
    user_id: str = Field(min_length=1)


class AttachmentResponse(AttachmentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    public_id: str
    user_id: int
    created_at: int
