from __future__ import annotations

from typing import Annotated, Optional

from fastapi import FastAPI, HTTPException, Path, Query, status
from fastapi.middleware.cors import CORSMiddleware

from database import DuplicateISBNError, repository
from schemas import (
    BookCreate,
    BookListResponse,
    BookResponse,
    BookUpdate,
    DeleteBookResponse,
    Genre,
)

app = FastAPI(
    title="BookStore REST API",
    description=(
        "Asynchronous CRUD REST API built with FastAPI and Pydantic v2 validation, "
        "query filtering, explicit HTTP status codes, and automatic OpenAPI / Swagger docs."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["System"], summary="Health Check")
async def health_check() -> dict[str, str]:
    return {"status": "healthy", "service": "bookstore-api"}


@app.get(
    "/books",
    response_model=BookListResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="List & Filter Books",
)
async def list_books(
    author: Annotated[Optional[str], Query(description="Filter by partial author name")] = None,
    genre: Annotated[Optional[Genre], Query(description="Filter by exact genre")] = None,
    min_price: Annotated[Optional[float], Query(ge=0, description="Minimum retail price")] = None,
    max_price: Annotated[Optional[float], Query(ge=0, description="Maximum retail price")] = None,
    in_stock: Annotated[Optional[bool], Query(description="Filter by stock availability")] = None,
    search: Annotated[Optional[str], Query(description="Search title, author, or ISBN")] = None,
    skip: Annotated[int, Query(ge=0, description="Pagination offset")] = 0,
    limit: Annotated[int, Query(ge=1, le=100, description="Maximum records per page")] = 20,
) -> BookListResponse:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="min_price cannot be greater than max_price",
        )

    total, items = await repository.list_books(
        author=author,
        genre=genre,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        search=search,
        skip=skip,
        limit=limit,
    )
    return BookListResponse(total=total, skip=skip, limit=limit, items=items)


@app.post(
    "/books",
    response_model=BookResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Books"],
    summary="Create a New Book",
)
async def create_book(payload: BookCreate) -> BookResponse:
    try:
        return await repository.create_book(payload)
    except DuplicateISBNError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@app.get(
    "/books/{book_id}",
    response_model=BookResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="Retrieve Book by ID",
)
async def get_book(
    book_id: Annotated[int, Path(ge=1, description="Positive integer ID of the book")]
) -> BookResponse:
    book = await repository.get_book(book_id)
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return book


@app.put(
    "/books/{book_id}",
    response_model=BookResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="Update Book by ID",
)
async def update_book(
    book_id: Annotated[int, Path(ge=1, description="Positive integer ID of the book")],
    payload: BookUpdate,
) -> BookResponse:
    if not payload.model_dump(exclude_unset=True):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="At least one field must be provided for update",
        )
    try:
        updated = await repository.update_book(book_id, payload)
    except DuplicateISBNError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc

    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return updated


@app.delete(
    "/books/{book_id}",
    response_model=DeleteBookResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="Delete Book by ID",
)
async def delete_book(
    book_id: Annotated[int, Path(ge=1, description="Positive integer ID of the book")]
) -> DeleteBookResponse:
    deleted = await repository.delete_book(book_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return DeleteBookResponse(message="Book deleted successfully", deleted_id=book_id)
