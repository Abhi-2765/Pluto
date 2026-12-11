from sqlalchemy import CheckConstraint, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class Goal(Base):
    __tablename__ = "goals"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    linked_account_id: Mapped[int | None] = mapped_column(
        ForeignKey("bank_accounts.id", ondelete="SET NULL"), nullable=True
    )
    linked_holding_id: Mapped[int | None] = mapped_column(
        ForeignKey("holdings.id", ondelete="SET NULL"), nullable=True
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    where_saving: Mapped[str] = mapped_column(Text, nullable=False, default="")
    saved_amount: Mapped[int] = mapped_column(
        CheckConstraint("saved_amount >= 0", name="non_negative_saved_amount"),
        nullable=False,
        default=0,
    )
    target_amount: Mapped[int] = mapped_column(
        CheckConstraint("target_amount > 0", name="positive_target_amount"),
        nullable=False,
    )
    monthly_pace: Mapped[int | None] = mapped_column(
        CheckConstraint("monthly_pace >= 0", name="non_negative_monthly_pace"),
        nullable=True,
    )
    target_date: Mapped[str] = mapped_column(Text, nullable=False)
    is_archived: Mapped[bool] = mapped_column(nullable=False, default=False)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
