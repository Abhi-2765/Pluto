from enum import StrEnum

from sqlalchemy import CheckConstraint, Enum as SQLEnum, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class TransactionKind(StrEnum):
    EXPENSE = "expense"
    INCOME = "income"
    INVESTMENT = "investment"
    TRANSFER = "transfer"
    LENDING = "lending"


class TransactionDirection(StrEnum):
    OUTFLOW = "outflow"
    INFLOW = "inflow"
    TRANSFER = "transfer"


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    kind: Mapped[TransactionKind] = mapped_column(
        SQLEnum(TransactionKind), nullable=False
    )
    direction: Mapped[TransactionDirection] = mapped_column(
        SQLEnum(TransactionDirection), nullable=False
    )
    amount: Mapped[int] = mapped_column(
        CheckConstraint("amount > 0", name="positive_tx_amount"),
        nullable=False,
    )
    personal_share: Mapped[int | None] = mapped_column(
        CheckConstraint("personal_share >= 0", name="non_negative_personal_share"),
        nullable=True,
    )
    category_id: Mapped[int | None] = mapped_column(
        ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    account_id: Mapped[int | None] = mapped_column(
        ForeignKey("bank_accounts.id", ondelete="SET NULL"), nullable=True
    )
    to_account_id: Mapped[int | None] = mapped_column(
        ForeignKey("bank_accounts.id", ondelete="SET NULL"), nullable=True
    )
    credit_card_id: Mapped[int | None] = mapped_column(
        ForeignKey("credit_cards.id", ondelete="SET NULL"), nullable=True
    )
    budget_id: Mapped[int | None] = mapped_column(
        ForeignKey("budgets.id", ondelete="SET NULL"), nullable=True
    )
    source_type: Mapped[str] = mapped_column(Text, nullable=False, default="manual")
    source_id: Mapped[int | None] = mapped_column(nullable=True)
    tx_date: Mapped[str] = mapped_column(Text, nullable=False)
    metadata_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
