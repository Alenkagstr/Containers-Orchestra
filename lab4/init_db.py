from database import get_connection

def init_db():
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS books (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    author TEXT NOT NULL,
                    genre TEXT DEFAULT '',
                    cover_url TEXT DEFAULT '',
                    status TEXT DEFAULT 'planned',
                    total_pages INTEGER DEFAULT 0,
                    current_page INTEGER DEFAULT 0,
                    rating INTEGER,
                    liked BOOLEAN,
                    review TEXT DEFAULT '',
                    quote TEXT DEFAULT '',
                    start_date DATE,
                    finish_date DATE
                );
            """)

    print("Database initialized successfully")


if __name__ == "__main__":
    init_db()