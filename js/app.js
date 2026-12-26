const STORE = {
    books: "itc-books",
    users: "itc-users",
    reservations: "itc-reservations",
    session: "itc-session"
};

const seedBooks = window.SEED_BOOKS;

const categories = [...new Set(seedBooks.map(b => b.category)), "Romance", "Fantasy", "Mystery & Thriller", "Science Fiction", "Classic Literature", "Contemporary Fiction", "Historical Fiction", "Horror", "Adventure", "Young Adult", "Poetry", "Biography & Memoir", "History", "Psychology", "Personal Development", "Science", "Technology & Computing", "Philosophy", "Children's Books"].filter((v, i, a) => a.indexOf(v) === i);

const read = (k, f) => {
    try {
        return JSON.parse(localStorage.getItem(k)) ?? f;
    } catch {
        return f;
    }
};

const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

let books = read(STORE.books, seedBooks);
let users = read(STORE.users, window.SEED_USERS);
let reservations = read(STORE.reservations, []);
let session = read(STORE.session, null);

let state = {
    page: "landing",
    bookId: null,
    editId: null,
    search: "",
    category: "All categories",
    availability: "all",
    sort: "title",
    loginTab: "login"
};

const $ = s => document.querySelector(s);
const app = $("#app");

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[c]));

const activeReservations = () => reservations.filter(r => r.userId === session?.id && !["cancelled", "returned"].includes(r.status));

function persist() {
    write(STORE.books, books);
    write(STORE.users, users);
    write(STORE.reservations, reservations);
    write(STORE.session, session);
}

function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.style.display = "block";
    setTimeout(() => t.style.display = "none", 2600);
}

function setPage(page, params = {}) {
    state = {
        ...state,
        editId: null,
        page,
        ...params
    };

    render();
    window.scrollTo(0, 0);
}

function header() {
    return `<header class="topbar">
        <a class="logo" href="#" data-page="landing">
            <span class="logo-mark">L</span>
            Libréa
        </a>
        <nav class="nav">
            <a href="#" data-page="landing">Home</a>
            <a href="#" data-page="catalog">Catalog</a>
            ${session ? (session.role === "admin"
                ? `<a href="#" data-page="admin-reservations">Reservations</a><a href="#" data-page="admin-books">Admin</a>`
                : `<a href="#" data-page="my-reservations">My reservations</a>`) : ""}            ${session ? `<span class="muted">${esc(session.name)}</span><button data-action="logout">Log out</button>` : `<a href="#" data-page="login">Login / Register</a>`}
        </nav>
    </header>`;
}

function cover(b, large = false) {
    return `<div class="${large ? "detail-cover" : "cover"}" style="--cover:${esc(b.color || "#46515e")}">
        ${b.coverUrl ? `<img src="${esc(b.coverUrl)}" alt="Cover of ${esc(b.title)}" onerror="this.remove()">` : ""}
        <span>${esc(b.title)}</span>
    </div>`;
}

function bookCard(b) {
    return `<article class="book-card">
        ${cover(b)}
        <h3>${esc(b.title)}</h3>
        <div class="author">${esc(b.author)}</div>
        <div class="book-meta">
            <span class="badge ${b.availableCopies < 1 ? "out" : ""}">
                          ${session?.role === "admin" ? `<button class="btn primary" data-edit="${b.id}">Edit this book</button>` : b.availableCopies > 0 ? `${b.availableCopies} available` : "Unavailable"}
            </span>
            <button class="btn" data-book="${b.id}">Details</button>
        </div>
    </article>`;
}

