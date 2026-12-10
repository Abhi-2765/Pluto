from enum import StrEnum

from sqlalchemy import CheckConstraint, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class CategoryType(StrEnum):
    EXPENSE = "Expense"
    INCOME = "Income"
    TRANSFER = "Transfer"
    LENDING = "Lending"
    INVESTMENT = "Investment"


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    type: Mapped[CategoryType] = mapped_column(
        Text,
        CheckConstraint(
            "type IN ('Expense', 'Income', 'Transfer', 'Lending', 'Investment')",
            name="category_type_check",
        ),
        nullable=False,
    )
    emoji: Mapped[str] = mapped_column(Text, nullable=False)
    color: Mapped[str] = mapped_column(Text, nullable=False)
    group_name: Mapped[str | None] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(nullable=False, default=0)
    is_archived: Mapped[int] = mapped_column(
        CheckConstraint("is_archived IN (0, 1)", name="is_archived_check"),
        nullable=False,
        default=0,
    )
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
