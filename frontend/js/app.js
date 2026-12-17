const API_BASE = window.location.port === "3000" ? "" : "http://localhost:3000";

const BOOK_PRESETS = {
    distributed: {
        title: "Distributed Systems: Principles and Paradigms",
        author: "Andrew S. Tanenbaum",
        isbn: "9780132392273",
        category: "Systems & Cloud",
        rack_wing: "Rack C - Systems & Cloud",
        total_copies: 4,
        published_year: 2023,
        synopsis: "Consensus, Raft/Paxos replication, RPC communication, and fault-tolerant architectures."
    },
    llm: {
        title: "Build a Large Language Model (From Scratch)",
        author: "Sebastian Raschka",
        isbn: "9781633437166",
        category: "AI & Data Science",
        rack_wing: "Rack B - AI & Data",
        total_copies: 5,
        published_year: 2024,
        synopsis: "Attention mechanisms, transformer pretraining, tokenization, and instruction fine-tuning."
    },
    compiler: {
        title: "Compilers: Principles, Techniques, and Tools",
        author: "Alfred V. Aho, Jeffrey D. Ullman",
        isbn: "9780321486813",
        category: "Algorithms & CS",
        rack_wing: "Rack A - Algorithms & CS",
        total_copies: 3,
        published_year: 2020,
        synopsis: "Lexical analysis, LR parsing, syntax-directed translation, and code generation."
    }
};

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

async function apiRequest(path, options = {}) {
    const token = localStorage.getItem("biblio_token");
    const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
    };

    const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || `Request failed (${response.status})`);
    }
    return data;
}

function showToast(message, type = "info") {
    const el = document.getElementById("toastBanner");
    if (!el) return;
    el.textContent = message;
    el.className = `toast-banner visible ${type === "error" ? "error" : ""}`;
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => {
        el.classList.remove("visible");
    }, 3600);
}

function getSavedUser() {
    try {
        const raw = localStorage.getItem("biblio_user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function renderNavbar(activePage, dbOnline, health) {
    const nav = document.getElementById("navbar");
    if (!nav) return;

    const user = getSavedUser();
    const statusLabel = dbOnline
        ? `SQL Online · ${health?.totalTitles ?? 0} Titles`
        : "SQL Server Offline";

    nav.innerHTML = `
        <div class="topbar-left">
            <a href="index.html" class="brand-link">
                <span class="brand-mark" aria-hidden="true">
                    <svg viewBox="0 0 32 32" width="22" height="22" fill="none">
                        <path d="M5 9C5 7.9 5.9 7 7 7H15V25H7C5.9 25 5 24.1 5 23V9Z" stroke="#2DD4BF" stroke-width="2.2" stroke-linejoin="round"/>
                        <path d="M27 9C27 7.9 26.1 7 25 7H17V25H25C26.1 25 27 24.1 27 23V9Z" stroke="#38BDF8" stroke-width="2.2" stroke-linejoin="round"/>
                    </svg>
                </span>
                <span class="brand-text">
                    <strong>BiblioPulse</strong>
                    <small>HTML · CSS · SQL</small>
                </span>
            </a>
            <span class="system-pill ${dbOnline ? "online" : "offline"}">
                <span class="status-dot"></span>
                ${escapeHtml(statusLabel)}
            </span>
        </div>

        <div class="nav-links">
            <a href="index.html" class="${activePage === "dashboard" ? "active" : ""}">Command Center</a>
            <a href="catalog.html" class="${activePage === "catalog" ? "active" : ""}">Book Catalog</a>
            <a href="circulation.html" class="${activePage === "circulation" ? "active" : ""}">Circulation &amp; Fines</a>
            <a href="shelves.html" class="${activePage === "shelves" ? "active" : ""}">Shelf Matrix</a>
            <a href="sql-inspector.html" class="${activePage === "sql" ? "active" : ""}">SQL Inspector</a>
            ${
                user
                    ? `<div class="nav-user-group">
                           <span class="clinician-chip" title="${escapeHtml(user.email)}">${escapeHtml(user.name)}</span>
                           <button type="button" class="nav-btn-logout" id="btnLogout">Logout</button>
                       </div>`
                    : `<div class="nav-user-group">
                           <a href="login.html" class="${activePage === "login" ? "active" : ""}">Staff Login</a>
                           <a href="register.html" class="nav-cta">Register</a>
                       </div>`
            }
        </div>
    `;

    const logoutBtn = document.getElementById("btnLogout");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("biblio_token");
            localStorage.removeItem("biblio_user");
            showToast("Librarian signed out");
            setTimeout(() => window.location.reload(), 400);
        });
    }
}

