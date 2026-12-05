<?php
// _rules.php - helper (never called directly). The README rules, checked in PHP.
require_once "_auth.php";

// ---------- lookups ----------

// A target together with the owner's supervisor_id.
function getTarget(int $id) {
    global $pdo;
    $s = $pdo->prepare(
        "SELECT t.*, e.supervisor_id
           FROM targets t JOIN employees e ON e.employee_id = t.employee_id
          WHERE t.target_id = ?");
    $s->execute([$id]);
    return $s->fetch() ?: null;
}

// An accomplishment together with its target's owner and the owner's supervisor.
function getAccomplishment(int $id) {
    global $pdo;
    $s = $pdo->prepare(
        "SELECT a.*, t.employee_id, t.status AS target_status, e.supervisor_id
           FROM accomplishments a
           JOIN targets t   ON t.target_id = a.target_id
           JOIN employees e ON e.employee_id = t.employee_id
          WHERE a.accomplishment_id = ?");
    $s->execute([$id]);
    return $s->fetch() ?: null;
}

// ---------- RULES 1 & 6: ownership ----------
// Employees can only touch their OWN targets/accomplishments.
function ruleOwnsRecord(array $record, array $user) {
    if ((int)$record['employee_id'] !== (int)$user['employee_id']) {
        respond(["error" => "This record belongs to another employee"], 403);
    }
}

// A record that is already rated is locked.
function ruleNotRated(string $targetStatus) {
    if ($targetStatus === 'rated') {
        respond(["error" => "This target is already rated, so it can no longer be changed"], 409);
    }
}

// Can this user VIEW this employee's records? (HR: all, supervisor: assigned, employee: self)
function ruleCanView(array $record, array $user) {
    $ok = $user['role'] === 'hr'
       || (int)$record['employee_id'] === (int)$user['employee_id']
       || ($user['role'] === 'supervisor' && (int)$record['supervisor_id'] === (int)$user['employee_id']);
    if (!$ok) respond(["error" => "You are not allowed to view this record"], 403);
}

// ---------- RULES 2 & 4: only the ASSIGNED supervisor may rate ----------
function ruleAssignedSupervisor(array $target, array $user) {
    if ($user['role'] !== 'supervisor' || (int)$target['supervisor_id'] !== (int)$user['employee_id']) {
        respond(["error" => "Only the assigned supervisor can rate this employee"], 403);
    }
}

// ---------- RULE 4 + KEY FEATURE: scores must be whole numbers 1-5 ----------
// Returns [quality, efficiency, timeliness] or stops with 422.
function ruleValidScores(array $b): array {
    $scores = [];
    $bad = [];
    foreach (['quality', 'efficiency', 'timeliness'] as $k) {
        $v = $b[$k] ?? null;
        $int = filter_var($v, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1, "max_range" => 5]]);
        if ($int === false || is_bool($v)) $bad[] = $k; else $scores[] = $int;
    }
    if ($bad) {
        respond(["error" => "Each score must be a whole number from 1 to 5", "invalid_fields" => $bad], 422);
    }
    return $scores;
}

// Average of the three scores, rounded to 2 decimals.
function computeFinalRating(int $q, int $e, int $t): float {
    return round(($q + $e + $t) / 3, 2);
}

// Rating -> adjective (Outstanding, Very Satisfactory, ...).
function ratingAdjective(float $r): string {
    if ($r >= 4.50) return 'Outstanding';
    if ($r >= 3.50) return 'Very Satisfactory';
    if ($r >= 2.50) return 'Satisfactory';
    if ($r >= 1.50) return 'Unsatisfactory';
    return 'Poor';
}

// ---------- RULE 3: targets can only be set in an OPEN rating period ----------
function rulePeriodOpen(int $periodId) {
    global $pdo;
    $s = $pdo->prepare("SELECT status FROM rating_periods WHERE period_id = ?");
    $s->execute([$periodId]);
    $p = $s->fetch();
    if (!$p) respond(["error" => "Rating period not found"], 404);
    if ($p['status'] !== 'open') respond(["error" => "This rating period is closed"], 409);
}
