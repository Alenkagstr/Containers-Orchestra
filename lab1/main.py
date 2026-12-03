import json
import os
from pathlib import Path
from threading import Lock
from typing import Literal
from uuid import uuid4
from datetime import date

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, model_validator

app = FastAPI(title="BookDiary")

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

DATA_DIR = Path(os.getenv("DATA_DIR", str(BASE_DIR / "data")))
DATA_DIR.mkdir(parents=True, exist_ok=True)

BOOKS_FILE = DATA_DIR / "books.json"

lock = Lock()

class Book(BaseModel):
    title: str = Field(min_length=1)
    author: str = Field(min_length=1)
    genre: str = ""
    cover_url: str = ""

    status: Literal[
        "planned", "reading", "finished", "abandoned"
    ] = "planned"

    total_pages: int = Field(default=0, ge=0)
    current_page: int = Field(default=0, ge=0)

    rating: int | None = Field(default=None, ge=1, le=5)
    liked: bool | None = None

    review: str = ""
    quote: str = ""

    start_date: date | None = None
    finish_date: date | None = None

    @model_validator(mode="after")
    def validate_book(self):
        if self.current_page > self.total_pages:
            raise ValueError(
                "Количество прочитанных страниц превышает общее"
            )

        if self.start_date and self.finish_date:
            if self.finish_date < self.start_date:
                raise ValueError(
                    "Дата окончания раньше даты начала"
                )

        return self

def load_books():
    if not BOOKS_FILE.exists():
        return []

    with open(BOOKS_FILE, "r", encoding="utf-8") as file:
        return json.load(file)

def save_books(books):
    temp_file = BOOKS_FILE.with_suffix(".tmp")

    with open(temp_file, "w", encoding="utf-8") as file:
        json.dump(
            books,
            file,
            ensure_ascii=False,
            indent=4
        )

    temp_file.replace(BOOKS_FILE)

# Главная страница
@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/api/books")
def get_books():
    with lock:
        return load_books()

@app.post("/api/books", status_code=201)
def add_book(book: Book):
    with lock:
        books = load_books()

        new_book = book.model_dump(mode="json")
        new_book["id"] = str(uuid4())

        books.append(new_book)
        save_books(books)

        return new_book

@app.put("/api/books/{book_id}")
def update_book(book_id: str, book: Book):
    with lock:
        books = load_books()

        for index, existing_book in enumerate(books):
            if existing_book["id"] == book_id:
                updated_book = book.model_dump(mode="json")
                updated_book["id"] = book_id

                books[index] = updated_book
                save_books(books)

                return updated_book

        raise HTTPException(
            status_code=404,
            detail="Книга не найдена"
        )

@app.delete("/api/books/{book_id}")
def delete_book(book_id: str):
    with lock:
        books = load_books()

        for index, book in enumerate(books):
            if book["id"] == book_id:
                books.pop(index)
                save_books(books)

                return {"message": "Книга удалена"}

        raise HTTPException(
            status_code=404,
            detail="Книга не найдена"
        )

@app.get("/api/stats")
def get_stats():
    with lock:
        books = load_books()

    return {
        "total": len(books),
        "reading": sum(
            b["status"] == "reading" for b in books
        ),
        "planned": sum(
            b["status"] == "planned" for b in books
        ),
        "finished": sum(
            b["status"] == "finished" for b in books
        ),
        "abandoned": sum(
            b["status"] == "abandoned" for b in books
        ),
        "liked": sum(
            b["liked"] is True for b in books
        ),
        "disliked": sum(
            b["liked"] is False for b in books
        ),
        "pages_read": sum(
            b["current_page"] for b in books
        )
    }

# Подключение файлов интерфейса
app.mount(
    "/static",
    StaticFiles(directory=STATIC_DIR),
    name="static"
)