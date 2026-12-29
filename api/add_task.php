<?php
header('Content-Type: application/json; charset=utf-8');
ini_set('display_errors', '0');

function respond($code, $data)
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['error' => 'Metoda nije dozvoljena.']);
}

$input = json_decode(file_get_contents('php://input'), true);
$task = [];

foreach (['title', 'description', 'category', 'priority'] as $field) {
    if (!isset($input[$field]) || !is_string($input[$field])) {
        respond(400, ['error' => 'Neispravni podaci.']);
    }
    $task[$field] = trim($input[$field]);
}

$title = mb_strlen($task['title'], 'UTF-8');
$description = mb_strlen($task['description'], 'UTF-8');

if ($title < 4 || $title > 150
    || $description < 10 || $description > 500
    || !in_array($task['category'], ['Frontend', 'Backend', 'UI/UX'], true)
    || !in_array($task['priority'], ['Nizak', 'Srednji', 'Visok'], true)) {
    respond(400, ['error' => 'Neispravni podaci.']);
}

$task['status'] = 'U toku';

try {
    require __DIR__ . '/db.php';
    $pdo = getDb();
    $query = $pdo->prepare(
        'INSERT INTO tasks (title, description, category, priority, status)
         VALUES (:title, :description, :category, :priority, :status)'
    );
    $query->execute($task);
    $id = (int) $pdo->lastInsertId();
} catch (Throwable $e) {
    respond(500, ['error' => 'Greška na serveru.']);
}

respond(201, ['id' => $id] + $task);