function landing() {
    let featured = books.slice(0, 6);

    return `<section class="hero">
        <div class="hero-copy">
            <h1 class="blur-heading">
                <span>Find your next read.</span>
                <span>Reserve it in a few clicks.</span>
            </h1>
            <p>Search the catalogue, check available copies and reserve a book to collect at the library desk.</p>
                       <div class="hero-search-row">
                <form class="searchbar" id="heroSearch">
                    <input name="q" placeholder="Search by title, author or category..." aria-label="Search books">
                    <button class="btn primary">Search</button>
                </form>
                <button class="btn primary star-border" data-page="catalog">
                    <span>Explore the catalogue</span>
                </button>
            </div>
        </div>
        <div class="hero-visual" aria-label="Decorative 3D shelf of books">
            <div class="mini-shelf">
                ${featured.map((b, i) => `<div class="mini-book" style="background:${["#8E1015", "#34465b", "#52614c", "#795c3b", "#604d68", "#354d50"][i]}">${esc(b.title)}</div>`).join("")}
            </div>
        </div>
    </section>
    <div class="section-head">
        <div>
            <h2>Featured books</h2>
            <p class="muted">A few titles to start exploring</p>
        </div>
        <button class="btn" data-page="catalog">View all books →</button>
    </div>
    <div class="book-grid">${featured.map(bookCard).join("")}</div>
    <div class="section-head">
        <div>
            <h2>Browse by category</h2>
            <p class="muted">Choose a subject to narrow the catalogue</p>
        </div>
    </div>
    <div class="category-row">
        ${categories.slice(0, 10).map(c => `<button class="chip" data-category="${esc(c)}">${esc(c)}</button>`).join("")}
    </div>
    <section id="landing3d" aria-label="Decorative 3D book shelf">
        ${featured.map((b, i) => `<div class="spine3d" style="background:${["#8E1015", "#34465b", "#52614c", "#795c3b", "#604d68", "#354d50"][i]}">${esc(b.title)}</div>`).join("")}
    </section>`;
}

function filteredBooks() {
    let list = books.filter(b =>
        (state.category === "All categories" || b.category === state.category) &&
        (state.availability === "all" || (state.availability === "available" ? b.availableCopies > 0 : b.availableCopies === 0)) &&
        (!state.search || `${b.title} ${b.author} ${b.category}`.toLowerCase().includes(state.search.toLowerCase()))
    );

    list.sort((a, b) =>
        state.sort === "title" ? a.title.localeCompare(b.title) :
        state.sort === "author" ? a.author.localeCompare(b.author) :
        b.availableCopies - a.availableCopies
    );

    return list;
}

function catalog() {
    let list = filteredBooks();

    return `<div class="page-title">
        <div class="eyebrow">BOOK COLLECTION</div>
        <h1>Catalog</h1>
        <p>Search, filter and sort the books available in the library.</p>
    </div>
    <section class="panel">
        <form id="catalogSearch" class="searchbar">
            <input name="q" value="${esc(state.search)}" placeholder="Title, author or category..." aria-label="Search catalogue">
            <button class="btn primary">Search</button>
        </form>
        <div class="filters">
            <select id="categoryFilter" aria-label="Filter by category">
                <option>All categories</option>
                ${categories.map(c => `<option ${state.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
            </select>
            <select id="availabilityFilter" aria-label="Filter by availability">
                <option value="all">Any availability</option>
                <option value="available" ${state.availability === "available" ? "selected" : ""}>Available copies</option>
                <option value="unavailable" ${state.availability === "unavailable" ? "selected" : ""}>Unavailable</option>
            </select>
            <select id="sortFilter" aria-label="Sort books">
                <option value="title">Sort: title A–Z</option>
                <option value="author" ${state.sort === "author" ? "selected" : ""}>Sort: author</option>
                <option value="copies" ${state.sort === "copies" ? "selected" : ""}>Sort: most available</option>
            </select>
        </div>
        <p class="muted">${list.length} book(s) found</p>
    </section>
    ${list.length ? `<div class="book-grid">${list.map(bookCard).join("")}</div>` : `<div class="empty">No books match these filters. Try another search or reset the filters.</div>`}`;
}

function bookDetail() {
    let b = books.find(x => x.id === Number(state.bookId));

    if (!b) {
        return `<div class="empty">Book not found. <button class="btn" data-page="catalog">Back to catalog</button></div>`;
    }

    let similar = books.filter(x => x.category === b.category && x.id !== b.id).slice(0, 4);

    return `<div class="page-title">
        <button class="btn" data-page="catalog">← Catalog</button>
    </div>
    <section class="panel detail-layout">
        ${cover(b, true)}
        <div>
            <div class="eyebrow">${esc(b.category)}</div>
            <h1>${esc(b.title)}</h1>
            <p class="muted">By ${esc(b.author)}</p>
            <p style="line-height:1.7;margin:20px 0">${esc(b.summary)}</p>
            <p><b>${b.availableCopies}</b> of ${b.totalCopies} copies available</p>
            ${session?.role === "admin" ? `<button class="btn primary" data-edit="${b.id}">Edit this book</button>` : b.availableCopies > 0 ? `<button class="btn primary" data-reserve="${b.id}">Reserve this book</button>` : `<button class="btn" disabled>All reserved</button><p class="muted">There are no free copies to reserve right now.</p>`}
            <p class="muted" style="margin-top:15px">Category: ${esc(b.category)}</p>
        </div>
    </section>
    <div class="section-head">
        <h2>Similar books</h2>
    </div>
    <div class="book-grid">${similar.map(bookCard).join("") || `<div class="empty">No similar books yet.</div>`}</div>`;
}
function login() {
    return `
    <div class="auth-box panel">
        <div class="eyebrow">WELCOME TO THE LIBRARY</div>
        <h1 style="font-size:27px;margin:8px 0 18px">Login / Register</h1>
        <div class="tabs">
            <button class="${state.loginTab === "login" ? "active" : ""}" data-tab="login">Login</button>
            <button class="${state.loginTab === "register" ? "active" : ""}" data-tab="register">Register</button>
        </div>
        <form id="authForm">
            ${state.loginTab === "register" ? `
            <div class="field">
                <label for="name">Name</label>
                <input id="name" name="name" required minlength="2">
            </div>` : ""}
            <div class="field">
                <label for="email">Email</label>
                <input id="email" name="email" type="email" required>
            </div>
            <div class="field">
                <label for="password">Password</label>
                <input id="password" name="password" type="password" required minlength="6">
            </div>
            <p class="error" id="authError" aria-live="polite"></p>
            <button class="btn primary" style="width:100%">
                ${state.loginTab === "login" ? "Login" : "Create account"}
            </button>
        </form>
    </div>`;
}

function checkout() {
    let b = books.find(x => x.id === Number(state.bookId));

    if (!b) {
        return `<div class="empty">No book selected.</div>`;
    }
    if (session?.role === "admin") {
        return `<div class="empty">Admins cannot reserve books. <button class="btn" data-page="admin-books">Manage books</button></div>`;
    }
    if (!session) {
        return login();
    }

    let min = new Date();
    min.setDate(min.getDate() + 1);

    let max = new Date();
    max.setDate(max.getDate() + 7);

    const fmt = d => d.toISOString().slice(0, 10);

    return `<div class="page-title">
        <div class="eyebrow">RESERVATION</div>
        <h1>Checkout</h1>
        <p>Choose a pick-up date and confirm your reservation.</p>
    </div>
    <section class="panel">
        <h2>${esc(b.title)}</h2>
        <p class="muted">${esc(b.author)} · ${b.availableCopies} copies available</p>
        <form id="checkoutForm">
            <div class="field">
                <label for="pickup">Pick-up date</label>
                <input type="date" id="pickup" name="pickup" min="${fmt(min)}" max="${fmt(max)}" required>
            </div>
            <button class="btn primary">Confirm reservation</button>
            <button type="button" class="btn" data-page="book-detail" data-id="${b.id}">Cancel</button>
        </form>
    </section>`;
}

function myReservations() {
    if (!session) {
        return login();
    }

    let list = activeReservations();

    return `<div class="page-title">
        <div class="eyebrow">YOUR ACCOUNT</div>
        <h1>My reservations</h1>
        <p>Track your book reservations and pick-up dates.</p>
    </div>
    ${list.length ? `<section class="panel table-wrap">
        <table>
            <thead>
                <tr>
                    <th>Book</th>
                    <th>Pick-up date</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${list.map(r => {
                    let b = books.find(x => x.id === r.bookId);

                    return `<tr>
                        <td>${esc(b?.title || "Unknown book")}</td>
                        <td>${esc(r.pickupDate)}</td>
                        <td><span class="status-pill ${r.status}">${esc(r.status)}</span></td>
                        <td>${r.status === "pending" ? `<button class="btn danger" data-cancel="${r.id}">Cancel</button>` : "—"}</td>
                    </tr>`;
                }).join("")}
            </tbody>
        </table>
    </section>` : `<div class="empty">You do not have any active reservations.</div>`}`;
}

function adminBooks() {
    if (!requireAdmin()) {
        return "";
    }

        return `<div class="page-title admin-head">
        <div>
            <div class="eyebrow">LIBRARIAN WORKSPACE</div>
            <h1>Manage books</h1>
            <p>Add, edit or remove books from the catalogue.</p>
        </div>
        <button class="btn primary" data-page="book-edit">Add a book</button>
    </div>
        <input id="adminSearch" class="admin-search" placeholder="Search by title or author...">
    <section class="panel table-wrap">
        <table>
            <thead>
                <tr><th>Cover</th><th>Title</th><th>Copies</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
                ${books.map(b => `<tr data-row="${esc((b.title + " " + b.author).toLowerCase())}">
                    <td>${b.coverUrl ? `<img class="admin-cover" src="${esc(b.coverUrl)}" alt="" onerror="this.remove()">` : "—"}</td>
                    <td>${esc(b.title)}<br><span class="muted">${esc(b.author)}</span></td>
                    <td>${b.availableCopies}/${b.totalCopies}</td>
                    <td><span class="badge ${b.availableCopies ? "" : "out"}">${b.availableCopies ? "Available" : "Unavailable"}</span></td>
                    <td>
                        <button class="btn" data-edit="${b.id}">Edit</button>
                        <button class="btn" data-delete="${b.id}">Delete</button>
                    </td>
                </tr>`).join("")}
            </tbody>
        </table>
    </section>`;
}

function bookEdit() {
    if (!requireAdmin()) {
        return "";
    }

    let b = state.editId ? books.find(x => x.id === Number(state.editId)) : null;

    return `<div class="page-title">
        <div class="eyebrow">LIBRARIAN WORKSPACE</div>
        <h1>${b ? "Edit book" : "Add a book"}</h1>
    </div>
    <section class="panel">
        <form id="bookForm">
            <div class="form-grid">
                <div class="field">
                    <label>Title</label>
                    <input name="title" required value="${esc(b?.title || "")}">
                </div>
                <div class="field">
                    <label>Author</label>
                    <input name="author" required value="${esc(b?.author || "")}">
                </div>
                <div class="field">
                    <label>Category</label>
                    <select name="category" required>
                        ${categories.map(c => `<option ${b?.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
                    </select>
                </div>
                <div class="field">
                    <label>Total copies</label>
                    <input name="totalCopies" type="number" min="0" required value="${b?.totalCopies ?? 1}">
                </div>
                <div class="field">
                    <label>Available copies</label>
                    <input name="availableCopies" type="number" min="0" required value="${b?.availableCopies ?? 1}">
                </div>
                <div class="field">
                    <label>Cover URL (optional)</label>
                    <input name="coverUrl" type="url" value="${esc(b?.coverUrl || "")}">
                </div>
            </div>
            <div class="field">
                <label>Summary</label>
                <textarea name="summary" rows="4" required>${esc(b?.summary || "")}</textarea>
            </div>
            <p class="error" id="bookError"></p>
            <div class="form-actions">
                <button class="btn primary">Save book</button>
                <button type="button" class="btn" data-page="admin-books">Cancel</button>
            </div>
        </form>
    </section>`;
}


function adminReservations() {
    if (!requireAdmin()) {
        return "";
    }

    const filter = state.statusFilter || "all";
    const statuses = ["pending", "ready", "collected", "returned", "cancelled"];
    const list = reservations.filter(r => filter === "all" || r.status === filter);

    return `<div class="page-title">
        <div class="eyebrow">LIBRARIAN WORKSPACE</div>
        <h1>Admin reservations</h1>
        <p>Review all requests and update their status.</p>
        <button class="btn" data-page="admin-books">Back to books</button>
        <select id="statusFilter" class="btn" aria-label="Filter by status">
            ${["all", ...statuses].map(s => `<option ${filter === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
    </div>
    <section class="panel table-wrap">
        <table>
            <thead>
                <tr>
                    <th>Book</th>
                    <th>Student</th>
                    <th>Pick-up</th>
                    <th>Status</th>
                    <th>Change to</th>
                </tr>
            </thead>
            <tbody>
                ${list.map(r => {
                    const b = books.find(x => String(x.id) === String(r.bookId));
                    console.log("Reservation:", r);
                    console.log("User ID:", r.userId);
                    console.log("Found user:", users.find(x => String(x.id) === String(r.userId)));

                    const u = users.find(x => String(x.id) === String(r.userId));
                    const closed = r.status === "returned" || r.status === "cancelled";

                    return `<tr>
                        <td>${esc(b?.title || "Unknown")}</td>
                        <td>${esc(u?.name || "Student")}</td>
                        <td>${esc(r.pickupDate)}</td>
                        <td><span class="status-pill ${r.status}">${esc(r.status)}</span></td>
                        <td>${closed ? "Closed" : statuses
                            .filter(s => s !== r.status)
                            .map(s => `<button class="btn" data-status="${r.id}" value="${s}">${s}</button>`)
                            .join(" ")}</td>
                    </tr>`;
                }).join("")}
            </tbody>
        </table>
        ${list.length ? "" : `<div class="empty">No reservations to show.</div>`}
    </section>`;
}


function requireAdmin() {
    if (!session || session.role !== "admin") {
        app.innerHTML = header() + `<main class="shell">
            <div class="notice error-box">
                <h2>Access denied</h2>
                <p>This page is only available to the library admin.</p>
                <button class="btn primary" data-page="login">Login</button>
            </div>
        </main>`;

        return false;
    }

    return true;
}
function render() {
    if (state.page.startsWith("admin-") || state.page === "book-edit") {
        if (!session || session.role !== "admin") {
            app.innerHTML = header() + `<main class="shell">
                <div class="notice error-box">
                    <h2>Access denied</h2>
                    <p>This page is only available to the library admin.</p>
                    <button class="btn primary" data-page="login">Login</button>
                </div>
            </main>`;

            return;
        }
    }

    let content = ({
        landing,
        catalog,
        "book-detail": bookDetail,
        login,
        checkout,
        "my-reservations": myReservations,
        "admin-books": adminBooks,
        "book-edit": bookEdit,
        "admin-reservations": adminReservations
    })[state.page]?.() || `<div class="empty">Page not found. <button class="btn" data-page="landing">Go home</button></div>`;

    app.innerHTML = header() + `<main class="shell">${content}</main>`;

    if (window.initPageMotion) {
        window.initPageMotion();
    }
}

app.addEventListener("click", e => {
    let p = e.target.closest("[data-page]");

    if (p) {
        e.preventDefault();

        let page = p.dataset.page;
        let params = {};

        if (p.dataset.id) {
            params.bookId = p.dataset.id;
        }

        if (page === "book-detail" && p.dataset.book) {
            params.bookId = p.dataset.book;
        }

        setPage(page, params);

        return;
    }

    let b = e.target.closest("[data-book]");

    if (b) {
        setPage("book-detail", {
            bookId: b.dataset.book
        });

        return;
    }

    let reserve = e.target.closest("[data-reserve]");

    if (reserve) {
        setPage("checkout", {
            bookId: reserve.dataset.reserve
        });

        return;
    }

    let edit = e.target.closest("[data-edit]");

    if (edit) {
        setPage("book-edit", {
            editId: edit.dataset.edit
        });

        return;
    }

    let del = e.target.closest("[data-delete]");

    if (del) {
        let id = Number(del.dataset.delete);

        if (reservations.some(r => r.bookId === id && !["cancelled", "returned"].includes(r.status))) {
            toast("This book has an active reservation and cannot be deleted.");
            return;
        }

        if (confirm("Delete this book from the catalogue?")) {
            books = books.filter(b => b.id !== id);
            persist();
            render();
        }

        return;
    }

    let cancel = e.target.closest("[data-cancel]");

    if (cancel) {
        if (confirm("Cancel this reservation?")) {
            let r = reservations.find(x => x.id === cancel.dataset.cancel);

            if (r && r.status === "pending") {
                r.status = "cancelled";

                persist();
                render();
            }
        }

        return;
    }

    let tab = e.target.closest("[data-tab]");

    if (tab) {
        state.loginTab = tab.dataset.tab;
        render();

        return;
    }

    let cat = e.target.closest("[data-category]");

    if (cat) {
        state.category = cat.dataset.category;
        state.search = "";

        setPage("catalog");

        return;
    }

    if (e.target.closest('[data-action="logout"]')) {
        session = null;
        persist();

        setPage("landing");
        toast("You have logged out.");
    }
});

app.addEventListener("submit", e => {
    e.preventDefault();

    let fd = new FormData(e.target);

    if (e.target.id === "heroSearch" || e.target.id === "catalogSearch") {
        state.search = fd.get("q").trim();
        setPage("catalog");

        return;
    }

    if (e.target.id === "authForm") {
        let email = fd.get("email").trim().toLowerCase();
        let password = fd.get("password");

        if (state.loginTab === "register") {
            if (users.some(u => u.email === email)) {
                $("#authError").textContent = "This email is already registered.";
                return;
            }

            let u = {
                id: "u" + Date.now(),
                name: fd.get("name").trim(),
                email,
                password,
                role: "student"
            };

            users.push(u);

            session = {
                id: u.id,
                name: u.name,
                email: u.email,
                role: u.role
            };
        } else {
            let u = users.find(u => u.email === email && u.password === password);

            if (!u) {
                $("#authError").textContent = "Email or password is incorrect.";
                return;
            }

            session = {
                id: u.id,
                name: u.name,
                email: u.email,
                role: u.role
            };
        }

        persist();
        setPage("catalog");
        toast("Welcome, " + session.name);

        return;
    }

    if (e.target.id === "checkoutForm") {
        let b = books.find(x => x.id === Number(state.bookId));

        if (!session) {
            setPage("login");
            return;
        }

        if (!b || b.availableCopies < 1) {
            toast("No copy is currently available.");

            setPage("book-detail", {
                bookId: state.bookId
            });

            return;
        }

        if (activeReservations().length >= 3) {
            toast("You can have at most 3 active reservations.");
            return;
        }

        let d = new Date(fd.get("pickup") + "T00:00:00");
        let tomorrow = new Date();

        tomorrow.setHours(0, 0, 0, 0);
        tomorrow.setDate(tomorrow.getDate() + 1);

        let max = new Date(tomorrow);
        max.setDate(max.getDate() + 6);

        if (d < tomorrow || d > max) {
            toast("Pick-up must be between tomorrow and 7 days from today.");
            return;
        }


        reservations.push({
            id: "R" + Date.now(),
            userId: session.id,
            bookId: b.id,
            pickupDate: fd.get("pickup"),
            status: "pending",
            createdAt: new Date().toISOString()
        });
        

        persist();
        setPage("my-reservations");
        toast("Reservation confirmed.");

        return;
    }

    if (e.target.id === "bookForm") {
        let total = Number(fd.get("totalCopies"));
        let available = Number(fd.get("availableCopies"));

        if (available > total) {
            $("#bookError").textContent = "Available copies cannot exceed total copies.";
            return;
        }

        let item = {
            id: state.editId ? Number(state.editId) : Math.max(0, ...books.map(b => b.id)) + 1,
            title: fd.get("title").trim(),
            author: fd.get("author").trim(),
            category: fd.get("category"),
            summary: fd.get("summary").trim(),
            coverUrl: fd.get("coverUrl").trim(),
            totalCopies: total,
            availableCopies: available
        };

        if (state.editId) {
            books = books.map(b => b.id === item.id ? { ...b, ...item } : b);
        } else {
            books.push(item);
        }

        persist();
        setPage("admin-books");
        toast("Book saved.");

        return;
    }
});

app.addEventListener("change", e => {
    if (e.target.id === "categoryFilter") {
        state.category = e.target.value;
        render();
    }

    if (e.target.id === "availabilityFilter") {
        state.availability = e.target.value;
        render();
    }

    if (e.target.id === "sortFilter") {
        state.sort = e.target.value;
        render();
    }
    if (e.target.dataset.status) {
        let r = reservations.find(x => x.id === e.target.dataset.status);
        if (!r) return;

        let previous = r.status;
        let next = e.target.value;

        if (previous === "cancelled" || previous === "returned") {
            toast("This reservation is already closed.");
            render();
            return;
        }

        const holding = ["ready", "collected"];
        const b = books.find(x => x.id === r.bookId);

        if (!holding.includes(previous) && holding.includes(next)) {
            if (!b || b.availableCopies < 1) {
                toast("No copies left for this book.");
                render();
                return;
            }
            b.availableCopies--;
        }

        if (holding.includes(previous) && !holding.includes(next)) {
            if (b) b.availableCopies = Math.min(b.totalCopies, b.availableCopies + 1);
        }

        r.status = next;
        persist();
        render();
        toast("Reservation status updated.");
    }
});

window.addEventListener("storage", () => {
    books = read(STORE.books, seedBooks);
    users = read(STORE.users, window.SEED_USERS);
    reservations = read(STORE.reservations, []);

    render();
});

render();

function hideBookLoader() {
    const loader = document.getElementById("bookLoader");

    if (!loader) {
        return;
    }

    setTimeout(() => {
        loader.classList.add("hide");

        setTimeout(() => {
            loader.remove();
        }, 900);
    }, 1800);
}

if (document.readyState === "complete") {
    hideBookLoader();
} else {
    window.addEventListener("load", hideBookLoader, {
        once: true
    });
}
    app.addEventListener("click", e => {
    const btn = e.target.closest("button[data-status]");
    if (btn) btn.dispatchEvent(new Event("change", { bubbles: true }));
});

app.addEventListener("change", e => {
    if (e.target.id === "statusFilter") {
        state.statusFilter = e.target.value;
        render();
    }
});

app.addEventListener("input", e => {
    if (e.target.id !== "adminSearch") return;
    const q = e.target.value.toLowerCase();
    document.querySelectorAll("[data-row]").forEach(row => row.hidden = !row.dataset.row.includes(q));
});
