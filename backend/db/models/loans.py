from enum import StrEnum

from sqlalchemy import CheckConstraint, Enum as SQLEnum, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class LoanFrequency(StrEnum):
    WEEKLY = "Weekly"
    MONTHLY = "Monthly"
    QUARTERLY = "Quarterly"
    HALF_YEARLY = "Half-Yearly"
    YEARLY = "Yearly"


class Loan(Base):
    __tablename__ = "loans"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    linked_account_id: Mapped[int | None] = mapped_column(
        ForeignKey("bank_accounts.id", ondelete="SET NULL"), nullable=True
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    outstanding: Mapped[int] = mapped_column(
        CheckConstraint("outstanding >= 0", name="non_negative_loan_outstanding"),
        nullable=False,
        default=0,
    )
    emi_amount: Mapped[int] = mapped_column(
        CheckConstraint("emi_amount > 0", name="positive_emi_amount"),
        nullable=False,
    )
    interest_rate_bps: Mapped[int] = mapped_column(nullable=False, default=0)
    interest_period: Mapped[LoanFrequency] = mapped_column(
        SQLEnum(LoanFrequency), nullable=False
    )
    repayment_frequency: Mapped[LoanFrequency] = mapped_column(
        SQLEnum(LoanFrequency), nullable=False
    )
    due_day: Mapped[int] = mapped_column(
        CheckConstraint("due_day BETWEEN 1 AND 31", name="loan_due_day_range"),
        nullable=False,
    )
    paid_installments: Mapped[int] = mapped_column(
        CheckConstraint("paid_installments >= 0", name="non_negative_paid_installments"),
        nullable=False,
        default=0,
    )
    total_installments: Mapped[int] = mapped_column(
        CheckConstraint("total_installments > 0", name="positive_total_installments"),
        nullable=False,
    )
    is_current_period_paid: Mapped[bool] = mapped_column(nullable=False, default=False)
    is_archived: Mapped[bool] = mapped_column(nullable=False, default=False)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