function renderBookCardHtml(book) {
    const avail = Number(book.available_copies || 0);
    const total = Number(book.total_copies || 0);
    const tone = avail === 0 ? "critical" : avail === 1 ? "urgent" : "healthy";
    const availText = avail > 0 ? `${avail}/${total} Copies Available` : "All Checked Out";

    return `
        <article class="book-card tone-${tone}">
            <div class="book-main">
                <div class="case-top-meta">
                    <span class="case-code">${escapeHtml(book.book_code)}</span>
                    <span class="avail-pill ${tone}">${escapeHtml(availText)}</span>
                    <span class="ward-tag">${escapeHtml(book.rack_wing)} · <strong>${escapeHtml(book.shelf_slot)}</strong></span>
                    <span class="category-chip">${escapeHtml(book.category)}</span>
                </div>
                <h3>${escapeHtml(book.title)} <span class="patient-demographics">by ${escapeHtml(book.author)} (${escapeHtml(book.published_year)})</span></h3>
                <p class="case-symptoms">${escapeHtml(book.synopsis)}</p>
                <div class="vitals-strip">
                    <span><strong>ISBN:</strong> ${escapeHtml(book.isbn)}</span>
                    <span><strong>Shelf:</strong> ${escapeHtml(book.shelf_slot)}</span>
                    <span><strong>Checked Out:</strong> ${Math.max(total - avail, 0)}</span>
                </div>
            </div>
            <div class="case-actions">
                <button type="button" class="btn-advance js-quick-issue" data-id="${book.id}" ${avail <= 0 ? "disabled" : ""}>
                    ${avail > 0 ? "Quick Issue" : "Out of Stock"}
                </button>
                <a href="book-details.html?id=${book.id}" class="btn-dossier">View Dossier →</a>
                <button type="button" class="btn-remove js-delete-book" data-id="${book.id}">Remove</button>
            </div>
        </article>
    `;
}

function bindBookActions(container, members, onReload) {
    container.querySelectorAll(".js-quick-issue").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const bookId = Number(btn.dataset.id);
            const member = members[0];
            if (!member) return showToast("No registered borrowers", "error");
            try {
                const res = await apiRequest("/api/loans/issue", {
                    method: "POST",
                    body: JSON.stringify({
                        book_id: bookId,
                        member_id: member.id,
                        days: 14,
                        notes: `Quick issued to ${member.full_name}`
                    })
                });
                showToast(res.message);
                await onReload();
            } catch (err) {
                showToast(err.message, "error");
            }
        });
    });

    container.querySelectorAll(".js-delete-book").forEach((btn) => {
        btn.addEventListener("click", async () => {
            try {
                await apiRequest(`/api/books/${btn.dataset.id}`, { method: "DELETE" });
                showToast("Book removed from SQL database");
                await onReload();
            } catch (err) {
                showToast(err.message, "error");
            }
        });
    });
}

// ===============================
// PAGE CONTROLLERS
// ===============================

