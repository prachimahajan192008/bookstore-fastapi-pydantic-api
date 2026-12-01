from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import Optional

from schemas import BookCreate, BookResponse, BookUpdate, Genre


SEED_BOOKS: list[dict] = [
    {
        "title": "Designing Data-Intensive Applications",
        "author": "Martin Kleppmann",
        "isbn": "9781449373320",
        "price": 44.99,
        "published_year": 2017,
        "genre": Genre.TECHNOLOGY,
        "stock": 18,
        "description": "The big ideas behind reliable, scalable, and maintainable distributed systems.",
    },
    {
        "title": "Fluent Python",
        "author": "Luciano Ramalho",
        "isbn": "9781492056355",
        "price": 54.00,
        "published_year": 2022,
        "genre": Genre.TECHNOLOGY,
        "stock": 12,
        "description": "Clear, concise, and effective programming in modern Python 3.",
    },
    {
        "title": "Project Hail Mary",
        "author": "Andy Weir",
        "isbn": "9780593135204",
        "price": 18.95,
        "published_year": 2021,
        "genre": Genre.FICTION,
        "stock": 27,
        "description": "A lone astronaut must save the earth from disaster in an interstellar survival tale.",
    },
    {
        "title": "Sapiens: A Brief History of Humankind",
        "author": "Yuval Noah Harari",
        "isbn": "9780062316097",
        "price": 22.50,
        "published_year": 2015,
        "genre": Genre.HISTORY,
        "stock": 9,
        "description": "From foraging bands to modern technological societies across 70,000 years.",
    },
    {
        "title": "The Gene: An Intimate History",
        "author": "Siddhartha Mukherjee",
        "isbn": "9781476733500",
        "price": 21.00,
        "published_year": 2016,
        "genre": Genre.SCIENCE,
        "stock": 0,
        "description": "A chronicle of heredity, genetics, and the molecular code of life.",
    },
    {
        "title": "Dune",
        "author": "Frank Herbert",
        "isbn": "9780441172719",
        "price": 16.99,
        "published_year": 1965,
        "genre": Genre.FANTASY,
        "stock": 31,
        "description": "Politics, ecology, and prophecy collide on the desert planet Arrakis.",
    },
]


class DuplicateISBNError(Exception):
    pass


class AsyncBookStoreRepository:
    """Async-safe in-memory book repository simulating an async database session."""

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._books: dict[int, BookResponse] = {}
        self._next_id = 1
        self._seed_sync()

    def _seed_sync(self) -> None:
        self._books.clear()
        self._next_id = 1
        now = datetime.now(timezone.utc)
        for item in SEED_BOOKS:
            book_id = self._next_id
            self._next_id += 1
            self._books[book_id] = BookResponse(
                id=book_id,
                created_at=now,
                updated_at=now,
                **item,
            )

    async def list_books(
        self,
        *,
        author: Optional[str] = None,
        genre: Optional[Genre] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        in_stock: Optional[bool] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[int, list[BookResponse]]:
        async with self._lock:
            results = list(self._books.values())

            if author:
                author_q = author.strip().lower()
                results = [b for b in results if author_q in b.author.lower()]
            if genre:
                results = [b for b in results if b.genre == genre]
            if min_price is not None:
                results = [b for b in results if b.price >= min_price]
            if max_price is not None:
                results = [b for b in results if b.price <= max_price]
            if in_stock is True:
                results = [b for b in results if b.stock > 0]
            elif in_stock is False:
                results = [b for b in results if b.stock == 0]
            if search:
                q = search.strip().lower()
                results = [
                    b
                    for b in results
                    if q in b.title.lower()
                    or q in b.author.lower()
                    or q in b.isbn.lower()
                ]

            total = len(results)
            return total, results[skip : skip + limit]

    async def get_book(self, book_id: int) -> Optional[BookResponse]:
        async with self._lock:
            return self._books.get(book_id)

    async def create_book(self, payload: BookCreate) -> BookResponse:
        async with self._lock:
            if any(b.isbn == payload.isbn for b in self._books.values()):
                raise DuplicateISBNError(f"A book with ISBN '{payload.isbn}' already exists.")

            now = datetime.now(timezone.utc)
            book_id = self._next_id
            self._next_id += 1
            book = BookResponse(
                id=book_id,
                created_at=now,
                updated_at=now,
                **payload.model_dump(),
            )
            self._books[book_id] = book
            return book

    async def update_book(self, book_id: int, payload: BookUpdate) -> Optional[BookResponse]:
        async with self._lock:
            existing = self._books.get(book_id)
            if not existing:
                return None

            updates = payload.model_dump(exclude_unset=True)
            if "isbn" in updates and updates["isbn"] is not None:
                if any(
                    b.isbn == updates["isbn"] and b.id != book_id
                    for b in self._books.values()
                ):
                    raise DuplicateISBNError(
                        f"Another book with ISBN '{updates['isbn']}' already exists."
                    )

            updated = existing.model_copy(
                update={**updates, "updated_at": datetime.now(timezone.utc)}
            )
            self._books[book_id] = updated
            return updated

    async def delete_book(self, book_id: int) -> bool:
        async with self._lock:
            return self._books.pop(book_id, None) is not None


repository = AsyncBookStoreRepository()
