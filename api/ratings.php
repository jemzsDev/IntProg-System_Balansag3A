<?php
// ratings.php  -  KEY FEATURE: automatic performance rating calculation
// GET  : HR = all | supervisor = assigned employees' ratings | employee = own ratings
// POST : supervisor only - rate a target (quality, efficiency, timeliness: 1-5)
// PUT  : supervisor only - change a rating (?id=)
// The server computes final_rating (average) and the adjective. React can never set them.
require_once "_auth.php";
require_once "_rules.php";

$user = requireLogin();
$id   = isset($_GET['id']) ? (int)$_GET['id'] : null;

const RATING_SELECT = "SELECT r.*, t.target_title, t.employee_id, e.supervisor_id AS assigned_supervisor_id,
                              e.first_name, e.last_name
                         FROM ratings r
                         JOIN targets t   ON t.target_id = r.target_id
                         JOIN employees e ON e.employee_id = t.employee_id";

switch ($_SERVER['REQUEST_METHOD']) {

    case 'GET':
        if ($id) {
            $s = $pdo->prepare(RATING_SELECT . " WHERE r.rating_id = ?");
            $s->execute([$id]);
            $row = $s->fetch();
            if (!$row) respond(["error" => "Rating not found"], 404);
            ruleCanView(["employee_id" => $row['employee_id'], "supervisor_id" => $row['assigned_supervisor_id']], $user);
            respond($row);
        }
        $where = []; $params = [];
        if ($user['role'] === 'employee')   { $where[] = "t.employee_id = ?";   $params[] = $user['employee_id']; }
        if ($user['role'] === 'supervisor') { $where[] = "e.supervisor_id = ?"; $params[] = $user['employee_id']; }
        if (isset($_GET['target_id']))      { $where[] = "r.target_id = ?";     $params[] = (int)$_GET['target_id']; }
        $sql = RATING_SELECT . ($where ? " WHERE " . implode(" AND ", $where) : "") . " ORDER BY r.rated_at DESC";
        $s = $pdo->prepare($sql);
        $s->execute($params);
        respond($s->fetchAll());

    case 'POST':
        requireRole(['supervisor']);                         // Rules 1, 4, 5: employees and HR cannot rate
        $b = body();
        requireFields($b, ['target_id']);
        $t = getTarget((int)$b['target_id']);
        if (!$t) respond(["error" => "Target not found"], 404);
        ruleAssignedSupervisor($t, $user);                   // Rules 2, 4, 6: only the ASSIGNED supervisor
        [$q, $e, $tm] = ruleValidScores($b);                 // Rule 4: each score 1-5
        $final = computeFinalRating($q, $e, $tm);            // KEY FEATURE: calculated on the server
        $adj   = ratingAdjective($final);

        $s = $pdo->prepare("SELECT rating_id FROM ratings WHERE target_id = ?");
        $s->execute([$t['target_id']]);
        if ($s->fetch()) respond(["error" => "This target is already rated"], 409);

        try {
            $pdo->beginTransaction();
            $pdo->prepare("INSERT INTO ratings (target_id, supervisor_id, quality, efficiency, timeliness, final_rating, adjective, remarks)
                           VALUES (?,?,?,?,?,?,?,?)")
                ->execute([$t['target_id'], $user['employee_id'], $q, $e, $tm, $final, $adj, field($b, 'remarks')]);
            $ratingId = (int)$pdo->lastInsertId();
            $pdo->prepare("UPDATE targets SET status = 'rated' WHERE target_id = ?")->execute([$t['target_id']]);
            $pdo->commit();
        } catch (PDOException $ex) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            if ($ex->getCode() === '23000') respond(["error" => "This target is already rated"], 409);
            throw $ex;
        }
        respond([
            "message"      => "Rating saved",
            "rating_id"    => $ratingId,
            "final_rating" => $final,
            "adjective"    => $adj,
        ], 201);

    case 'PUT':
        requireRole(['supervisor']);                         // Rules 1, 4, 5
        if (!$id) respond(["error" => "id is required"], 422);
        $s = $pdo->prepare("SELECT r.rating_id, r.target_id FROM ratings r WHERE r.rating_id = ?");
        $s->execute([$id]);
        $r = $s->fetch();
        if (!$r) respond(["error" => "Rating not found"], 404);
        $t = getTarget((int)$r['target_id']);
        ruleAssignedSupervisor($t, $user);                   // Rules 2, 4, 6
        $b = body();
        [$q, $e, $tm] = ruleValidScores($b);                 // Rule 4
        $final = computeFinalRating($q, $e, $tm);
        $adj   = ratingAdjective($final);
        $pdo->prepare("UPDATE ratings SET quality=?, efficiency=?, timeliness=?, final_rating=?, adjective=?, remarks=?
                        WHERE rating_id=?")
            ->execute([$q, $e, $tm, $final, $adj, field($b, 'remarks'), $id]);
        respond(["message" => "Rating updated", "final_rating" => $final, "adjective" => $adj]);

    default:
        respond(["error" => "Method not allowed"], 405);
}
