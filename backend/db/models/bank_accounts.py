from enum import StrEnum
from db.session import Base
from sqlalchemy import ForeignKey, Text, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column


class AccountType(StrEnum):
    SAVINGS = "savings"
    SALARY = "salary"
    CURRENT = "current"


class BankAccount(Base):
    __tablename__ = "bank_accounts"

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    kind: Mapped[AccountType] = mapped_column(SQLEnum(AccountType), nullable=False, default=AccountType.SAVINGS)
    is_primary: Mapped[bool] = mapped_column(nullable=False, default=False)
    balance: Mapped[int] = mapped_column(nullable=False, default=0)
    sort_order: Mapped[int] = mapped_column(nullable=False, default=0)
    is_archived: Mapped[bool] = mapped_column(nullable=False, default=False)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)