async function initDashboard() {
    let filterMode = "All";
    let state = { books: [], loans: [], members: [] };

    const user = getSavedUser();
    if (user) {
        const heroTitle = document.getElementById("heroTitle");
        if (heroTitle) heroTitle.textContent = `Welcome back, ${user.name}`;
    }

    async function load() {
        const [books, loans, members] = await Promise.all([
            apiRequest("/api/books"),
            apiRequest("/api/loans"),
            apiRequest("/api/members")
        ]);
        state = { books, loans, members };

        const totalVol = books.reduce((s, b) => s + Number(b.total_copies || 0), 0);
        const availVol = books.reduce((s, b) => s + Number(b.available_copies || 0), 0);
        const activeLoans = loans.filter((l) => l.status !== "Returned");
        const overdue = loans.filter((l) => l.status === "Overdue");
        const fines = activeLoans.reduce((s, l) => s + Number(l.fine_amount || 0), 0);

        document.getElementById("kpiTotalVolumes").textContent = totalVol;
        document.getElementById("kpiVolumesSub").textContent = `${books.length} catalog titles · ${availVol} free`;
        document.getElementById("kpiActiveLoans").textContent = activeLoans.length;
        document.getElementById("kpiMembersSub").textContent = `${members.length} registered borrowers`;
        document.getElementById("kpiOverdue").textContent = overdue.length;
        document.getElementById("kpiFines").textContent = `₹${fines.toFixed(0)}`;
        document.getElementById("availabilitySummary").textContent = `${availVol}/${totalVol} Available · ${activeLoans.length} Active Loans`;

        renderCategoryBars(books);
        renderPreview();
    }

    function renderCategoryBars(books) {
        const barsEl = document.getElementById("categoryBars");
        const totals = {};
        const avails = {};
        books.forEach((b) => {
            totals[b.category] = (totals[b.category] || 0) + Number(b.total_copies || 0);
            avails[b.category] = (avails[b.category] || 0) + Number(b.available_copies || 0);
        });
        barsEl.innerHTML = Object.keys(totals)
            .map((cat) => {
                const t = totals[cat] || 1;
                const a = avails[cat] || 0;
                const pct = Math.round((a / t) * 100);
                const tone = pct >= 65 ? "healthy" : pct >= 40 ? "urgent" : "critical";
                return `
                    <div>
                        <div class="ward-bar-meta">
                            <strong>${escapeHtml(cat)}</strong>
                            <span>${a} / ${t} copies free · <em>${pct}%</em></span>
                        </div>
                        <div class="ward-track"><div class="ward-fill ${tone}" style="width:${pct}%"></div></div>
                    </div>
                `;
            })
            .join("");
    }

    function renderPreview() {
        const listEl = document.getElementById("dashboardBooksList");
        const filtered = state.books.filter((b) => {
            if (filterMode === "Available") return Number(b.available_copies) > 0;
            if (filterMode === "Low Stock") return Number(b.available_copies) <= 1;
            return true;
        });
        document.getElementById("catalogPreviewHeading").textContent = `Catalog Preview (${filtered.length})`;
        listEl.innerHTML = filtered.length
            ? filtered.slice(0, 8).map(renderBookCardHtml).join("")
            : `<div class="empty-state">No volumes match this filter.</div>`;
        bindBookActions(listEl, state.members, load);
    }

    document.querySelectorAll("#dashboardFilters button").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll("#dashboardFilters button").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            filterMode = btn.dataset.filter;
            renderPreview();
        });
    });

    document.querySelectorAll(".preset-chip[data-preset]").forEach((chip) => {
        chip.addEventListener("click", () => {
            const p = BOOK_PRESETS[chip.dataset.preset];
            if (!p) return;
            document.getElementById("bookTitle").value = p.title;
            document.getElementById("bookAuthor").value = p.author;
            document.getElementById("bookIsbn").value = p.isbn;
            document.getElementById("bookCategory").value = p.category;
            document.getElementById("bookRack").value = p.rack_wing;
            document.getElementById("bookCopies").value = p.total_copies;
            document.getElementById("bookYear").value = p.published_year;
            document.getElementById("bookSynopsis").value = p.synopsis;
        });
    });

    document.getElementById("addBookForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const created = await apiRequest("/api/books", {
                method: "POST",
                body: JSON.stringify({
                    title: document.getElementById("bookTitle").value,
                    author: document.getElementById("bookAuthor").value,
                    isbn: document.getElementById("bookIsbn").value || "9780134685991",
                    category: document.getElementById("bookCategory").value,
                    rack_wing: document.getElementById("bookRack").value,
                    total_copies: document.getElementById("bookCopies").value,
                    published_year: document.getElementById("bookYear").value,
                    synopsis: document.getElementById("bookSynopsis").value
                })
            });
            e.target.reset();
            showToast(`Cataloged '${created.title}' (${created.book_code})`);
            await load();
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    document.getElementById("btnSimulate").addEventListener("click", async () => {
        try {
            const res = await apiRequest("/api/simulate", { method: "POST" });
            showToast(`Kiosk Event: ${res.message}`);
            await load();
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    document.getElementById("btnResetDemo").addEventListener("click", async () => {
        try {
            const res = await apiRequest("/api/reset", { method: "POST" });
            showToast(res.message);
            await load();
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    document.getElementById("isbnForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const isbn = document.getElementById("isbnToolInput").value;
        const out = document.getElementById("isbnToolOutput");
        try {
            const res = await apiRequest(`/api/tools/validate-isbn?isbn=${encodeURIComponent(isbn)}`);
            out.style.display = "flex";
            out.className = `tool-output ${res.valid ? "valid" : "invalid"}`;
            out.innerHTML = `<strong>${res.valid ? `✓ ${escapeHtml(res.callNumber)}` : "✕ Invalid"}</strong><span>${escapeHtml(res.message)}</span>`;
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    document.getElementById("fineForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const days = document.getElementById("fineDaysInput").value;
        const out = document.getElementById("fineToolOutput");
        try {
            const res = await apiRequest("/api/tools/calculate-fine", {
                method: "POST",
                body: JSON.stringify({ daysOverdue: Number(days) || 0 })
            });
            out.style.display = "flex";
            out.className = "tool-output valid";
            out.innerHTML = `<strong>₹${Number(res.fineAmount).toFixed(2)}</strong><span>${escapeHtml(res.tier)}</span>`;
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    await load();
}

async function initCatalog() {
    let state = { books: [], members: [] };

    async function load() {
        const [books, members] = await Promise.all([
            apiRequest("/api/books"),
            apiRequest("/api/members")
        ]);
        state = { books, members };
        render();
    }

    function render() {
        const q = document.getElementById("catalogSearch").value.toLowerCase().trim();
        const cat = document.getElementById("catalogCategory").value;
        const wing = document.getElementById("catalogWing").value;
        const avail = document.getElementById("catalogAvail").value;

        const filtered = state.books.filter((b) => {
            const matchQ =
                !q ||
                b.title.toLowerCase().includes(q) ||
                b.author.toLowerCase().includes(q) ||
                b.isbn.toLowerCase().includes(q) ||
                b.book_code.toLowerCase().includes(q);
            const matchCat = cat === "All" || b.category === cat;
            const matchWing = wing === "All" || b.rack_wing === wing;
            const matchAvail =
                avail === "All" ||
                (avail === "Available" && Number(b.available_copies) > 0) ||
                (avail === "Checked Out" && Number(b.available_copies) === 0);
            return matchQ && matchCat && matchWing && matchAvail;
        });

        document.getElementById("catalogPageHeading").textContent = `Full Book Catalog (${filtered.length})`;
        const listEl = document.getElementById("catalogBooksList");
        listEl.innerHTML = filtered.length
            ? filtered.map(renderBookCardHtml).join("")
            : `<div class="empty-state">No books match your search filters.</div>`;
        bindBookActions(listEl, state.members, load);
    }

    ["catalogSearch", "catalogCategory", "catalogWing", "catalogAvail"].forEach((id) => {
        document.getElementById(id).addEventListener("input", render);
        document.getElementById(id).addEventListener("change", render);
    });

    await load();
}

async function initCirculation() {
    let statusTab = "Active";
    let state = { books: [], members: [], loans: [] };

    async function load() {
        const [books, members, loans] = await Promise.all([
            apiRequest("/api/books"),
            apiRequest("/api/members"),
            apiRequest("/api/loans")
        ]);
        state = { books, members, loans };

        const bookSel = document.getElementById("issueBookSelect");
        const availBooks = books.filter((b) => Number(b.available_copies) > 0);
        bookSel.innerHTML =
            `<option value="">Choose book...</option>` +
            availBooks
                .map(
                    (b) =>
                        `<option value="${b.id}">${escapeHtml(b.book_code)} — ${escapeHtml(b.title)} (${b.available_copies} free)</option>`
                )
                .join("");

        const memSel = document.getElementById("issueMemberSelect");
        memSel.innerHTML =
            `<option value="">Choose member...</option>` +
            members
                .map(
                    (m) =>
                        `<option value="${m.id}">${escapeHtml(m.member_code)} — ${escapeHtml(m.full_name)} (${escapeHtml(m.member_type)})</option>`
                )
                .join("");

        renderLoans();
    }

    function renderLoans() {
        const visible = state.loans.filter((l) => {
            if (statusTab === "Active") return l.status !== "Returned";
            if (statusTab === "Overdue") return l.status === "Overdue";
            if (statusTab === "Returned") return l.status === "Returned";
            return true;
        });

        document.getElementById("circulationHeading").textContent = `Circulation Desk (${visible.length})`;
        const listEl = document.getElementById("loansList");
        if (!visible.length) {
            listEl.innerHTML = `<div class="empty-state">No circulation records in this view.</div>`;
            return;
        }

        listEl.innerHTML = visible
            .map((loan) => {
                const slug = (loan.status || "Issued").toLowerCase();
                return `
                    <article class="loan-card status-${slug}">
                        <div class="book-main">
                            <div class="case-top-meta">
                                <span class="case-code">${escapeHtml(loan.loan_code)}</span>
                                <span class="loan-pill ${slug}">${escapeHtml(loan.status)}</span>
                                <span class="ward-tag">${escapeHtml(loan.member_code)} · <strong>${escapeHtml(loan.member_name)}</strong> (${escapeHtml(loan.department)})</span>
                            </div>
                            <h3>${escapeHtml(loan.book_title)} <span class="patient-demographics">(${escapeHtml(loan.book_code)})</span></h3>
                            <p class="case-symptoms">${escapeHtml(loan.notes)}</p>
                            <div class="vitals-strip">
                                <span><strong>Due:</strong> ${escapeHtml(String(loan.due_date).slice(0, 10))}</span>
                                <span><strong>Days Overdue:</strong> ${loan.days_overdue ?? 0}</span>
                                <span><strong>Fine:</strong> ₹${Number(loan.fine_amount || 0).toFixed(2)}</span>
                            </div>
                        </div>
                        <div class="case-actions">
                            ${
                                loan.status !== "Returned"
                                    ? `<button type="button" class="btn-advance js-return-loan" data-id="${loan.id}">Process Return</button>`
                                    : `<span class="returned-badge">Settled</span>`
                            }
                        </div>
                    </article>
                `;
            })
            .join("");

        listEl.querySelectorAll(".js-return-loan").forEach((btn) => {
            btn.addEventListener("click", async () => {
                try {
                    const res = await apiRequest(`/api/loans/${btn.dataset.id}/return`, { method: "PUT" });
                    showToast(`${res.message} — Fine: ₹${Number(res.fineAmount).toFixed(2)}`);
                    await load();
                } catch (err) {
                    showToast(err.message, "error");
                }
            });
        });
    }

    document.querySelectorAll("#loanFilterTabs button").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll("#loanFilterTabs button").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            statusTab = btn.dataset.status;
            renderLoans();
        });
    });

    document.getElementById("issueLoanForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const res = await apiRequest("/api/loans/issue", {
                method: "POST",
                body: JSON.stringify({
                    book_id: Number(document.getElementById("issueBookSelect").value),
                    member_id: Number(document.getElementById("issueMemberSelect").value),
                    days: Number(document.getElementById("issueDaysSelect").value),
                    notes: document.getElementById("issueNotesInput").value || "Issued at Circulation Desk"
                })
            });
            e.target.reset();
            showToast(res.message);
            await load();
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    await load();
}

async function initShelves() {
    const wings = await apiRequest("/api/shelves");
    const grid = document.getElementById("shelvesGrid");
    grid.innerHTML = wings
        .map(
            (wing) => `
            <section class="ward-panel">
                <div class="ward-panel-head">
                    <div>
                        <h2>${escapeHtml(wing.name)}</h2>
                        <span class="ward-floor">${escapeHtml(wing.floor)}</span>
                    </div>
                    <span class="capacity-pill">${wing.occupiedSlots}/${wing.totalSlots} Slots Filled</span>
                </div>
                <div class="beds-grid">
                    ${wing.slots
                        .map((slot) => {
                            const emptyStock = slot.occupied && slot.availableCopies === 0;
                            const cls = slot.occupied ? (emptyStock ? "occupied critical" : "occupied") : "available";
                            return `
                                <button type="button" class="bed-tile ${cls}" ${slot.bookId ? `data-book-id="${slot.bookId}"` : ""}>
                                    <span class="bed-code">${escapeHtml(slot.slotCode)}</span>
                                    <strong class="bed-occupant">${escapeHtml(slot.occupied ? slot.title : "Open Slot")}</strong>
                                    <small class="bed-sub">${slot.occupied ? `${escapeHtml(slot.bookCode)} · ${slot.availableCopies}/${slot.totalCopies} free` : "Ready for cataloging"}</small>
                                </button>
                            `;
                        })
                        .join("")}
                </div>
            </section>
        `
        )
        .join("");

    grid.querySelectorAll("[data-book-id]").forEach((tile) => {
        tile.addEventListener("click", () => {
            window.location.href = `book-details.html?id=${tile.dataset.bookId}`;
        });
    });
}

async function initSqlInspector() {
    const tables = await apiRequest("/api/sql/tables");
    document.getElementById("sqlTableCards").innerHTML = tables
        .map(
            (t) => `
            <div class="stat-card tone-teal">
                <div class="stat-header"><h3>SQL Table: ${escapeHtml(t.table)}</h3><span class="stat-badge"></span></div>
                <h2>${t.rows}</h2>
                <p class="stat-subtitle">Live relational rows</p>
            </div>
        `
        )
        .join("");

    async function runQuery(sql) {
        try {
            const res = await apiRequest("/api/sql/query", {
                method: "POST",
                body: JSON.stringify({ sql })
            });
            document.getElementById("sqlResultHeading").textContent = `Query Output (${res.rowCount} rows)`;
            const container = document.getElementById("sqlResultsContainer");
            if (!res.rows.length) {
                container.innerHTML = `<div class="empty-state">Query returned 0 rows.</div>`;
                return;
            }
            const cols = Object.keys(res.rows[0]);
            container.innerHTML = `
                <table class="sql-table">
                    <thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead>
                    <tbody>
                        ${res.rows
                            .map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(r[c])}</td>`).join("")}</tr>`)
                            .join("")}
                    </tbody>
                </table>
            `;
        } catch (err) {
            showToast(err.message, "error");
        }
    }

    document.querySelectorAll(".sql-preset").forEach((btn) => {
        btn.addEventListener("click", () => {
            const sql = btn.dataset.sql;
            document.getElementById("sqlQueryInput").value = sql;
            runQuery(sql);
        });
    });

    document.getElementById("sqlQueryForm").addEventListener("submit", (e) => {
        e.preventDefault();
        runQuery(document.getElementById("sqlQueryInput").value);
    });

    await runQuery(document.getElementById("sqlQueryInput").value);
}

async function initBookDetails() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (!id) {
        document.getElementById("dossierHero").innerHTML = `<div class="empty-state">No book ID provided.</div>`;
        return;
    }

    async function load() {
        const book = await apiRequest(`/api/books/${id}`);
        document.getElementById("dossierBookCode").textContent = book.book_code;
        const val = book.isbnValidation || {};

        document.getElementById("dossierHero").innerHTML = `
            <div class="case-top-meta">
                <span class="category-chip">${escapeHtml(book.category)}</span>
                <span class="ward-tag">${escapeHtml(book.rack_wing)} · Slot <strong>${escapeHtml(book.shelf_slot)}</strong></span>
                <span class="avail-pill ${val.valid ? "healthy" : "critical"}">${escapeHtml(val.format || "ISBN")}: ${escapeHtml(val.callNumber || "--")}</span>
            </div>
            <h1>${escapeHtml(book.title)} <span class="patient-demographics">by ${escapeHtml(book.author)} (${escapeHtml(book.published_year)})</span></h1>
            <p class="dossier-symptoms">${escapeHtml(book.synopsis)}</p>
            <div class="vitals-grid">
                <div class="vital-box"><span>ISBN</span><strong>${escapeHtml(book.isbn)}</strong></div>
                <div class="vital-box"><span>Available Copies</span><strong>${book.available_copies} / ${book.total_copies}</strong></div>
                <div class="vital-box"><span>Shelf Location</span><strong>${escapeHtml(book.shelf_slot)}</strong></div>
                <div class="vital-box"><span>Loan Events</span><strong>${(book.loans || []).length}</strong></div>
            </div>
        `;

        document.getElementById("detailWing").value = book.rack_wing;
        document.getElementById("detailSlot").value = book.shelf_slot;
        document.getElementById("detailCopies").value = book.total_copies;
        document.getElementById("detailSynopsis").value = book.synopsis;

        const historyEl = document.getElementById("dossierLoanHistory");
        historyEl.innerHTML = (book.loans || []).length
            ? book.loans
                  .map(
                      (l) => `
                <div class="timeline-item">
                    <span class="timeline-time">${escapeHtml(l.loan_code)} · ${escapeHtml(l.status)}</span>
                    <p>${escapeHtml(l.member_name)} (${escapeHtml(l.department)}) — Due ${escapeHtml(String(l.due_date).slice(0, 10))}</p>
                </div>
            `
                  )
                  .join("")
            : `<p class="case-symptoms">No circulation history recorded for this book yet.</p>`;
    }

    document.getElementById("editBookForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            await apiRequest(`/api/books/${id}`, {
                method: "PUT",
                body: JSON.stringify({
                    rack_wing: document.getElementById("detailWing").value,
                    shelf_slot: document.getElementById("detailSlot").value,
                    total_copies: Number(document.getElementById("detailCopies").value),
                    synopsis: document.getElementById("detailSynopsis").value
                })
            });
            showToast("SQL catalog record updated");
            await load();
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    await load();
}

