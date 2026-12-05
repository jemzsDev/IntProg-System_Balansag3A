<?php
// employees.php
// GET    : HR = all employees | supervisor = assigned employees | employee = self only
// POST   : HR only - add an employee
// PUT    : HR only - update an employee (?id=)
// DELETE : HR only - remove an employee (?id=)
require_once "_auth.php";
require_once "_rules.php";

$user   = requireLogin();
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;
$cols   = "employee_id, first_name, last_name, email, role, department, supervisor_id"; // never send the password
$roles  = ['hr', 'supervisor', 'employee'];

// Check supervisor_id points to a real supervisor (or null).
function checkSupervisor($sid) {
    global $pdo;
    if ($sid === null) return;
    $s = $pdo->prepare("SELECT role FROM employees WHERE employee_id = ?");
    $s->execute([$sid]);
    $r = $s->fetch();
    if (!$r || $r['role'] !== 'supervisor') respond(["error" => "supervisor_id must be an existing supervisor"], 422);
}

switch ($_SERVER['REQUEST_METHOD']) {

    case 'GET':
        if ($id) {
            $s = $pdo->prepare("SELECT $cols FROM employees WHERE employee_id = ?");
            $s->execute([$id]);
            $row = $s->fetch();
            if (!$row) respond(["error" => "Employee not found"], 404);
            ruleCanView($row, $user);                       // Rules 1, 5, 6
            respond($row);
        }
        if ($user['role'] === 'hr') {
            respond($pdo->query("SELECT $cols FROM employees ORDER BY employee_id")->fetchAll());
        }
        if ($user['role'] === 'supervisor') {
            $s = $pdo->prepare("SELECT $cols FROM employees WHERE supervisor_id = ? ORDER BY employee_id");
            $s->execute([$user['employee_id']]);
            respond($s->fetchAll());
        }
        $s = $pdo->prepare("SELECT $cols FROM employees WHERE employee_id = ?");
        $s->execute([$user['employee_id']]);
        respond($s->fetchAll());

    case 'POST':
        requireRole(['hr']);                                // Rules 3, 5
        $b = body();
        requireFields($b, ['first_name', 'last_name', 'email', 'password', 'role', 'department']);
        if (!filter_var($b['email'], FILTER_VALIDATE_EMAIL)) respond(["error" => "Invalid email"], 422);
        if (!in_array($b['role'], $roles, true))             respond(["error" => "role must be hr, supervisor, or employee"], 422);
        if (strlen($b['password']) < 6)                      respond(["error" => "Password must be at least 6 characters"], 422);
        $sid = field($b, 'supervisor_id');
        checkSupervisor($sid);
        try {
            $s = $pdo->prepare("INSERT INTO employees (first_name, last_name, email, password, role, department, supervisor_id)
                                VALUES (?,?,?,?,?,?,?)");
            $s->execute([$b['first_name'], $b['last_name'], $b['email'],
                         password_hash($b['password'], PASSWORD_DEFAULT), $b['role'], $b['department'], $sid]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') respond(["error" => "Email already exists"], 409);
            throw $e;
        }
        respond(["message" => "Employee created", "employee_id" => (int)$pdo->lastInsertId()], 201);

    case 'PUT':
        requireRole(['hr']);                                // Rules 3, 5
        if (!$id) respond(["error" => "id is required"], 422);
        $b = body();
        $s = $pdo->prepare("SELECT employee_id FROM employees WHERE employee_id = ?");
        $s->execute([$id]);
        if (!$s->fetch()) respond(["error" => "Employee not found"], 404);

        $sets = []; $vals = [];
        foreach (['first_name', 'last_name', 'email', 'department'] as $k) {
            if (field($b, $k) !== null) { $sets[] = "$k = ?"; $vals[] = $b[$k]; }
        }
        if (field($b, 'role') !== null) {
            if (!in_array($b['role'], $roles, true)) respond(["error" => "role must be hr, supervisor, or employee"], 422);
            $sets[] = "role = ?"; $vals[] = $b['role'];
        }
        if (array_key_exists('supervisor_id', $b)) {
            $sid = field($b, 'supervisor_id');
            checkSupervisor($sid);
            $sets[] = "supervisor_id = ?"; $vals[] = $sid;
        }
        if (field($b, 'password') !== null) {
            if (strlen($b['password']) < 6) respond(["error" => "Password must be at least 6 characters"], 422);
            $sets[] = "password = ?"; $vals[] = password_hash($b['password'], PASSWORD_DEFAULT);
        }
        if (!$sets) respond(["error" => "Nothing to update"], 422);
        $vals[] = $id;
        try {
            $pdo->prepare("UPDATE employees SET " . implode(", ", $sets) . " WHERE employee_id = ?")->execute($vals);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') respond(["error" => "Email already exists"], 409);
            throw $e;
        }
        respond(["message" => "Employee updated"]);

    case 'DELETE':
        requireRole(['hr']);                                // Rules 3, 5
        if (!$id) respond(["error" => "id is required"], 422);
        if ($id === (int)$user['employee_id']) respond(["error" => "You cannot delete your own account"], 409);
        try {
            $s = $pdo->prepare("DELETE FROM employees WHERE employee_id = ?");
            $s->execute([$id]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') respond(["error" => "Cannot delete: this employee has rating records"], 409);
            throw $e;
        }
        if ($s->rowCount() === 0) respond(["error" => "Employee not found"], 404);
        respond(["message" => "Employee deleted"]);

    default:
        respond(["error" => "Method not allowed"], 405);
}
