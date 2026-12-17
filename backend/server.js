require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const {
    getDb,
    resetDemoDatabase,
    computeTieredFine,
    validateIsbn,
    WING_DEFINITIONS,
    DB_FILE
} = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "bibliopulse_sql_secret_2026";
const FRONTEND_DIR = path.resolve(__dirname, "../frontend");

app.use(cors());
app.use(express.json());
app.use(express.static(FRONTEND_DIR));

// Initialize SQLite database & seed data on startup
const db = getDb();


// ===============================
// HEALTH & SYSTEM STATUS
// ===============================

app.get("/api/health", (req, res) => {
    const bookCount = db.prepare("SELECT COUNT(*) AS count FROM books").get().count;
    const loanCount = db.prepare("SELECT COUNT(*) AS count FROM loans").get().count;
    res.json({
        status: "online",
        database: "SQLite Relational SQL (library.db)",
        dbPath: path.basename(DB_FILE),
        totalTitles: bookCount,
        totalLoans: loanCount,
        timestamp: new Date().toISOString()
    });
});


// ===============================
// BOOKS CATALOG CRUD
// ===============================

app.get("/api/books", (req, res) => {
    const rows = db.prepare("SELECT * FROM books ORDER BY id DESC").all();
    res.json(rows);
});

app.get("/api/books/:id", (req, res) => {
    const book = db.prepare("SELECT * FROM books WHERE id = ?").get(req.params.id);
    if (!book) {
        return res.status(404).json({ message: "Book Not Found" });
    }
    const loans = db
        .prepare(
            `SELECT l.*, m.full_name AS member_name, m.member_code, m.department
             FROM loans l
             JOIN members m ON l.member_id = m.id
             WHERE l.book_id = ?
             ORDER BY l.id DESC`
        )
        .all(req.params.id);

    res.json({ ...book, loans, isbnValidation: validateIsbn(book.isbn) });
});

