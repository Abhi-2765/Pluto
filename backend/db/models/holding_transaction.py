from datetime import date
from enum import StrEnum

from sqlalchemy import Text, ForeignKey, Enum as SQLEnum, CheckConstraint, Date
from sqlalchemy.orm import Mapped, mapped_column
from db.session import Base

class TxType(StrEnum):
    BUY = "Buy"
    SELL = "Sell"
    SIP = "SIP"

class HoldingTransaction(Base):
    __tablename__ = "holding_transaction"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    holding_id: Mapped[int] = mapped_column(ForeignKey("holdings.id", ondelete="CASCADE"))
    tx_type: Mapped[TxType] = mapped_column(SQLEnum(TxType), nullable=False)
    amount: Mapped[int] = mapped_column(CheckConstraint("amount > 0", name="positive_amount_constraint"), nullable=False)
    account_id: Mapped[int] = mapped_column(ForeignKey("bank_accounts.id", ondelete="CASCADE"), nullable=False)
    tx_date: Mapped[date] = mapped_column(Date, nullable=False)
    note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)