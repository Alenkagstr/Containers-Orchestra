import os

import psycopg
from psycopg.rows import dict_row


# Подключение к базе данных
def get_connection():
    return psycopg.connect(
        host=os.environ["POSTGRES_HOST"],
        port=os.environ["POSTGRES_PORT"],
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        row_factory=dict_row
    )


# Получение всех книг
def load_books():
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM books")
            return cur.fetchall()


# Добавление книги
def insert_book(book):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO books (
                    id, title, author, genre, cover_url,
                    status, total_pages, current_page,
                    rating, liked, review, quote,
                    start_date, finish_date
                )
                VALUES (
                    %(id)s, %(title)s, %(author)s,
                    %(genre)s, %(cover_url)s, %(status)s,
                    %(total_pages)s, %(current_page)s,
                    %(rating)s, %(liked)s, %(review)s,
                    %(quote)s, %(start_date)s, %(finish_date)s
                )
            """, book)


# Обновление книги
def edit_book(book):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                UPDATE books
                SET title = %(title)s,
                    author = %(author)s,
                    genre = %(genre)s,
                    cover_url = %(cover_url)s,
                    status = %(status)s,
                    total_pages = %(total_pages)s,
                    current_page = %(current_page)s,
                    rating = %(rating)s,
                    liked = %(liked)s,
                    review = %(review)s,
                    quote = %(quote)s,
                    start_date = %(start_date)s,
                    finish_date = %(finish_date)s
                WHERE id = %(id)s
            """, book)

            return cur.rowcount > 0


# Удаление книги
def remove_book(book_id):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM books WHERE id = %s",
                (book_id,)
            )

            return cur.rowcount > 0