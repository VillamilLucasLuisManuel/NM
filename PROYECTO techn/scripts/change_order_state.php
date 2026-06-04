<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/ConexionDB.php';
require_once __DIR__ . '/../php/CRUD.php';

try {
    $db = (new ConexionDB())->connect();
    $crud = new CRUD($db);
} catch (Throwable $e) {
    echo json_encode(['ok' => false, 'msg' => 'DB error: ' . $e->getMessage()]);
    exit(1);
}

$idPedido = (int) ($argv[1] ?? 0);
$estado = (int) ($argv[2] ?? 2);

if ($idPedido <= 0) {
    echo json_encode(['ok' => false, 'msg' => 'Uso: php change_order_state.php id_pedido [id_estado]']);
    exit(1);
}

try {
    $crud->cambiarEstadoPedido($idPedido, $estado);
    echo json_encode(['ok' => true]);
} catch (Throwable $e) {
    echo json_encode(['ok' => false, 'msg' => $e->getMessage()]);
    exit(1);
}
