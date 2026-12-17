-- ============================================================================
-- BiblioPulse Command Center — Relational SQL Seed Dataset
-- ============================================================================

DELETE FROM loans;
DELETE FROM books;
DELETE FROM members;
DELETE FROM staff;

-- Demo Librarian Account (password: biblio123)
INSERT INTO staff (name, email, password_hash, role, department) VALUES
('Dr. Kavya Deshpande', 'librarian@bibliopulse.edu', '$2b$10$tn2B4DDlmu//iAdkUZdQFeQi200mpSy1yZJG92EjelIuH11K1nntW', 'Chief Librarian', 'Central Technical Library');

-- Library Books Catalog
INSERT INTO books (book_code, isbn, title, author, category, rack_wing, shelf_slot, total_copies, available_copies, published_year, synopsis) VALUES
('LIB-1001', '9780132350884', 'Clean Code: Agile Software Craftsmanship', 'Robert C. Martin', 'Software Engineering', 'Rack A - Algorithms & CS', 'A-01', 5, 3, 2008, 'Principles, patterns, and practices for writing maintainable, clean production code.'),
('LIB-1002', '9781449373320', 'Designing Data-Intensive Applications', 'Martin Kleppmann', 'Systems & Cloud', 'Rack C - Systems & Cloud', 'C-01', 4, 2, 2017, 'Deep architectural dive into distributed databases, replication, partitioning, and stream processing.'),
('LIB-1003', '9780262046305', 'Introduction to Algorithms (CLRS, 4th Ed.)', 'Thomas H. Cormen et al.', 'Algorithms & CS', 'Rack A - Algorithms & CS', 'A-02', 6, 4, 2022, 'Comprehensive reference covering graph algorithms, dynamic programming, and NP-completeness.'),
('LIB-1004', '9780262035613', 'Deep Learning', 'Ian Goodfellow, Yoshua Bengio', 'AI & Data Science', 'Rack B - AI & Data', 'B-01', 4, 3, 2016, 'Foundational textbook on neural networks, optimization, CNNs, and generative models.'),
('LIB-1005', '9781119800361', 'Operating System Concepts (10th Ed.)', 'Abraham Silberschatz', 'Systems & Cloud', 'Rack C - Systems & Cloud', 'C-02', 5, 4, 2021, 'Processes, CPU scheduling, deadlocks, virtual memory, and kernel architecture.'),
('LIB-1006', '9780132126953', 'Computer Networks (5th Ed.)', 'Andrew S. Tanenbaum', 'Systems & Cloud', 'Rack C - Systems & Cloud', 'C-03', 4, 3, 2011, 'Protocol layers from physical optics and MAC switching to TCP congestion control and TLS.'),
('LIB-1007', '9781492032649', 'Hands-On Machine Learning', 'Aurelien Geron', 'AI & Data Science', 'Rack B - AI & Data', 'B-02', 5, 3, 2022, 'End-to-end applied ML workflows, transformers, and production deployment.'),
('LIB-1008', '9780078022159', 'Database System Concepts (7th Ed.)', 'Avi Silberschatz, Henry Korth', 'Algorithms & CS', 'Rack A - Algorithms & CS', 'A-03', 4, 4, 2019, 'Relational algebra, B+ tree indexing, ACID transactions, and query optimization.'),
('LIB-1009', '9780980200447', 'Linear Algebra Done Right', 'Sheldon Axler', 'Mathematics & Reference', 'Rack D - Reference & Math', 'D-01', 3, 2, 2024, 'Vector spaces, eigenvalues, and inner-product operators without heavy determinant reliance.'),
('LIB-1010', '9780134685991', 'Effective Java (3rd Ed.)', 'Joshua Bloch', 'Software Engineering', 'Rack A - Algorithms & CS', 'A-04', 4, 3, 2018, 'Best practices for modern Java concurrency, streams, generics, and API design.'),
('LIB-1011', '9781491950357', 'Building Microservices (2nd Ed.)', 'Sam Newman', 'Systems & Cloud', 'Rack C - Systems & Cloud', 'C-04', 3, 2, 2021, 'Service decomposition, API gateways, observability, and resilient distributed workflows.'),
('LIB-1012', '9781718502703', 'Python Crash Course (3rd Ed.)', 'Eric Matthes', 'Software Engineering', 'Rack B - AI & Data', 'B-03', 6, 5, 2023, 'Fast-paced project guide to Python data structures, Flask APIs, and automation.');

-- Campus Library Members
INSERT INTO members (member_code, full_name, email, department, member_type, max_books) VALUES
('MEM-201', 'Aarav Kulkarni', 'aarav.k@jit.edu', 'Computer Science (CSE)', 'Student', 4),
('MEM-202', 'Sneha Nair', 'sneha.n@jit.edu', 'AI & Machine Learning', 'Student', 4),
('MEM-203', 'Prof. Raghavendra Rao', 'r.rao@jit.edu', 'Information Science', 'Faculty', 8),
('MEM-204', 'Diya Deshmukh', 'diya.d@jit.edu', 'Data Science', 'Student', 4),
('MEM-205', 'Karan Verma', 'karan.v@jit.edu', 'Electronics & Comm.', 'Student', 4),
('MEM-206', 'Dr. Meenakshi Iyer', 'm.iyer@jit.edu', 'Mathematics', 'Researcher', 6);

-- Sample Circulation Loans
INSERT INTO loans (loan_code, book_id, member_id, issued_at, due_date, returned_at, status, fine_amount, notes) VALUES
('LN-5001', 1, 1, datetime('now', '-18 days'), datetime('now', '-4 days'), NULL, 'Overdue', 60.00, 'Automated reminder dispatched to student email'),
('LN-5002', 2, 2, datetime('now', '-5 days'), datetime('now', '+9 days'), NULL, 'Issued', 0.00, 'Semester mini-project reference'),
('LN-5003', 3, 3, datetime('now', '-3 days'), datetime('now', '+25 days'), NULL, 'Issued', 0.00, 'Faculty course preparation copy'),
('LN-5004', 4, 4, datetime('now', '-21 days'), datetime('now', '-7 days'), NULL, 'Overdue', 125.00, 'Overdue > 5 days; escalated daily fine rate'),
('LN-5005', 7, 5, datetime('now', '-2 days'), datetime('now', '+12 days'), NULL, 'Issued', 0.00, 'Standard 14-day student circulation'),
('LN-5006', 9, 6, datetime('now', '-12 days'), datetime('now', '+2 days'), NULL, 'Issued', 0.00, 'Research reading room loan'),
('LN-5007', 12, 1, datetime('now', '-20 days'), datetime('now', '-6 days'), datetime('now', '-7 days'), 'Returned', 0.00, 'Returned on time in good condition');
