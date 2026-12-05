<?php
// _db.php - helper (never called directly). Database connection + JSON helpers.

// --- CORS (lets React call this API later; harmless for Postman) ---
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
header("Access-Control-Allow-Origin: " . ($origin ?: '*'));
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Content-Type: application/json; charset=utf-8");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// --- Database settings: use YOUR OWN database name ---
$DB_HOST = "localhost";
$DB_NAME = "targetlumina_db";
$DB_USER = "root";
$DB_PASS = "";

try {
    $pdo = new PDO(
        "mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4", $DB_USER, $DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Database connection failed. Check the database name in _db.php."]);
    exit;
}

// Send a JSON response and stop.
function respond($data, int $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

// Read the JSON request body as an array.
function body(): array {
    return json_decode(file_get_contents("php://input"), true) ?? [];
}

// Get a trimmed string field from the body (or null if missing/empty).
function field(array $b, string $key) {
    if (!isset($b[$key])) return null;
    $v = is_string($b[$key]) ? trim($b[$key]) : $b[$key];
    return $v === '' ? null : $v;
}

// Check that required fields exist, else 422.
function requireFields(array $b, array $keys) {
    $missing = [];
    foreach ($keys as $k) if (field($b, $k) === null) $missing[] = $k;
    if ($missing) respond(["error" => "Missing required fields", "fields" => $missing], 422);
}

// Check a date string like 2026-12-31, else 422.
function requireDate($value, string $name) {
    $d = DateTime::createFromFormat('Y-m-d', (string)$value);
    if (!$d || $d->format('Y-m-d') !== $value) respond(["error" => "$name must be a valid date (YYYY-MM-DD)"], 422);
}
