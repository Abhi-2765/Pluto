from sqlalchemy import CheckConstraint, ForeignKey, Index, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class Friend(Base):
    __tablename__ = "friends"
    __table_args__ = (
        CheckConstraint(
            "friend_id IS NOT NULL OR (name IS NOT NULL AND length(trim(name)) > 0)",
            name="friend_identity_check",
        ),
        Index(
            "idx_friends_user",
            "user_id",
            sqlite_where=text("is_archived = 0"),
        ),
        Index(
            "idx_friends_linked_user",
            "user_id",
            "friend_id",
            unique=True,
            sqlite_where=text("friend_id IS NOT NULL"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    friend_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    name: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_archived: Mapped[bool] = mapped_column(nullable=False, default=False)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
