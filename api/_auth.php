<?php
// _auth.php - helper (never called directly). Login session + role checks.
require_once "_db.php";

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

function currentUser() {
    return $_SESSION['user'] ?? null;
}

// 401 if nobody is logged in.
function requireLogin(): array {
    $u = currentUser();
    if (!$u) respond(["error" => "Please log in first"], 401);
    return $u;
}

// 403 if the logged-in role is not in the allowed list. (Rules 3, 5)
function requireRole(array $roles): array {
    $u = requireLogin();
    if (!in_array($u['role'], $roles, true)) {
        respond(["error" => "Your role ({$u['role']}) is not allowed to do this"], 403);
    }
    return $u;
}
