# BookStore REST API & Swagger Workbench

An asynchronous BookStore CRUD REST API with Pydantic-style schema validation, query filtering, OpenAPI 3.1.0 specification, and an interactive Swagger UI (`/docs`).

## Features

- **Full CRUD REST API**: `GET`, `POST`, `PUT`, and `DELETE` endpoints for managing book inventory.
- **Strict Schema Validation**: Validates required fields, trims whitespace, normalizes ISBN-10/ISBN-13 identifiers, enforces positive pricing and valid publication years, and returns structured `422 Unprocessable Entity` responses.
- **Query Filtering & Pagination**: Filter by `author`, `genre`, `min_price`, `max_price`, `in_stock`, `search`, `skip`, and `limit`.
- **Duplicate & Missing Guards**: Returns `409 Conflict` on duplicate ISBNs and `404 Not Found` on missing book IDs.
- **Interactive Swagger UI (`/docs`)**: Execute live requests, inspect response headers/status codes, copy generated `curl` commands, and browse the `/openapi.json` schema.
- **Python FastAPI Package (`/fastapi_bookstore`)**: Complete runnable FastAPI + Pydantic v2 + Uvicorn implementation with `pytest` verification tests.

## API Endpoints

| Method | Path | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/books` | List & filter books with pagination | `200`, `422` |
| `POST` | `/api/books` | Create a new book | `201`, `409`, `422` |
| `GET` | `/api/books/{book_id}` | Retrieve a single book by ID | `200`, `404`, `422` |
| `PUT` | `/api/books/{book_id}` | Update book fields by ID | `200`, `404`, `409`, `422` |
| `DELETE` | `/api/books/{book_id}` | Delete a book by ID | `200`, `404`, `422` |
| `GET` | `/openapi.json` | Auto-generated OpenAPI 3.1.0 spec | `200` |
| `GET` | `/api/health` | Service health check | `200` |

## Project Structure

```text
├── server.ts                  # Express + Vite full-stack server
├── server/
│   ├── validation.ts          # Request, query, and path validators
│   ├── store.ts               # In-memory book repository & seed data
│   └── openapi.ts             # OpenAPI 3.1.0 schema generator
├── src/                       # React Swagger UI, Catalog, Schema & Source views
└── fastapi_bookstore/         # Python 3 + FastAPI + Pydantic v2 deliverable
    ├── main.py
    ├── schemas.py
    ├── database.py
    ├── test_main.py
    ├── requirements.txt
    └── README.md
```

## Running Locally

### Option 1: Interactive Web Workbench & API Server (Node.js)

```bash
npm install
npm run dev
```

Open `http://localhost:3000/docs` in your browser.

### Option 2: Python FastAPI + Uvicorn Server

```bash
cd fastapi_bookstore
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open `http://127.0.0.1:8000/docs` for FastAPI's built-in Swagger UI, or run the test suite:

```bash
pytest -v
```
