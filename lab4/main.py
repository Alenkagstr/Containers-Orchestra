from pathlib import Path
from typing import Literal
from uuid import uuid4
from datetime import date

import psycopg

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, model_validator

from database import (
    get_connection,
    load_books,
    insert_book,
    edit_book,
    remove_book
)

app = FastAPI(title="BookDiary")

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"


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


# Главная страница
@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")


# Проверка работоспособности
@app.get("/health")
def health():
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1 FROM books LIMIT 1")

        return {"status": "ok"}

    except psycopg.Error:
        raise HTTPException(
            status_code=503,
            detail="База данных недоступна"
        )


# Получение всех книг
@app.get("/api/books")
def get_books():
    return load_books()


# Добавление книги
@app.post("/api/books", status_code=201)
def add_book(book: Book):
    new_book = book.model_dump()
    new_book["id"] = str(uuid4())

    insert_book(new_book)

    return new_book


# Редактирование книги
@app.put("/api/books/{book_id}")
def update_book(book_id: str, book: Book):
    updated_book = book.model_dump()
    updated_book["id"] = book_id

    if not edit_book(updated_book):
        raise HTTPException(
            status_code=404,
            detail="Книга не найдена"
        )

    return updated_book


# Удаление книги
@app.delete("/api/books/{book_id}")
def delete_book(book_id: str):
    if not remove_book(book_id):
        raise HTTPException(
            status_code=404,
            detail="Книга не найдена"
        )

    return {"message": "Книга удалена"}


# Статистика
@app.get("/api/stats")
def get_stats():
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