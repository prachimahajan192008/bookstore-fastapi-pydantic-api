# BookStore REST API (FastAPI + Pydantic v2)

Asynchronous CRUD REST API with Pydantic v2 validation, query filtering, explicit HTTP status codes, and auto-generated OpenAPI / Swagger UI (`/docs`).

## Quick Start

```bash
cd fastapi_bookstore
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open Swagger UI at: `http://127.0.0.1:8000/docs`

## Run Tests

```bash
pytest -v
```
