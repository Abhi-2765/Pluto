import email

from sqlalchemy import Column, Integer, Boolean, Text
from db.session import Base


class Users(Base):
    __tablename__="users"

    id = Column(Integer, primary_key=True, index=True)
    public_id = Column(Text, nullable=False, unique=True, index=True)
    name = Column(Text, nullable=False)
    email = Column(Text, nullable=False, unique=True, index=True)
    phone = Column(Text, nullable=True, unique=True)
    biometric_enabled = Column(Boolean, default=False, nullable=False)
    pin_hash = Column(Text, nullable=True)
    created_at = Column(Integer, nullable=False)
    updated_at = Column(Integer, nullable=False)

