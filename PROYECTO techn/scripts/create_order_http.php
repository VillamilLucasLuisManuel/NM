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

$email = $_GET['email'] ?? '';
$productId = (int) ($_GET['product'] ?? 0);
$qty = max(1, (int) ($_GET['qty'] ?? 1));

if ($email === '' || $productId <= 0) {
    echo json_encode(['ok' => false, 'msg' => 'Faltan parámetros: email y product']);
    exit;
}

$stmt = $db->prepare('SELECT id_usuario FROM usuarios WHERE email = :email LIMIT 1');
$stmt->execute(['email' => $email]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    echo json_encode(['ok' => false, 'msg' => 'Usuario no encontrado']);
    exit;
}

$items = [[ 'id_producto' => $productId, 'cantidad' => $qty ]];

try {
    $idPedido = $crud->crearPedido((int) $user['id_usuario'], $items, 'Tarjeta', 1);
    echo json_encode(['ok' => true, 'id_pedido' => $idPedido]);
} catch (Throwable $e) {
    echo json_encode(['ok' => false, 'msg' => $e->getMessage()]);
    exit;
}
