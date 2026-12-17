# BiblioPulse Command Center (HTML5 + CSS3 + SQLite Database)

A full-stack **Smart Library Management System** built with pure **HTML5**, **CSS3**, **Vanilla JavaScript**, and a real **Relational SQLite Database** (`node:sqlite` + Express) so it runs immediately in VS Code with zero external setup.

## Project Structure

```text
bibliopulse-html-css-db/
├── database/
│   ├── schema.sql           # Relational SQL tables (staff, books, members, loans)
│   ├── seed.sql             # Realistic library catalog, members & loans dataset
│   └── library.db           # Auto-created SQLite database file on first start
├── backend/
│   ├── db.js                # Node built-in SQLite driver + ISBN/Fine logic
│   ├── server.js            # Express REST API + static HTML/CSS/JS server (port 3000)
│   ├── .env
│   └── package.json
├── frontend/
│   ├── index.html           # Command Center dashboard
│   ├── catalog.html         # Searchable & filterable Book Catalog
│   ├── circulation.html     # Issue / Return & Overdue Fine Ledger
│   ├── shelves.html         # Interactive Physical Shelf & Rack Matrix
│   ├── sql-inspector.html   # Live SQL Query Workbench (SELECT inspector)
│   ├── book-details.html    # Dedicated Book Dossier & Loan History
│   ├── login.html           # Staff JWT + bcrypt Login (with 1-click demo)
│   ├── register.html        # Staff Registration
│   ├── css/styles.css       # Complete CSS3 command-center stylesheet
│   └── js/app.js            # Vanilla JS API client & DOM controllers
└── .vscode/tasks.json       # One-click VS Code server task
```

## How to Run in VS Code

Open the `bibliopulse-html-css-db` folder in VS Code and run **one terminal**:

```powershell
cd backend
npm install
npm start
```

Then open **http://localhost:3000** in your browser! *(Also works if you open `frontend/index.html` with VS Code Live Server while the backend is running on port 3000.)*

## Demo Librarian Credentials
- **Email:** `librarian@bibliopulse.edu`
- **Password:** `biblio123`
- Or click **⚡ 1-Click Demo Librarian Login** on `login.html`.
