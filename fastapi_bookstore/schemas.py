from __future__ import annotations

import re
from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Genre(str, Enum):
    FICTION = "Fiction"
    NON_FICTION = "Non-Fiction"
    SCIENCE = "Science"
    TECHNOLOGY = "Technology"
    HISTORY = "History"
    BIOGRAPHY = "Biography"
    FANTASY = "Fantasy"
    MYSTERY = "Mystery"


ISBN_PATTERN = re.compile(r"^(?:\d{9}[\dX]|\d{13})$")


class BookBase(BaseModel):
    title: str = Field(
        ...,
        min_length=1,
        max_length=200,
        description="Title of the book",
        examples=["Designing Data-Intensive Applications"],
    )
    author: str = Field(
        ...,
        min_length=1,
        max_length=120,
        description="Primary author name",
        examples=["Martin Kleppmann"],
    )
    isbn: str = Field(
        ...,
        description="ISBN-10 or ISBN-13 (hyphens allowed, normalized on save)",
        examples=["978-1449373320"],
    )
    price: float = Field(
        ...,
        gt=0,
        le=10000,
        description="Retail price in USD (must be greater than 0)",
        examples=[44.99],
    )
    published_year: int = Field(
        ...,
        ge=1450,
        le=2030,
        description="Four-digit publication year",
        examples=[2017],
    )
    genre: Genre = Field(
        ...,
        description="Book category",
        examples=[Genre.TECHNOLOGY],
    )
    stock: int = Field(
        default=0,
        ge=0,
        le=100000,
        description="Available inventory count",
        examples=[18],
    )
    description: Optional[str] = Field(
        default=None,
        max_length=1000,
        description="Optional editorial summary",
        examples=["The big ideas behind reliable, scalable, and maintainable systems."],
    )

    @field_validator("title", "author", mode="before")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        if isinstance(value, str):
            cleaned = value.strip()
            if not cleaned:
                raise ValueError("Field cannot be blank or whitespace only")
            return cleaned
        return value

    @field_validator("isbn", mode="before")
    @classmethod
    def normalize_and_validate_isbn(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("ISBN must be a string")
        normalized = value.replace("-", "").replace(" ", "").upper()
        if not ISBN_PATTERN.match(normalized):
            raise ValueError("ISBN must be a valid 10-digit or 13-digit identifier")
        return normalized

    @field_validator("price")
    @classmethod
    def round_price(cls, value: float) -> float:
        return round(float(value), 2)


class BookCreate(BookBase):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "title": "Clean Architecture",
                "author": "Robert C. Martin",
                "isbn": "978-0134494166",
                "price": 38.50,
                "published_year": 2017,
                "genre": "Technology",
                "stock": 14,
                "description": "A craftsman's guide to software structure and design.",
            }
        }
    )


class BookUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    author: Optional[str] = Field(default=None, min_length=1, max_length=120)
    isbn: Optional[str] = Field(default=None)
    price: Optional[float] = Field(default=None, gt=0, le=10000)
    published_year: Optional[int] = Field(default=None, ge=1450, le=2030)
    genre: Optional[Genre] = Field(default=None)
    stock: Optional[int] = Field(default=None, ge=0, le=100000)
    description: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("title", "author", mode="before")
    @classmethod
    def strip_optional_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank or whitespace only")
        return cleaned

    @field_validator("isbn", mode="before")
    @classmethod
    def validate_optional_isbn(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        normalized = value.replace("-", "").replace(" ", "").upper()
        if not ISBN_PATTERN.match(normalized):
            raise ValueError("ISBN must be a valid 10-digit or 13-digit identifier")
        return normalized

    @field_validator("price")
    @classmethod
    def round_optional_price(cls, value: Optional[float]) -> Optional[float]:
        return round(float(value), 2) if value is not None else None


class BookResponse(BookBase):
    id: int = Field(..., description="Unique integer book ID", examples=[1])
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = ConfigDict(from_attributes=True)


class BookListResponse(BaseModel):
    total: int = Field(..., description="Total matching books before pagination")
    skip: int = Field(..., description="Offset applied to query")
    limit: int = Field(..., description="Maximum page size applied")
    items: list[BookResponse]


class DeleteBookResponse(BaseModel):
    message: str
    deleted_id: int
