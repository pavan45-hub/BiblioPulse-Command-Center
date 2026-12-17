const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const ROOT_DIR = path.resolve(__dirname, "..");
const DB_DIR = path.join(ROOT_DIR, "database");
const DB_FILE = path.resolve(__dirname, process.env.DB_PATH || "../database/library.db");
const SCHEMA_FILE = path.join(DB_DIR, "schema.sql");
const SEED_FILE = path.join(DB_DIR, "seed.sql");

let dbInstance = null;

const WING_DEFINITIONS = [
    { name: "Rack A - Algorithms & CS", code: "A", floor: "Level 1 - North Wing", totalSlots: 8 },
    { name: "Rack B - AI & Data", code: "B", floor: "Level 2 - Innovation Bay", totalSlots: 8 },
    { name: "Rack C - Systems & Cloud", code: "C", floor: "Level 2 - East Wing", totalSlots: 8 },
    { name: "Rack D - Reference & Math", code: "D", floor: "Level 3 - Quiet Archive", totalSlots: 6 }
];

function getDb() {
    if (dbInstance) return dbInstance;

    if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
    }

    dbInstance = new DatabaseSync(DB_FILE);
    dbInstance.exec("PRAGMA foreign_keys = ON;");

    const schemaSql = fs.readFileSync(SCHEMA_FILE, "utf8");
    dbInstance.exec(schemaSql);

    const bookCount = dbInstance.prepare("SELECT COUNT(*) AS count FROM books").get().count;
    if (bookCount === 0) {
        const seedSql = fs.readFileSync(SEED_FILE, "utf8");
        dbInstance.exec(seedSql);
    }

    return dbInstance;
}

function resetDemoDatabase() {
    const db = getDb();
    db.exec(`
        DELETE FROM loans;
        DELETE FROM books;
        DELETE FROM members;
        DELETE FROM staff;
        DELETE FROM sqlite_sequence WHERE name IN ('loans', 'books', 'members', 'staff');
    `);
    const seedSql = fs.readFileSync(SEED_FILE, "utf8");
    db.exec(seedSql);
}

function computeTieredFine(daysOverdue) {
    const days = Math.max(Number(daysOverdue) || 0, 0);
    if (days === 0) {
        return { daysOverdue: 0, fineAmount: 0, tier: "On Time" };
    }
    if (days <= 5) {
        return { daysOverdue: days, fineAmount: days * 15, tier: "Standard Tier (₹15/day)" };
    }
    const fineAmount = 5 * 15 + (days - 5) * 25;
    return { daysOverdue: days, fineAmount, tier: "Escalated Tier (₹25/day)" };
}

function validateIsbn(raw) {
    const clean = String(raw || "").replace(/[\s-]+/g, "").toUpperCase();
    if (/^\d{13}$/.test(clean)) {
        let sum = 0;
        for (let i = 0; i < 12; i++) {
            const d = Number(clean[i]);
            sum += i % 2 === 0 ? d : d * 3;
        }
        const expected = (10 - (sum % 10)) % 10;
        const valid = expected === Number(clean[12]);
        return {
            valid,
            format: "ISBN-13",
            callNumber: valid ? `QA-${clean.slice(3, 6)}.${clean.slice(9, 12)}` : "INVALID",
            message: valid
                ? "Valid ISBN-13 checksum verified"
                : `Invalid ISBN-13 check digit (expected ${expected})`
        };
    }
    if (/^[\d]{9}[\dX]$/.test(clean)) {
        let sum = 0;
        for (let i = 0; i < 10; i++) {
            const v = clean[i] === "X" ? 10 : Number(clean[i]);
            sum += v * (10 - i);
        }
        const valid = sum % 11 === 0;
        return {
            valid,
            format: "ISBN-10",
            callNumber: valid ? `QA-${clean.slice(0, 3)}.${clean.slice(6, 9)}` : "INVALID",
            message: valid ? "Valid ISBN-10 checksum verified" : "Invalid ISBN-10 checksum"
        };
    }
    return {
        valid: false,
        format: "Unknown",
        callNumber: "INVALID",
        message: "Enter a 10-digit or 13-digit ISBN"
    };
}

module.exports = {
    getDb,
    resetDemoDatabase,
    computeTieredFine,
    validateIsbn,
    WING_DEFINITIONS,
    DB_FILE
};