app.post("/api/books", (req, res) => {
    const {
        title,
        author,
        isbn = "9780134685991",
        category = "Algorithms & CS",
        rack_wing = "Rack A - Algorithms & CS",
        shelf_slot,
        total_copies = 3,
        published_year = 2024,
        synopsis = "Cataloged technical volume available for campus circulation."
    } = req.body || {};

    if (!title || !author) {
        return res.status(400).json({ message: "Title and author are required" });
    }

    const prefix = rack_wing.split(" ")[1] || "A";
    const slot = shelf_slot || `${prefix}-${Math.floor(10 + Math.random() * 14)}`;
    const copies = Math.max(Number(total_copies) || 3, 1);
    const code = `LIB-${Math.floor(1100 + Math.random() * 8800)}`;

    const result = db
        .prepare(
            `INSERT INTO books
             (book_code, isbn, title, author, category, rack_wing, shelf_slot, total_copies, available_copies, published_year, synopsis)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
            code,
            String(isbn).trim(),
            String(title).trim(),
            String(author).trim(),
            category,
            rack_wing,
            slot,
            copies,
            copies,
            Number(published_year) || 2024,
            String(synopsis).trim()
        );

    const created = db.prepare("SELECT * FROM books WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(created);
});

app.put("/api/books/:id", (req, res) => {
    const existing = db.prepare("SELECT * FROM books WHERE id = ?").get(req.params.id);
    if (!existing) {
        return res.status(404).json({ message: "Book Not Found" });
    }

    const totalCopies = Math.max(Number(req.body.total_copies ?? existing.total_copies), 1);
    const availCopies = Math.min(
        Math.max(Number(req.body.available_copies ?? existing.available_copies), 0),
        totalCopies
    );

    db.prepare(
        `UPDATE books
         SET title = ?, author = ?, category = ?, rack_wing = ?, shelf_slot = ?,
             total_copies = ?, available_copies = ?, synopsis = ?
         WHERE id = ?`
    ).run(
        req.body.title ?? existing.title,
        req.body.author ?? existing.author,
        req.body.category ?? existing.category,
        req.body.rack_wing ?? existing.rack_wing,
        req.body.shelf_slot ?? existing.shelf_slot,
        totalCopies,
        availCopies,
        req.body.synopsis ?? existing.synopsis,
        req.params.id
    );

    const updated = db.prepare("SELECT * FROM books WHERE id = ?").get(req.params.id);
    res.json(updated);
});

app.delete("/api/books/:id", (req, res) => {
    const existing = db.prepare("SELECT * FROM books WHERE id = ?").get(req.params.id);
    if (!existing) {
        return res.status(404).json({ message: "Book Not Found" });
    }
    db.prepare("DELETE FROM books WHERE id = ?").run(req.params.id);
    res.json({ message: "Book removed from SQL database" });
});


// ===============================
// MEMBERS & SHELF MATRIX
// ===============================

app.get("/api/members", (req, res) => {
    const rows = db.prepare("SELECT * FROM members ORDER BY id ASC").all();
    res.json(rows);
});

app.get("/api/shelves", (req, res) => {
    const books = db.prepare("SELECT * FROM books ORDER BY shelf_slot ASC").all();
    const payload = WING_DEFINITIONS.map((wing) => {
        const wingBooks = books.filter((b) => b.rack_wing === wing.name);
        const slots = [];
        for (let i = 1; i <= wing.totalSlots; i++) {
            const slotCode = `${wing.code}-${String(i).padStart(2, "0")}`;
            const matched = wingBooks.find((b) => b.shelf_slot === slotCode);
            slots.push({
                slotCode,
                occupied: Boolean(matched),
                bookId: matched ? matched.id : null,
                bookCode: matched ? matched.book_code : null,
                title: matched ? matched.title : null,
                availableCopies: matched ? matched.available_copies : 0,
                totalCopies: matched ? matched.total_copies : 0
            });
        }
        return {
            ...wing,
            occupiedSlots: slots.filter((s) => s.occupied).length,
            slots
        };
    });
    res.json(payload);
});


// ===============================
// CIRCULATION & LOANS LEDGER
// ===============================

app.get("/api/loans", (req, res) => {
    const loans = db
        .prepare(
            `SELECT l.*, b.title AS book_title, b.book_code, b.isbn, b.rack_wing,
                    m.full_name AS member_name, m.member_code, m.department, m.member_type,
                    CAST(MAX(0, julianday('now') - julianday(l.due_date)) AS INTEGER) AS days_overdue
             FROM loans l
             JOIN books b ON l.book_id = b.id
             JOIN members m ON l.member_id = m.id
             ORDER BY l.id DESC`
        )
        .all();
    res.json(loans);
});

app.post("/api/loans/issue", (req, res) => {
    const { book_id, member_id, days = 14, notes = "Standard library circulation" } = req.body || {};
    if (!book_id || !member_id) {
        return res.status(400).json({ message: "Select both a book and a member" });
    }

    const book = db.prepare("SELECT * FROM books WHERE id = ?").get(book_id);
    if (!book) {
        return res.status(404).json({ message: "Book Not Found" });
    }
    if (book.available_copies <= 0) {
        return res.status(409).json({ message: `No available copies of '${book.title}'` });
    }

    const loanDays = Number(days);
    const now = new Date();
    const due = new Date(now.getTime() + loanDays * 86400000);
    const status = loanDays < 0 ? "Overdue" : "Issued";
    const fine = loanDays < 0 ? computeTieredFine(Math.abs(loanDays)).fineAmount : 0;
    const loanCode = `LN-${Math.floor(5100 + Math.random() * 4800)}`;

    db.prepare(
        `INSERT INTO loans (loan_code, book_id, member_id, issued_at, due_date, status, fine_amount, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
        loanCode,
        book_id,
        member_id,
        now.toISOString().slice(0, 19).replace("T", " "),
        due.toISOString().slice(0, 19).replace("T", " "),
        status,
        fine,
        notes
    );

    db.prepare("UPDATE books SET available_copies = available_copies - 1 WHERE id = ?").run(book_id);

    res.status(201).json({
        message: `Issued '${book.title}' (${loanCode})`,
        loanCode
    });
});

app.put("/api/loans/:id/return", (req, res) => {
    const loan = db.prepare("SELECT * FROM loans WHERE id = ?").get(req.params.id);
    if (!loan) {
        return res.status(404).json({ message: "Loan record not found" });
    }
    if (loan.status === "Returned") {
        return res.status(400).json({ message: "Book already returned" });
    }

    const dueMs = new Date(String(loan.due_date).replace(" ", "T")).getTime();
    const daysOverdue = Math.max(Math.floor((Date.now() - dueMs) / 86400000), 0);
    const fineInfo = computeTieredFine(daysOverdue);

    db.prepare(
        "UPDATE loans SET status = 'Returned', returned_at = datetime('now'), fine_amount = ? WHERE id = ?"
    ).run(fineInfo.fineAmount, req.params.id);

    db.prepare(
        `UPDATE books
         SET available_copies = MIN(total_copies, available_copies + 1)
         WHERE id = ?`
    ).run(loan.book_id);

    res.json({
        message: "Book returned & inventory updated in SQL",
        fineAmount: fineInfo.fineAmount,
        tier: fineInfo.tier
    });
});


// ===============================
// LIVE ISBN & FINE UTILITIES
// ===============================

app.get("/api/tools/validate-isbn", (req, res) => {
    res.json(validateIsbn(req.query.isbn || ""));
});

app.post("/api/tools/calculate-fine", (req, res) => {
    res.json(computeTieredFine(req.body?.daysOverdue ?? 0));
});


// ===============================
// LIVE SQL DATABASE INSPECTOR (READ-ONLY)
// ===============================

app.get("/api/sql/tables", (req, res) => {
    const tables = ["books", "members", "loans", "staff"];
    const summary = tables.map((name) => {
        const count = db.prepare(`SELECT COUNT(*) AS count FROM ${name}`).get().count;
        return { table: name, rows: count };
    });
    res.json(summary);
});

app.post("/api/sql/query", (req, res) => {
    const sql = String(req.body?.sql || "").trim();
    if (!/^SELECT\s+/i.test(sql) || /;/.test(sql.replace(/;\s*$/, ""))) {
        return res.status(400).json({
            message: "Read-only SQL Inspector only allows single SELECT queries."
        });
    }
    try {
        const rows = db.prepare(sql).all();
        res.json({ rowCount: rows.length, rows });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});


// ===============================
// SIMULATE CHECKOUT & RESET
// ===============================

app.post("/api/simulate", (req, res) => {
    const availBooks = db.prepare("SELECT * FROM books WHERE available_copies > 0").all();
    const members = db.prepare("SELECT * FROM members").all();
    if (availBooks.length === 0 || members.length === 0) {
        return res.status(400).json({ message: "No available books or members to simulate" });
    }

    const book = availBooks[Math.floor(Math.random() * availBooks.length)];
    const member = members[Math.floor(Math.random() * members.length)];
    const isOverdue = Math.random() < 0.35;
    const daysOffset = isOverdue ? -(2 + Math.floor(Math.random() * 5)) : 14;
    const now = new Date();
    const due = new Date(now.getTime() + daysOffset * 86400000);
    const status = isOverdue ? "Overdue" : "Issued";
    const fine = isOverdue ? computeTieredFine(Math.abs(daysOffset)).fineAmount : 0;
    const loanCode = `LN-${Math.floor(5200 + Math.random() * 4700)}`;

    db.prepare(
        `INSERT INTO loans (loan_code, book_id, member_id, issued_at, due_date, status, fine_amount, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
        loanCode,
        book.id,
        member.id,
        now.toISOString().slice(0, 19).replace("T", " "),
        due.toISOString().slice(0, 19).replace("T", " "),
        status,
        fine,
        "Simulated circulation kiosk transaction"
    );

    db.prepare("UPDATE books SET available_copies = available_copies - 1 WHERE id = ?").run(book.id);

    res.status(201).json({
        message: `${member.full_name} checked out '${book.title}' (${status})`,
        loanCode,
        status
    });
});

app.post("/api/reset", (req, res) => {
    resetDemoDatabase();
    res.json({ message: "SQL database restored to baseline dataset" });
});


// ===============================
// STAFF AUTH (JWT + BCRYPT)
// ===============================

app.post("/api/login", async (req, res) => {
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = String(req.body?.password || "");

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const staff = db.prepare("SELECT * FROM staff WHERE email = ?").get(email);
        if (!staff) {
            return res.status(404).json({ message: "Librarian account not found" });
        }

        const valid = await bcrypt.compare(password, staff.password_hash);
        if (!valid) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const token = jwt.sign(
            { userId: staff.id, role: staff.role },
            JWT_SECRET,
            { expiresIn: "4h" }
        );

        res.json({
            message: "Librarian Login Successful",
            token,
            user: {
                id: staff.id,
                name: staff.name,
                email: staff.email,
                role: staff.role,
                department: staff.department
            }
        });
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: "Login failed" });
    }
});

app.post("/api/users/register", async (req, res) => {
    try {
        const name = String(req.body?.name || "").trim();
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = String(req.body?.password || "");
        const role = req.body?.role || "Assistant Librarian";
        const department = req.body?.department || "Central Technical Library";

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required" });
        }

        const exists = db.prepare("SELECT id FROM staff WHERE email = ?").get(email);
        if (exists) {
            return res.status(409).json({ message: "Staff account already exists" });
        }

        const hash = await bcrypt.hash(password, 10);
        db.prepare(
            "INSERT INTO staff (name, email, password_hash, role, department) VALUES (?, ?, ?, ?, ?)"
        ).run(name, email, hash, role, department);

        res.status(201).json({
            message: "Librarian Registered Successfully",
            user: { name, email, role, department }
        });
    } catch (error) {
        console.error("Register Error:", error);
        res.status(500).json({ message: "Registration failed" });
    }
});


// ===============================
// START SERVER
// ===============================

app.listen(PORT, () => {
    console.log(`BiblioPulse HTML+CSS+SQL Server running on http://localhost:${PORT}`);
    console.log(`SQLite Database File: ${DB_FILE}`);
});
