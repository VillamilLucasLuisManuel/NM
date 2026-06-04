<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
session_start();

require_once __DIR__ . '/../config/ConexionDB.php';
require_once __DIR__ . '/CRUD.php';
require_once __DIR__ . '/Encriptacion.php';

function apiResponse(bool $ok, string $msg, array $extra = [], int $status = 200): void
{
    http_response_code($status);
    echo json_encode(array_merge(['ok' => $ok, 'msg' => $msg], $extra), JSON_UNESCAPED_UNICODE);
    exit;
}

function mapMetodoPago(?string $metodo): string
{
    return match ($metodo) {
        'transfer', 'transferencia' => 'Transferencia',
        'cash', 'efectivo' => 'Efectivo',
        'card', 'tarjeta', null, '' => 'Tarjeta',
        default => 'Tarjeta',
    };
}

try {
    $db = (new ConexionDB())->connect();
    $crud = new CRUD($db);
    $crypto = new Encriptacion();
} catch (Throwable $exception) {
    apiResponse(false, 'No fue posible conectar con la base de datos', [], 500);
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true) ?: [];
$accion = $data['accion'] ?? $data['action'] ?? $_GET['accion'] ?? $_GET['action'] ?? 'home';

try {
    switch ($accion) {
        case 'home':
            apiResponse(true, 'API lista', [
                'session' => $_SESSION['auth'] ?? null,
                'categorias' => $crud->obtenerCategorias(),
                'productos' => $crud->obtenerProductos(6),
            ]);

        case 'login':
            $login = trim((string) ($data['email'] ?? $data['usuario'] ?? ''));
            $password = (string) ($data['password'] ?? '');
            if ($login === '' || $password === '') {
                apiResponse(false, 'Credenciales incompletas', [], 422);
            }

            $usuario = $crud->obtenerSesionUsuarioPorLogin($login);
            if (!$usuario || !(int) $usuario['activo']) {
                apiResponse(false, 'Usuario no encontrado o inactivo', [], 404);
            }

            if (!$crypto->verifyPassword($password, $usuario['password_hash'])) {
                apiResponse(false, 'Contraseña incorrecta', [], 401);
            }

            session_regenerate_id(true);
            $_SESSION['auth'] = [
                'id_usuario' => (int) $usuario['id_usuario'],
                'nombre' => $usuario['nombre'],
                'email' => $usuario['email'],
                'rol' => $usuario['rol'],
                'nombre_rol' => $usuario['nombre_rol'] ?? null,
            ];

            apiResponse(true, 'Login correcto', ['role' => $usuario['rol'], 'session' => $_SESSION['auth']]);

        case 'register_client':
            foreach (['nombre', 'email', 'telefono', 'direccion', 'password'] as $field) {
                if (empty($data[$field])) {
                    apiResponse(false, 'Falta el campo ' . $field, [], 422);
                }
            }

            $email = strtolower(trim((string) $data['email']));
            $telefono = trim((string) $data['telefono']);

            if ($crud->usuarioExistePorEmail($email)) {
                apiResponse(false, 'Ya está registrado con esos datos (email)', [], 409);
            }

            if ($telefono !== '' && $crud->clienteExistePorTelefono($telefono)) {
                apiResponse(false, 'Ya está registrado con esos datos (teléfono)', [], 409);
            }

            $idUsuario = $crud->crearUsuarioCliente($data);
            apiResponse(true, 'Registro correcto', ['id_usuario' => $idUsuario]);

        case 'logout':
            session_destroy();
            apiResponse(true, 'Sesión cerrada');

        case 'catalogo':
            apiResponse(true, 'Catálogo cargado', [
                'categorias' => $crud->obtenerCategorias(),
                'marcas' => $crud->obtenerMarcas(),
                'productos' => $crud->obtenerProductos((int) ($data['limite'] ?? 12), isset($data['id_categoria']) ? (int) $data['id_categoria'] : null),
            ]);

        case 'crear_pedido':
            if (empty($_SESSION['auth']['id_usuario'])) {
                apiResponse(false, 'No autorizado', [], 401);
            }
            $items = is_array($data['items'] ?? null) ? $data['items'] : [];
            if (!$items) {
                apiResponse(false, 'El carrito está vacío', [], 422);
            }
            $idPedido = $crud->crearPedido(
                (int) $_SESSION['auth']['id_usuario'],
                $items,
                mapMetodoPago((string) ($data['payment'] ?? 'card')),
                1
            );
            apiResponse(true, 'Pedido creado', ['id_pedido' => $idPedido]);

        case 'mis_pedidos':
            if (empty($_SESSION['auth']['id_usuario'])) {
                apiResponse(false, 'No autorizado', [], 401);
            }
            apiResponse(true, 'Pedidos cargados', [
                'pedidos' => $crud->obtenerPedidosPorUsuario((int) $_SESSION['auth']['id_usuario']),
            ]);

        case 'detalle_pedido':
            if (empty($_SESSION['auth']['id_usuario'])) {
                apiResponse(false, 'No autorizado', [], 401);
            }
            $idPedido = (int) ($data['id_pedido'] ?? 0);
            apiResponse(true, 'Detalle cargado', [
                'detalle' => $crud->obtenerPedidoDetalle($idPedido),
            ]);

        case 'cambiar_estado_pedido':
            if (empty($_SESSION['auth']['id_usuario']) || ($_SESSION['auth']['rol'] ?? '') !== 'admin') {
                apiResponse(false, 'No autorizado', [], 401);
            }
            $idPedido = (int) ($data['id_pedido'] ?? 0);
            $idEstado = (int) ($data['id_estado_pedido'] ?? 0);
            if ($idPedido <= 0 || $idEstado <= 0) {
                apiResponse(false, 'Pedido o estado inválido', [], 422);
            }
            $crud->cambiarEstadoPedido($idPedido, $idEstado);
            apiResponse(true, 'Estado actualizado');

        case 'dashboard_admin':
            if (empty($_SESSION['auth']['id_usuario']) || ($_SESSION['auth']['rol'] ?? '') !== 'admin') {
                apiResponse(false, 'No autorizado', [], 401);
            }
            apiResponse(true, 'Dashboard cargado', [
                'stats' => $crud->estadisticasAdministrador(),
                'clientes' => $crud->listarClientes(),
                'productos' => $crud->obtenerProductos(12),
                'pedidos' => $crud->listarPedidosAdministrador(15),
            ]);

        case 'crud_producto':
            if (empty($_SESSION['auth']['id_usuario']) || ($_SESSION['auth']['rol'] ?? '') !== 'admin') {
                apiResponse(false, 'No autorizado', [], 401);
            }
            $modo = $data['modo'] ?? 'list';
            if ($modo === 'create') {
                $id = $crud->crearProducto($data);
                apiResponse(true, 'Producto creado', ['id_producto' => $id]);
            }
            if ($modo === 'update') {
                $idProducto = (int) ($data['id_producto'] ?? 0);
                $crud->actualizarProducto($idProducto, $data);
                apiResponse(true, 'Producto actualizado');
            }
            if ($modo === 'delete') {
                $idProducto = (int) ($data['id_producto'] ?? 0);
                $crud->eliminarProducto($idProducto);
                apiResponse(true, 'Producto eliminado');
            }
            apiResponse(true, 'Productos cargados', ['productos' => $crud->obtenerProductos(50)]);

        default:
            apiResponse(false, 'Acción no reconocida', [], 400);
    }
} catch (Throwable $exception) {
    apiResponse(false, $exception->getMessage(), [], 500);
}
