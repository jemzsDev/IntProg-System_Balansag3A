<?php
// periods.php  (rating periods)
// GET : any logged-in user
// POST: HR only - create a period
// PUT : HR only - edit a period or open/close it (?id=)
require_once "_auth.php";
require_once "_rules.php";

$user = requireLogin();
$id   = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($_SERVER['REQUEST_METHOD']) {

    case 'GET':
        if ($id) {
            $s = $pdo->prepare("SELECT * FROM rating_periods WHERE period_id = ?");
            $s->execute([$id]);
            $row = $s->fetch();
            if (!$row) respond(["error" => "Rating period not found"], 404);
            respond($row);
        }
        respond($pdo->query("SELECT * FROM rating_periods ORDER BY start_date DESC")->fetchAll());

    case 'POST':
        requireRole(['hr']);                                // Rules 3, 5
        $b = body();
        requireFields($b, ['period_name', 'start_date', 'end_date']);
        requireDate($b['start_date'], 'start_date');
        requireDate($b['end_date'], 'end_date');
        if ($b['end_date'] < $b['start_date']) respond(["error" => "end_date must be after start_date"], 422);
        $status = field($b, 'status') ?? 'open';
        if (!in_array($status, ['open', 'closed'], true)) respond(["error" => "status must be open or closed"], 422);
        $s = $pdo->prepare("INSERT INTO rating_periods (period_name, start_date, end_date, status) VALUES (?,?,?,?)");
        $s->execute([$b['period_name'], $b['start_date'], $b['end_date'], $status]);
        respond(["message" => "Rating period created", "period_id" => (int)$pdo->lastInsertId()], 201);

    case 'PUT':
        requireRole(['hr']);                                // Rules 3, 5
        if (!$id) respond(["error" => "id is required"], 422);
        $b = body();
        $s = $pdo->prepare("SELECT period_id FROM rating_periods WHERE period_id = ?");
        $s->execute([$id]);
        if (!$s->fetch()) respond(["error" => "Rating period not found"], 404);

        $sets = []; $vals = [];
        if (field($b, 'period_name') !== null) { $sets[] = "period_name = ?"; $vals[] = $b['period_name']; }
        foreach (['start_date', 'end_date'] as $k) {
            if (field($b, $k) !== null) { requireDate($b[$k], $k); $sets[] = "$k = ?"; $vals[] = $b[$k]; }
        }
        if (field($b, 'status') !== null) {
            if (!in_array($b['status'], ['open', 'closed'], true)) respond(["error" => "status must be open or closed"], 422);
            $sets[] = "status = ?"; $vals[] = $b['status'];
        }
        if (!$sets) respond(["error" => "Nothing to update"], 422);
        $vals[] = $id;
        $pdo->prepare("UPDATE rating_periods SET " . implode(", ", $sets) . " WHERE period_id = ?")->execute($vals);
        respond(["message" => "Rating period updated"]);

    default:
        respond(["error" => "Method not allowed"], 405);
}
