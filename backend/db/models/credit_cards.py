from enum import StrEnum

from sqlalchemy import Text, ForeignKey, CheckConstraint, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column
from db.session import Base


class CardNetwork(StrEnum):
    VISA = "visa"
    MASTERCARD = "mastercard"
    RUPAY = "rupay"
    AMEX = "amex"
    OTHER = "other"

class CreditCards(Base):
    __tablename__="credit_cards"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    linked_account_id: Mapped[int] = mapped_column(ForeignKey("bank_accounts.id"))
    name: Mapped[str] = mapped_column(Text, nullable=False)
    network: Mapped[CardNetwork] = mapped_column(SQLEnum(CardNetwork), nullable=False, default=CardNetwork.OTHER)
    outstanding: Mapped[int] = mapped_column(CheckConstraint("outstanding >= 0", name="non-negative outstanding"), nullable=False, default=0)
    credit_limit: Mapped[int] = mapped_column(CheckConstraint("credit_limit > 0", name="positive credit limit check"), nullable=False)
    billing_day: Mapped[int] = mapped_column(CheckConstraint("billing_day >= 1 AND billing_day <= 31", name="billing date constraint"), nullable=False)
    due_day: Mapped[int] = mapped_column(CheckConstraint("due_day >= 1 AND due_day <= 31", name="due date constraint"), nullable=False)
    is_archived: Mapped[bool] = mapped_column(default=False, nullable=False)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)

    __table_args__ = (
        CheckConstraint("outstanding <= credit_limit", name="limit and outstanding check"),
    )