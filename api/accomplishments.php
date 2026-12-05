<?php
// accomplishments.php
// GET    : HR = all | supervisor = assigned employees' | employee = own
// POST   : employee only - add accomplishment to OWN target
// PUT    : employee only - update own accomplishment (?id=)
// DELETE : employee only - delete own accomplishment (?id=)
require_once "_auth.php";
require_once "_rules.php";

$user = requireLogin();
$id   = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($_SERVER['REQUEST_METHOD']) {

    case 'GET':
        if ($id) {
            $a = getAccomplishment($id);
            if (!$a) respond(["error" => "Accomplishment not found"], 404);
            ruleCanView($a, $user);                          // Rules 1, 5, 6
            respond($a);
        }
        $sql = "SELECT a.*, t.target_title, t.employee_id
                  FROM accomplishments a
                  JOIN targets t   ON t.target_id = a.target_id
                  JOIN employees e ON e.employee_id = t.employee_id";
        $where = []; $params = [];
        if ($user['role'] === 'employee')   { $where[] = "t.employee_id = ?";   $params[] = $user['employee_id']; }
        if ($user['role'] === 'supervisor') { $where[] = "e.supervisor_id = ?"; $params[] = $user['employee_id']; }
        if (isset($_GET['target_id']))      { $where[] = "a.target_id = ?";     $params[] = (int)$_GET['target_id']; }
        if ($where) $sql .= " WHERE " . implode(" AND ", $where);
        $s = $pdo->prepare($sql . " ORDER BY a.accomplishment_date");
        $s->execute($params);
        respond($s->fetchAll());

    case 'POST':
        requireRole(['employee']);                           // Rules 1, 5
        $b = body();
        requireFields($b, ['target_id', 'description', 'accomplishment_date']);
        requireDate($b['accomplishment_date'], 'accomplishment_date');
        $t = getTarget((int)$b['target_id']);
        if (!$t) respond(["error" => "Target not found"], 404);
        ruleOwnsRecord($t, $user);                           // Rules 1, 6: only on your own target
        ruleNotRated($t['status']);
        $status = field($b, 'status') ?? 'submitted';
        if (!in_array($status, ['draft', 'submitted'], true)) respond(["error" => "status must be draft or submitted"], 422);
        $s = $pdo->prepare("INSERT INTO accomplishments (target_id, description, accomplishment_date, evidence, status)
                            VALUES (?,?,?,?,?)");
        $s->execute([(int)$b['target_id'], $b['description'], $b['accomplishment_date'], field($b, 'evidence'), $status]);
        respond(["message" => "Accomplishment recorded", "accomplishment_id" => (int)$pdo->lastInsertId()], 201);

    case 'PUT':
        requireRole(['employee']);                           // Rules 1, 5
        if (!$id) respond(["error" => "id is required"], 422);
        $a = getAccomplishment($id);
        if (!$a) respond(["error" => "Accomplishment not found"], 404);
        ruleOwnsRecord($a, $user);                           // Rules 1, 6
        ruleNotRated($a['target_status']);

        $b = body();
        $sets = []; $vals = [];
        foreach (['description', 'evidence'] as $k) {
            if (field($b, $k) !== null) { $sets[] = "$k = ?"; $vals[] = $b[$k]; }
        }
        if (field($b, 'accomplishment_date') !== null) {
            requireDate($b['accomplishment_date'], 'accomplishment_date');
            $sets[] = "accomplishment_date = ?"; $vals[] = $b['accomplishment_date'];
        }
        if (field($b, 'status') !== null) {
            if (!in_array($b['status'], ['draft', 'submitted'], true)) respond(["error" => "status must be draft or submitted"], 422);
            $sets[] = "status = ?"; $vals[] = $b['status'];
        }
        if (!$sets) respond(["error" => "Nothing to update"], 422);
        $vals[] = $id;
        $pdo->prepare("UPDATE accomplishments SET " . implode(", ", $sets) . " WHERE accomplishment_id = ?")->execute($vals);
        respond(["message" => "Accomplishment updated"]);

    case 'DELETE':
        requireRole(['employee']);                           // Rules 1, 5
        if (!$id) respond(["error" => "id is required"], 422);
        $a = getAccomplishment($id);
        if (!$a) respond(["error" => "Accomplishment not found"], 404);
        ruleOwnsRecord($a, $user);                           // Rules 1, 6
        ruleNotRated($a['target_status']);
        $pdo->prepare("DELETE FROM accomplishments WHERE accomplishment_id = ?")->execute([$id]);
        respond(["message" => "Accomplishment deleted"]);

    default:
        respond(["error" => "Method not allowed"], 405);
}
