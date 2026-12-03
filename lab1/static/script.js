// Основные переменные

let books = [];
let currentView = "home";

const mainView = document.getElementById("main-view");
const homeHTML = mainView.innerHTML;

const dialog = document.getElementById("book-dialog");
const form = document.getElementById("book-form");
const search = document.getElementById("search");
const formError = document.getElementById("form-error");

const statusNames = {
    planned: "В планах",
    reading: "Читаю сейчас",
    finished: "Прочитанные",
    abandoned: "Недочитанные"
};

const viewNames = {
    all: "Все книги",
    reading: "Читаю сейчас",
    planned: "В планах",
    finished: "Прочитанные",
    liked: "Понравились",
    disliked: "Не понравились",
    abandoned: "Недочитанные"
};


// Работа с API

async function api(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        const message = Array.isArray(error.detail)
            ? error.detail.map(item => item.msg).join("; ")
            : error.detail;

        throw new Error(message || "Ошибка запроса");
    }

    return response.json();
}


async function loadBooks() {
    books = await api("/api/books");

    await updateStats();
    renderView();
}


// Безопасное отображение текста

function escapeHTML(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");
    return element.innerHTML
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


function safeCoverURL(value) {
    try {
        const url = new URL(value);

        if (["http:", "https:"].includes(url.protocol)) {
            return url.href;
        }
    } catch {
        return "";
    }

    return "";
}


// Статистика

async function updateStats() {
    const stats = await api("/api/stats");

    document.getElementById("stat-total").textContent =
        stats.total;

    document.getElementById("stat-finished").textContent =
        stats.finished;

    document.getElementById("stat-reading").textContent =
        stats.reading;

    document.getElementById("stat-planned").textContent =
        stats.planned;

    document.getElementById("stat-pages").textContent =
        stats.pages_read;

    document.getElementById("stat-liked").textContent =
        stats.liked;

    const bookWithQuote = books.find(book => book.quote);

    document.getElementById("favorite-quote").textContent =
        bookWithQuote
            ? `«${bookWithQuote.quote}» — ${bookWithQuote.author}`
            : "Здесь появятся твои любимые цитаты.";
}


// Создание карточки книги

function createBookCard(book) {
    const progress = book.total_pages > 0
        ? Math.round(
            book.current_page / book.total_pages * 100
        )
        : 0;

    const coverURL = safeCoverURL(book.cover_url);

    const cover = coverURL
        ? `<img class="book-cover"
                src="${escapeHTML(coverURL)}"
                alt="${escapeHTML(book.title)}"
                loading="lazy">`
        : `<div class="cover-placeholder">
                ${escapeHTML(book.title)}
           </div>`;

    const rating = book.rating
        ? "★".repeat(book.rating) +
          "☆".repeat(5 - book.rating)
        : "";

    const progressHTML = book.status === "reading"
        ? `
            <div class="progress-track">
                <div class="progress-fill"
                     style="width: ${progress}%">
                </div>
            </div>

            <div class="progress-text">
                ${book.current_page} из
                ${book.total_pages} стр. · ${progress}%
            </div>
          `
        : "";

    return `
        <article class="book-card"
                 data-id="${escapeHTML(book.id)}"
                 tabindex="0"
                 role="button">

            ${cover}

            <h3 class="book-title">
                ${escapeHTML(book.title)}
            </h3>

            <p class="book-author">
                ${escapeHTML(book.author)}
            </p>

            <div class="book-rating">
                ${rating}
            </div>

            ${progressHTML}

        </article>
    `;
}


// Отображение списка книг

function renderBooks(container, items) {
    if (items.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                Здесь пока нет книг
            </div>
        `;
        return;
    }

    container.innerHTML = items
        .map(createBookCard)
        .join("");

    container.querySelectorAll(".book-cover")
        .forEach(image => {
            const fallback = () => {
                const placeholder =
                    document.createElement("div");

                placeholder.className = "cover-placeholder";
                placeholder.textContent = image.alt;

                image.replaceWith(placeholder);
            };

            image.addEventListener("error", fallback);

            if (image.complete && image.naturalWidth === 0) {
                fallback();
            }
        });
}


// Поиск книг

function getFilteredBooks() {
    const query = search.value.trim().toLowerCase();

    return books.filter(book =>
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query)
    );
}


// Главная страница

function renderHome(items) {
    mainView.innerHTML = homeHTML;

    renderBooks(
        document.getElementById("reading-books"),
        items.filter(book => book.status === "reading")
    );

    const finished = items
        .filter(book => book.status === "finished")
        .reverse()
        .sort((a, b) =>
            (b.finish_date || "").localeCompare(
                a.finish_date || ""
            )
        );

    renderBooks(
        document.getElementById("finished-books"),
        finished.slice(0, 6)
    );

    renderBooks(
        document.getElementById("planned-books"),
        items.filter(book => book.status === "planned")
    );
}


// Читательский дневник

function renderDiary(items) {
    const entries = items.filter(
        book => book.review || book.quote
    );

    mainView.innerHTML = `
        <section class="panel">
            <h2>Читательский дневник</h2>

            ${
                entries.length
                    ? entries.map(book => `
                        <article class="diary-entry">

                            <h3>${escapeHTML(book.title)}</h3>

                            <div class="book-author">
                                ${escapeHTML(book.author)}
                            </div>

                            <div class="book-rating">
                                ${book.rating
                                    ? "★".repeat(book.rating)
                                    : ""}
                            </div>

                            ${book.review
                                ? `<p>${escapeHTML(book.review)}</p>`
                                : ""}

                            ${book.quote
                                ? `<blockquote>
                                    ${escapeHTML(book.quote)}
                                   </blockquote>`
                                : ""}

                            <button class="nav-item"
                                    data-id="${escapeHTML(book.id)}">
                                Редактировать запись
                            </button>

                        </article>
                    `).join("")
                    : `<div class="empty-state">
                        Здесь будут твои отзывы и цитаты
                       </div>`
            }
        </section>
    `;
}


// Страница статистики

function renderStatistics() {
    const total = books.length;

    const rated = books.filter(book => book.rating !== null);

    const average = rated.length
        ? (
            rated.reduce(
                (sum, book) => sum + book.rating, 0
            ) / rated.length
          ).toFixed(1)
        : "—";

    const rows = Object.entries(statusNames)
        .map(([status, label]) => {
            const count = books.filter(
                book => book.status === status
            ).length;

            const percent = total
                ? Math.round(count / total * 100)
                : 0;

            return `
                <div class="diary-entry">
                    <p>${label}: ${count}</p>

                    <div class="progress-track">
                        <div class="progress-fill"
                             style="width: ${percent}%">
                        </div>
                    </div>

                    <div class="progress-text">
                        ${percent}%
                    </div>
                </div>
            `;
        }).join("");

    mainView.innerHTML = `
        <section class="panel">
            <h2>Статистика чтения</h2>

            <p>Всего книг: <strong>${total}</strong></p>

            <p>Средняя оценка:
                <strong>${average}</strong>
            </p>

            ${rows}
        </section>
    `;
}


// Переключение разделов

function renderView() {
    let items = getFilteredBooks();

    if (currentView === "home") {
        renderHome(items);
        return;
    }

    if (currentView === "diary") {
        renderDiary(items);
        return;
    }

    if (currentView === "stats") {
        renderStatistics();
        return;
    }

    if (currentView === "liked") {
        items = items.filter(book => book.liked === true);

    } else if (currentView === "disliked") {
        items = items.filter(book => book.liked === false);

    } else if (currentView !== "all") {
        items = items.filter(
            book => book.status === currentView
        );
    }

    mainView.innerHTML = `
        <section class="panel">
            <h2>${viewNames[currentView]}</h2>
            <div class="book-grid" id="filtered-books"></div>
        </section>
    `;

    renderBooks(
        document.getElementById("filtered-books"),
        items
    );
}


// Открытие формы книги

function openBookDialog(book = null) {
    form.reset();
    formError.textContent = "";

    document.getElementById("book-id").value =
        book ? book.id : "";

    document.getElementById("dialog-title").textContent =
        book ? "Редактировать книгу" : "Добавить книгу";

    document.getElementById("delete-book").hidden = !book;

    if (book) {
        Object.entries(book).forEach(([key, value]) => {
            const field = form.elements.namedItem(key);

            if (field) {
                field.value = value ?? "";
            }
        });
    }

    dialog.showModal();
}


// Добавление и редактирование книги

form.addEventListener("submit", async event => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(form));

    data.title = data.title.trim();
    data.author = data.author.trim();

    data.total_pages = Number(data.total_pages || 0);
    data.current_page = Number(data.current_page || 0);

    data.rating = data.rating
        ? Number(data.rating)
        : null;

    data.liked = data.liked === ""
        ? null
        : data.liked === "true";

    data.start_date = data.start_date || null;
    data.finish_date = data.finish_date || null;

    if (data.status === "finished") {
        data.current_page = data.total_pages;
    }

    const id = document.getElementById("book-id").value;

    const submitButton =
        form.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    formError.textContent = "";

    try {
        await api(
            id ? `/api/books/${id}` : "/api/books",
            {
                method: id ? "PUT" : "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(data)
            }
        );

    } catch (error) {
        formError.textContent = error.message;
        return;

    } finally {
        submitButton.disabled = false;
    }

    dialog.close();
    loadBooks().catch(showError);
});


// Удаление книги

document.getElementById("delete-book")
    .addEventListener("click", async () => {

        const id = document.getElementById("book-id").value;

        if (!confirm("Удалить эту книгу из библиотеки?")) {
            return;
        }

        try {
            await api(`/api/books/${id}`, {
                method: "DELETE"
            });

        } catch (error) {
            formError.textContent = error.message;
            return;
        }

        dialog.close();
        loadBooks().catch(showError);
    });


// Обработка нажатий

document.getElementById("add-book")
    .addEventListener("click", () => openBookDialog());

document.getElementById("close-dialog")
    .addEventListener("click", () => dialog.close());

document.querySelectorAll(".nav-item[data-view]")
    .forEach(button => {
        button.addEventListener("click", () => {

            document.querySelectorAll(".nav-item[data-view]")
                .forEach(item => item.classList.remove("active"));

            button.classList.add("active");

            currentView = button.dataset.view;

            search.value = "";

            renderView();
        });
    });

mainView.addEventListener("click", event => {
    const card = event.target.closest("[data-id]");

    if (!card) return;

    const book = books.find(
        item => item.id === card.dataset.id
    );

    if (book) openBookDialog(book);
});

mainView.addEventListener("keydown", event => {
    if (
        event.target.matches(".book-card") &&
        ["Enter", " "].includes(event.key)
    ) {
        event.preventDefault();
        event.target.click();
    }
});

search.addEventListener("input", () => {
    if (currentView === "home" || currentView === "stats") {
        currentView = "all";

        document.querySelectorAll(".nav-item[data-view]")
            .forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.view === "all"
                );
            });
    }

    renderView();
});


// Запуск приложения

function showError(error) {
    mainView.innerHTML = `
        <section class="panel">
            <p>Не удалось загрузить библиотеку.</p>
            <p>${escapeHTML(error.message)}</p>
        </section>
    `;
}

loadBooks().catch(showError);
