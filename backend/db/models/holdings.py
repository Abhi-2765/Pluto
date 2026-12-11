from enum import StrEnum

from sqlalchemy import CheckConstraint, Enum as SQLEnum, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from db.session import Base


class HoldingCategory(StrEnum):
    MUTUAL_FUNDS = "Mutual Funds"
    STOCKS = "Stocks"
    ETFS = "ETFs"
    BONDS = "Bonds"
    GOLD = "Gold"
    SILVER = "Silver"
    F_AND_O = "F&O"
    COMMODITIES = "Commodities"


class SipStatus(StrEnum):
    ACTIVE = "Active"
    SKIPPED = "Skipped"


class SipFrequency(StrEnum):
    WEEKLY = "Weekly"
    MONTHLY = "Monthly"
    QUARTERLY = "Quarterly"
    YEARLY = "Yearly"


class Holding(Base):
    __tablename__ = "holdings"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[HoldingCategory] = mapped_column(
        SQLEnum(HoldingCategory), nullable=False
    )
    invested: Mapped[int] = mapped_column(
        CheckConstraint("invested >= 0", name="non_negative_invested"),
        nullable=False,
        default=0,
    )
    is_sip: Mapped[bool] = mapped_column(nullable=False, default=False)
    sip_amount: Mapped[int | None] = mapped_column(
        CheckConstraint("sip_amount > 0", name="positive_sip_amount"),
        nullable=True,
    )
    sip_status: Mapped[SipStatus | None] = mapped_column(
        SQLEnum(SipStatus), nullable=True
    )
    sip_frequency: Mapped[SipFrequency | None] = mapped_column(
        SQLEnum(SipFrequency), nullable=True
    )
    next_sip_date: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_archived: Mapped[bool] = mapped_column(nullable=False, default=False)
    created_at: Mapped[int] = mapped_column(nullable=False)
    updated_at: Mapped[int] = mapped_column(nullable=False)
