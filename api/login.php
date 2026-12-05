<?php
// login.php  -  POST = log in, GET = who am I, DELETE = log out
require_once "_auth.php";

switch ($_SERVER['REQUEST_METHOD']) {
    case 'POST':
        $b = body();
        requireFields($b, ['email', 'password']);
        $s = $pdo->prepare("SELECT * FROM employees WHERE email = ?");
        $s->execute([$b['email']]);
        $u = $s->fetch();
        if (!$u || !password_verify($b['password'], $u['password'])) {
            respond(["error" => "Invalid email or password"], 401);
        }
        session_regenerate_id(true);
        $_SESSION['user'] = [
            "employee_id" => (int)$u['employee_id'],
            "name"        => $u['first_name'] . " " . $u['last_name'],
            "email"       => $u['email'],
            "role"        => $u['role'],
        ];
        respond(["message" => "Logged in", "user" => $_SESSION['user']]);

    case 'GET':
        respond(["user" => requireLogin()]);

    case 'DELETE':
        $_SESSION = [];
        session_destroy();
        respond(["message" => "Logged out"]);

    default:
        respond(["error" => "Method not allowed"], 405);
}
