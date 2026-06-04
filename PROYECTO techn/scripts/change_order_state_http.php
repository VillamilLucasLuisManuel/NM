<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/ConexionDB.php';
require_once __DIR__ . '/../php/CRUD.php';

try {
    $db = (new ConexionDB())->connect();
    $crud = new CRUD($db);
} catch (Throwable $e) {
    echo json_encode(['ok' => false, 'msg' => 'DB error: ' . $e->getMessage()]);
    exit;
}

$idPedido = (int) ($_GET['id'] ?? 0);
$estado = (int) ($_GET['estado'] ?? 2);

if ($idPedido <= 0) {
    echo json_encode(['ok' => false, 'msg' => 'Falta id de pedido']);
    exit;
}

try {
    $crud->cambiarEstadoPedido($idPedido, $estado);
    echo json_encode(['ok' => true]);
} catch (Throwable $e) {
    echo json_encode(['ok' => false, 'msg' => $e->getMessage()]);
    exit;
}
