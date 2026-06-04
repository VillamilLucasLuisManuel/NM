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

$email = $argv[1] ?? '';
$productId = (int) ($argv[2] ?? 0);
$qty = max(1, (int) ($argv[3] ?? 1));

if ($email === '' || $productId <= 0) {
    echo json_encode(['ok' => false, 'msg' => 'Uso: php create_order.php user_email product_id [qty]']);
    exit(1);
}

$stmt = $db->prepare('SELECT id_usuario FROM usuarios WHERE email = :email LIMIT 1');
$stmt->execute(['email' => $email]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    echo json_encode(['ok' => false, 'msg' => 'Usuario no encontrado']);
    exit(1);
}

$items = [[ 'id_producto' => $productId, 'cantidad' => $qty ]];

try {
    $idPedido = $crud->crearPedido((int) $user['id_usuario'], $items, 'Tarjeta', 1);
    echo json_encode(['ok' => true, 'id_pedido' => $idPedido]);
} catch (Throwable $e) {
    echo json_encode(['ok' => false, 'msg' => $e->getMessage()]);
    exit(1);
}