function initLogin() {
    const errEl = document.getElementById("authError");

    async function doLogin(email, password) {
        errEl.classList.remove("visible");
        try {
            const data = await apiRequest("/api/login", {
                method: "POST",
                body: JSON.stringify({ email, password })
            });
            localStorage.setItem("biblio_token", data.token);
            localStorage.setItem("biblio_user", JSON.stringify(data.user));
            showToast(`Signed in as ${data.user.name}`);
            setTimeout(() => {
                window.location.href = "index.html";
            }, 500);
        } catch (err) {
            errEl.textContent = err.message;
            errEl.classList.add("visible");
        }
    }

    document.getElementById("loginForm").addEventListener("submit", (e) => {
        e.preventDefault();
        doLogin(
            document.getElementById("loginEmail").value,
            document.getElementById("loginPassword").value
        );
    });

    document.getElementById("btnDemoLogin").addEventListener("click", () => {
        document.getElementById("loginEmail").value = "librarian@bibliopulse.edu";
        document.getElementById("loginPassword").value = "biblio123";
        doLogin("librarian@bibliopulse.edu", "biblio123");
    });
}

function initRegister() {
    const errEl = document.getElementById("regError");
    const okEl = document.getElementById("regSuccess");

    document.getElementById("registerForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        errEl.classList.remove("visible");
        okEl.classList.remove("visible");
        try {
            const data = await apiRequest("/api/users/register", {
                method: "POST",
                body: JSON.stringify({
                    name: document.getElementById("regName").value,
                    email: document.getElementById("regEmail").value,
                    role: document.getElementById("regRole").value,
                    department: document.getElementById("regDept").value,
                    password: document.getElementById("regPassword").value
                })
            });
            okEl.textContent = data.message;
            okEl.classList.add("visible");
            showToast("Staff account created!");
            setTimeout(() => {
                window.location.href = "login.html";
            }, 900);
        } catch (err) {
            errEl.textContent = err.message;
            errEl.classList.add("visible");
        }
    });
}

// ===============================
// BOOTSTRAP
// ===============================

document.addEventListener("DOMContentLoaded", async () => {
    const page = document.body.dataset.page || "dashboard";
    let health = null;
    let online = false;

    try {
        health = await apiRequest("/api/health");
        online = health.status === "online";
    } catch {
        online = false;
    }

    renderNavbar(page, online, health);
    const errBanner = document.getElementById("backendErrorBanner");
    if (errBanner && !online) {
        errBanner.classList.add("visible");
    }

    try {
        if (page === "dashboard") await initDashboard();
        else if (page === "catalog") await initCatalog();
        else if (page === "circulation") await initCirculation();
        else if (page === "shelves") await initShelves();
        else if (page === "sql") await initSqlInspector();
        else if (page === "details") await initBookDetails();
        else if (page === "login") initLogin();
        else if (page === "register") initRegister();
    } catch (err) {
        console.error("Page initialization error:", err);
    }
});
