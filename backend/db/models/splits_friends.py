from enum import StrEnum

from sqlalchemy import CheckConstraint, Enum as SQLEnum, Float, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class PaidBy(StrEnum):
    USER = "user"
    FRIEND = "friend"


class SplitFriend(Base):
    __tablename__ = "splits_friends"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    friend_id: Mapped[int] = mapped_column(
        ForeignKey("friends.id", ondelete="CASCADE"), nullable=False
    )
    category_id: Mapped[int | None] = mapped_column(
        ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    paid_by: Mapped[PaidBy] = mapped_column(SQLEnum(PaidBy), nullable=False)
    amount: Mapped[int] = mapped_column(
        CheckConstraint("amount > 0", name="positive_split_amount"),
        nullable=False,
    )
    user_share_pct: Mapped[float] = mapped_column(
        Float,
        CheckConstraint(
            "user_share_pct >= 0 AND user_share_pct <= 100",
            name="valid_user_share_pct",
        ),
        nullable=False,
        default=50.0,
    )
    settled: Mapped[bool] = mapped_column(nullable=False, default=False)
    account_id: Mapped[int | None] = mapped_column(
        ForeignKey("bank_accounts.id", ondelete="SET NULL"), nullable=True
    )
    tx_date: Mapped[str] = mapped_column(Text, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
