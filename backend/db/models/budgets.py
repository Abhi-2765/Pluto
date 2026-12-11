from enum import StrEnum

from sqlalchemy import CheckConstraint, Enum as SQLEnum, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class BudgetRecurrence(StrEnum):
    ONE_TIME = "One-time"
    WEEKLY = "Weekly"
    MONTHLY = "Monthly"
    QUARTERLY = "Quarterly"
    YEARLY = "Yearly"


class Budget(Base):
    __tablename__ = "budgets"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    category_id: Mapped[int | None] = mapped_column(
        ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    recurrence: Mapped[BudgetRecurrence] = mapped_column(
        SQLEnum(BudgetRecurrence), nullable=False
    )
    start_date: Mapped[str | None] = mapped_column(Text, nullable=True)
    end_date: Mapped[str | None] = mapped_column(Text, nullable=True)
    spent_amount: Mapped[int] = mapped_column(
        CheckConstraint("spent_amount >= 0", name="non_negative_spent_amount"),
        nullable=False,
        default=0,
    )
    limit_amount: Mapped[int] = mapped_column(
        CheckConstraint("limit_amount > 0", name="positive_limit_amount"),
        nullable=False,
    )
    rollover_enabled: Mapped[bool] = mapped_column(nullable=False, default=False)
    is_archived: Mapped[bool] = mapped_column(nullable=False, default=False)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
