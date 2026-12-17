-- ============================================================================
-- BiblioPulse Command Center — Relational SQL Database Schema
-- ============================================================================

CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'Chief Librarian',
    department TEXT DEFAULT 'Central Technical Library',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_code TEXT NOT NULL UNIQUE,
    isbn TEXT NOT NULL,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    category TEXT NOT NULL,
    rack_wing TEXT NOT NULL,
    shelf_slot TEXT NOT NULL,
    total_copies INTEGER NOT NULL DEFAULT 3,
    available_copies INTEGER NOT NULL DEFAULT 3,
    published_year INTEGER DEFAULT 2024,
    synopsis TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_code TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    department TEXT NOT NULL,
    member_type TEXT DEFAULT 'Student',
    max_books INTEGER DEFAULT 4,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    loan_code TEXT NOT NULL UNIQUE,
    book_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    issued_at TEXT NOT NULL,
    due_date TEXT NOT NULL,
    returned_at TEXT,
    status TEXT NOT NULL DEFAULT 'Issued',
    fine_amount REAL NOT NULL DEFAULT 0.0,
    notes TEXT DEFAULT '',
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);
