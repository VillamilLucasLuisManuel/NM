<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/ConexionDB.php';
try {
    $db = (new ConexionDB())->connect();
} catch (Throwable $e) {
    echo "DB error: " . $e->getMessage() . PHP_EOL;
    exit(1);
}
$stmt = $db->query('SELECT id_pedido, id_usuario, id_estado_pedido, total, creado_en FROM pedidos ORDER BY id_pedido DESC LIMIT 20');
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . PHP_EOL;
