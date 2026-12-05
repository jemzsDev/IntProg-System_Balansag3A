<?php
// targets.php
// GET    : HR = all | supervisor = assigned employees' targets | employee = own targets
// POST   : employee only - create own target (period must be open)
// PUT    : employee only - update own target (?id=)
// DELETE : employee only - delete own target (?id=)
require_once "_auth.php";
require_once "_rules.php";

$user = requireLogin();
$id   = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($_SERVER['REQUEST_METHOD']) {

    case 'GET':
        if ($id) {
            $t = getTarget($id);
            if (!$t) respond(["error" => "Target not found"], 404);
            ruleCanView($t, $user);                          // Rules 1, 5, 6
            respond($t);
        }
        $sql = "SELECT t.*, e.first_name, e.last_name
                  FROM targets t JOIN employees e ON e.employee_id = t.employee_id";
        $where = []; $params = [];
        if ($user['role'] === 'employee')   { $where[] = "t.employee_id = ?";   $params[] = $user['employee_id']; }
        if ($user['role'] === 'supervisor') { $where[] = "e.supervisor_id = ?"; $params[] = $user['employee_id']; }
        if (isset($_GET['period_id']))      { $where[] = "t.period_id = ?";     $params[] = (int)$_GET['period_id']; }
        if ($where) $sql .= " WHERE " . implode(" AND ", $where);
        $s = $pdo->prepare($sql . " ORDER BY t.target_date");
        $s->execute($params);
        respond($s->fetchAll());

    case 'POST':
        requireRole(['employee']);                           // Rules 1, 5: only employees make targets
        $b = body();
        requireFields($b, ['period_id', 'target_title', 'success_indicator', 'target_date']);
        requireDate($b['target_date'], 'target_date');
        rulePeriodOpen((int)$b['period_id']);                // Rule 3: HR controls open/closed periods
        // employee_id comes from the LOGIN, never from the request body (Rules 1, 6)
        $s = $pdo->prepare("INSERT INTO targets (employee_id, period_id, target_title, description, success_indicator, target_date)
                            VALUES (?,?,?,?,?,?)");
        $s->execute([$user['employee_id'], (int)$b['period_id'], $b['target_title'],
                     field($b, 'description'), $b['success_indicator'], $b['target_date']]);
        respond(["message" => "Target created", "target_id" => (int)$pdo->lastInsertId()], 201);

    case 'PUT':
        requireRole(['employee']);                           // Rules 1, 5
        if (!$id) respond(["error" => "id is required"], 422);
        $t = getTarget($id);
        if (!$t) respond(["error" => "Target not found"], 404);
        ruleOwnsRecord($t, $user);                           // Rules 1, 6
        ruleNotRated($t['status']);
        rulePeriodOpen((int)$t['period_id']);

        $b = body();
        $sets = []; $vals = [];
        foreach (['target_title', 'description', 'success_indicator'] as $k) {
            if (field($b, $k) !== null) { $sets[] = "$k = ?"; $vals[] = $b[$k]; }
        }
        if (field($b, 'target_date') !== null) {
            requireDate($b['target_date'], 'target_date');
            $sets[] = "target_date = ?"; $vals[] = $b['target_date'];
        }
        if (field($b, 'status') !== null) {
            // employees cannot set 'rated' - only a supervisor's rating does that (Rule 1)
            if (!in_array($b['status'], ['pending', 'in_progress', 'completed'], true)) {
                respond(["error" => "status must be pending, in_progress, or completed"], 422);
            }
            $sets[] = "status = ?"; $vals[] = $b['status'];
        }
        if (!$sets) respond(["error" => "Nothing to update"], 422);
        $vals[] = $id;
        $pdo->prepare("UPDATE targets SET " . implode(", ", $sets) . " WHERE target_id = ?")->execute($vals);
        respond(["message" => "Target updated"]);

    case 'DELETE':
        requireRole(['employee']);                           // Rules 1, 5
        if (!$id) respond(["error" => "id is required"], 422);
        $t = getTarget($id);
        if (!$t) respond(["error" => "Target not found"], 404);
        ruleOwnsRecord($t, $user);                           // Rules 1, 6
        ruleNotRated($t['status']);
        $pdo->prepare("DELETE FROM targets WHERE target_id = ?")->execute([$id]);
        respond(["message" => "Target deleted"]);

    default:
        respond(["error" => "Method not allowed"], 405);
}
