-- ============================================================
-- TargetLumina - Activity #3: database.sql
-- Import in phpMyAdmin (Import tab). Change the database name
-- below to YOUR OWN name, and use the same name in api/_db.php.
-- ============================================================

DROP DATABASE IF EXISTS targetlumina_db;
CREATE DATABASE targetlumina_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE targetlumina_db;

-- ------------------------------------------------------------
-- 1. employees  (also the login table: email + password + role)
-- ------------------------------------------------------------
CREATE TABLE employees (
  employee_id   INT AUTO_INCREMENT PRIMARY KEY,
  first_name    VARCHAR(50)  NOT NULL,
  last_name     VARCHAR(50)  NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,              -- bcrypt hash, never plain text
  role          ENUM('hr','supervisor','employee') NOT NULL,
  department    VARCHAR(100) NOT NULL,
  supervisor_id INT NULL,                           -- the employee's assigned supervisor
  FOREIGN KEY (supervisor_id) REFERENCES employees(employee_id)
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. rating_periods  (HR opens and closes these)
-- ------------------------------------------------------------
CREATE TABLE rating_periods (
  period_id   INT AUTO_INCREMENT PRIMARY KEY,
  period_name VARCHAR(100) NOT NULL,
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  status      ENUM('open','closed') NOT NULL DEFAULT 'open'
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. targets
-- ------------------------------------------------------------
CREATE TABLE targets (
  target_id         INT AUTO_INCREMENT PRIMARY KEY,
  employee_id       INT NOT NULL,
  period_id         INT NOT NULL,
  target_title      VARCHAR(150) NOT NULL,
  description       TEXT NULL,
  success_indicator VARCHAR(255) NOT NULL,
  target_date       DATE NOT NULL,
  status            ENUM('pending','in_progress','completed','rated') NOT NULL DEFAULT 'pending',
  FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE CASCADE,
  FOREIGN KEY (period_id)   REFERENCES rating_periods(period_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. accomplishments
-- ------------------------------------------------------------
CREATE TABLE accomplishments (
  accomplishment_id   INT AUTO_INCREMENT PRIMARY KEY,
  target_id           INT NOT NULL,
  description         TEXT NOT NULL,
  accomplishment_date DATE NOT NULL,
  evidence            VARCHAR(255) NULL,
  status              ENUM('draft','submitted') NOT NULL DEFAULT 'submitted',
  FOREIGN KEY (target_id) REFERENCES targets(target_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. ratings  (the KEY FEATURE: scores 1-5, average computed by PHP)
-- ------------------------------------------------------------
CREATE TABLE ratings (
  rating_id    INT AUTO_INCREMENT PRIMARY KEY,
  target_id    INT NOT NULL UNIQUE,                 -- one rating per target
  supervisor_id INT NOT NULL,                       -- who gave the rating
  quality      TINYINT NOT NULL,
  efficiency   TINYINT NOT NULL,
  timeliness   TINYINT NOT NULL,
  final_rating DECIMAL(3,2) NOT NULL,               -- average of the 3 scores
  adjective    ENUM('Outstanding','Very Satisfactory','Satisfactory','Unsatisfactory','Poor') NOT NULL,
  remarks      TEXT NULL,
  rated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_quality    CHECK (quality    BETWEEN 1 AND 5),
  CONSTRAINT chk_efficiency CHECK (efficiency BETWEEN 1 AND 5),
  CONSTRAINT chk_timeliness CHECK (timeliness BETWEEN 1 AND 5),
  FOREIGN KEY (target_id)     REFERENCES targets(target_id)     ON DELETE CASCADE,
  FOREIGN KEY (supervisor_id) REFERENCES employees(employee_id)
) ENGINE=InnoDB;

-- ============================================================
-- SAMPLE DATA
-- Passwords:  hr@lcc.edu = admin@123
--             supervisors = super@123
--             employees   = emp@123
-- ============================================================

-- id 1 = HR, id 2-3 = supervisors, id 4-6 = employees
INSERT INTO employees (employee_id, first_name, last_name, email, password, role, department, supervisor_id) VALUES
(1, 'Hannah', 'Reyes',   'hr@lcc.edu',       '$2y$10$AcrcgvtGyomyUdFkzYSHE.dO8GoKoVqJir7Rvax04H0TmcfgGgDJK', 'hr',         'Human Resources', NULL),
(2, 'Sam',    'Cruz',    'sam@lcc.edu',      '$2y$10$Ca6CKlwahknzM7Mg6uc14OIWEYU4HDjawQcmjsdtnhfXStRGDwZwy', 'supervisor', 'IT Department',   NULL),
(3, 'Sofia',  'Garcia',  'sofia@lcc.edu',    '$2y$10$Ca6CKlwahknzM7Mg6uc14OIWEYU4HDjawQcmjsdtnhfXStRGDwZwy', 'supervisor', 'Registrar',       NULL),
(4, 'Ethan',  'Lopez',   'ethan@lcc.edu',    '$2y$10$ExyFSsu24s4.SIK7GnX0M.qIKSATqFLAOUawzitS28E.shLHsi8wy', 'employee',   'IT Department',   2),
(5, 'Ella',   'Santos',  'ella@lcc.edu',     '$2y$10$ExyFSsu24s4.SIK7GnX0M.qIKSATqFLAOUawzitS28E.shLHsi8wy', 'employee',   'IT Department',   2),
(6, 'Eli',    'Mendoza', 'eli@lcc.edu',      '$2y$10$ExyFSsu24s4.SIK7GnX0M.qIKSATqFLAOUawzitS28E.shLHsi8wy', 'employee',   'Registrar',       3);

-- period 1 is OPEN (new targets allowed), period 2 is CLOSED
INSERT INTO rating_periods (period_id, period_name, start_date, end_date, status) VALUES
(1, 'July - December 2026',  '2026-07-01', '2026-12-31', 'open'),
(2, 'January - June 2026',   '2026-01-01', '2026-06-30', 'closed');

-- target 1: Ethan (sup Sam), not yet rated  -> use for the PASS rating test
-- target 2: Ella  (sup Sam), not yet rated
-- target 3: Eli   (supervisor is Sofia)      -> Sam must NOT be able to rate it
-- target 4: Ethan, closed period, ALREADY rated -> use for the duplicate-rating FAIL test
INSERT INTO targets (target_id, employee_id, period_id, target_title, description, success_indicator, target_date, status) VALUES
(1, 4, 1, 'Upgrade campus Wi-Fi',        'Replace old access points in Building A.',   '10 access points installed',     '2026-12-15', 'in_progress'),
(2, 5, 1, 'Digitize student records',    'Scan and encode 2025 enrollment forms.',     '500 records encoded',            '2026-12-10', 'pending'),
(3, 6, 1, 'Faster enrollment processing','Reduce enrollment processing time.',         'Average of 15 minutes per student','2026-12-20', 'pending'),
(4, 4, 2, 'Set up lab computers',        'Install software on 40 lab computers.',      '40 computers ready',             '2026-06-15', 'rated');

INSERT INTO accomplishments (accomplishment_id, target_id, description, accomplishment_date, evidence, status) VALUES
(1, 1, 'Installed 6 of 10 access points.',          '2026-12-01', 'photos/wifi-progress.jpg', 'submitted'),
(2, 4, 'All 40 lab computers installed and tested.', '2026-06-10', 'reports/lab-setup.pdf',    'submitted');

-- Ethan's target 4 was rated by Sam: (5+4+4)/3 = 4.33 -> Very Satisfactory
INSERT INTO ratings (rating_id, target_id, supervisor_id, quality, efficiency, timeliness, final_rating, adjective, remarks) VALUES
(1, 4, 2, 5, 4, 4, 4.33, 'Very Satisfactory', 'Good work and delivered on time.');
