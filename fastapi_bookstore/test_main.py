from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_list_books_and_filtering() -> None:
    response = client.get("/books")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] >= 6
    assert len(body["items"]) >= 6

    filtered = client.get("/books", params={"genre": "Technology", "in_stock": True})
    assert filtered.status_code == 200
    for item in filtered.json()["items"]:
        assert item["genre"] == "Technology"
        assert item["stock"] > 0


def test_create_get_update_delete_lifecycle() -> None:
    create_payload = {
        "title": "Clean Architecture",
        "author": "Robert C. Martin",
        "isbn": "978-0134494166",
        "price": 38.50,
        "published_year": 2017,
        "genre": "Technology",
        "stock": 14,
        "description": "A craftsman's guide to software structure.",
    }
    created = client.post("/books", json=create_payload)
    assert created.status_code == 201
    book = created.json()
    book_id = book["id"]
    assert book["isbn"] == "9780134494166"

    fetched = client.get(f"/books/{book_id}")
    assert fetched.status_code == 200
    assert fetched.json()["title"] == "Clean Architecture"

    updated = client.put(f"/books/{book_id}", json={"price": 41.25, "stock": 20})
    assert updated.status_code == 200
    assert updated.json()["price"] == 41.25
    assert updated.json()["stock"] == 20

    deleted = client.delete(f"/books/{book_id}")
    assert deleted.status_code == 200
    assert deleted.json()["deleted_id"] == book_id

    missing = client.get(f"/books/{book_id}")
    assert missing.status_code == 404


def test_pydantic_validation_errors() -> None:
    invalid_payload = {
        "title": "   ",
        "author": "Jane Doe",
        "isbn": "bad-isbn",
        "price": -10,
        "published_year": 1200,
        "genre": "UnknownGenre",
        "stock": -3,
    }
    response = client.post("/books", json=invalid_payload)
    assert response.status_code == 422
    assert len(response.json()["detail"]) >= 5
