from typing import Annotated

from fastapi import APIRouter, status, Depends, HTTPException
from schemas.users import UserCreate, UserResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from db.models.users import Users
from db.session import get_db

router = APIRouter(
    prefix="/users",
    tags=["users"] 
)

@router.post("/signup", status_code=status.HTTP_201_CREATED)
async def signup(user_create: UserCreate, db: Annotated[AsyncSession, Depends(get_db)]):
    # Checking if existing user
    user_search_stmt = select(Users).where(Users.public_id == user_create.public_id)
    user = await db.scalars(user_search_stmt).first()

    if user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="User already exists.")
