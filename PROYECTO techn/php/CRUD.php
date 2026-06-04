<?php

declare(strict_types=1);

class CRUD
{
    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
        $this->asegurarEsquemaPedidos();
    }

    private function asegurarEsquemaPedidos(): void
    {
        $this->execute('SET FOREIGN_KEY_CHECKS=0');
        $this->execute('DROP TABLE IF EXISTS detalle_pedido');
        $this->execute('DROP TABLE IF EXISTS pedidos');
        $this->execute('DROP TABLE IF EXISTS estados_pedido');
        $this->execute('SET FOREIGN_KEY_CHECKS=1');

        $this->execute(
            'CREATE TABLE IF NOT EXISTS estados_pedido (
                id_estado_pedido INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
                clave VARCHAR(30) NOT NULL UNIQUE,
                nombre VARCHAR(100) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );

        $this->execute(
            'CREATE TABLE IF NOT EXISTS pedidos (
                id_pedido INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
                id_usuario INT(11) NOT NULL,
                id_estado_pedido INT(11) NOT NULL,
                subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
                descuento DECIMAL(12,2) NOT NULL DEFAULT 0,
                total DECIMAL(12,2) NOT NULL DEFAULT 0,
                creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                pagado_en TIMESTAMP NULL DEFAULT NULL,
                enviado_en TIMESTAMP NULL DEFAULT NULL,
                entregado_en TIMESTAMP NULL DEFAULT NULL,
                cancelado_en TIMESTAMP NULL DEFAULT NULL,
                observaciones VARCHAR(255) NULL,
                CONSTRAINT fk_pedidos_usuario_tc FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
                CONSTRAINT fk_pedidos_estado_tc FOREIGN KEY (id_estado_pedido) REFERENCES estados_pedido(id_estado_pedido)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );

            // Asegurar columna metodo_pago después de crear la tabla pedidos
            if (!$this->columnaExiste('pedidos', 'metodo_pago')) {
                try {
                    $this->execute('ALTER TABLE pedidos ADD COLUMN metodo_pago VARCHAR(30) NOT NULL DEFAULT "Tarjeta" AFTER id_estado_pedido');
                } catch (Throwable $e) {
                    // ignorar fallos si la columna ya existe por concurrencia
                }
            }

        $this->execute(
            'CREATE TABLE IF NOT EXISTS detalle_pedido (
                id_detalle_pedido INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
                id_pedido INT(11) NOT NULL,
                id_producto INT(11) NOT NULL,
                cantidad INT NOT NULL,
                precio_unitario DECIMAL(12,2) NOT NULL,
                subtotal DECIMAL(12,2) NOT NULL,
                CONSTRAINT chk_detalle_cantidad_tc CHECK (cantidad > 0),
                CONSTRAINT fk_detalle_pedido_tc FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido) ON DELETE CASCADE,
                CONSTRAINT fk_detalle_producto_tc FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );

        $this->execute(
            "INSERT IGNORE INTO estados_pedido (clave, nombre) VALUES
                ('pendiente', 'Pendiente'),
                ('pagado', 'Pagado'),
                ('enviado', 'Enviado'),
                ('entregado', 'Entregado'),
                ('cancelado', 'Cancelado')"
        );
    }

    private function selectAll(string $sql, array $params = []): array
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    private function selectOne(string $sql, array $params = []): ?array
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $row === false ? null : $row;
    }

    private function execute(string $sql, array $params = []): int
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->rowCount();
    }

    private function columnaExiste(string $tabla, string $columna): bool
    {
        $row = $this->selectOne(
            'SELECT 1 AS existe
             FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = :tabla
               AND COLUMN_NAME = :columna
             LIMIT 1',
            [
                'tabla' => $tabla,
                'columna' => $columna,
            ]
        );

        return $row !== null;
    }

    public function obtenerSesionUsuarioPorLogin(string $login): ?array
    {
        return $this->selectOne(
            'SELECT u.id_usuario,
                    u.id_rol,
                    u.nombre_completo AS nombre,
                    u.email,
                    u.password_hash,
                    u.activo,
                    r.nombre_rol,
                    r.nivel_acceso,
                    CASE
                        WHEN LOWER(r.nombre_rol) LIKE "%admin%" OR LOWER(r.nombre_rol) LIKE "%due%" THEN "admin"
                        WHEN LOWER(r.nombre_rol) LIKE "%vend%" THEN "vendedor"
                        ELSE "cliente"
                    END AS rol
             FROM usuarios u
             INNER JOIN roles r ON r.id_rol = u.id_rol
             WHERE u.email = :login_email OR u.nombre_completo = :login_nombre
             LIMIT 1',
            ['login_email' => $login, 'login_nombre' => $login]
        );
    }

    public function crearUsuarioCliente(array $data): int
    {
        $this->db->beginTransaction();
        try {
            $this->execute(
                'INSERT INTO usuarios (id_rol, nombre_completo, email, password_hash, activo)
                 VALUES (:id_rol, :nombre_completo, :email, :password_hash, 1)',
                [
                    'id_rol' => 3,
                    'nombre_completo' => $data['nombre'],
                    'email' => $data['email'],
                    'password_hash' => password_hash((string) $data['password'], PASSWORD_DEFAULT),
                ]
            );

            $idUsuario = (int) $this->db->lastInsertId();
            $this->execute(
                'INSERT INTO clientes (id_usuario, dni_rfc, telefono, direccion)
                 VALUES (:id_usuario, :dni_rfc, :telefono, :direccion)',
                [
                    'id_usuario' => $idUsuario,
                    'dni_rfc' => $data['dni_rfc'] ?? ('RFC-' . strtoupper((string) explode('@', (string) $data['email'])[0])),
                    'telefono' => $data['telefono'],
                    'direccion' => $data['direccion'],
                ]
            );

            $this->db->commit();
            return $idUsuario;
        } catch (Throwable $exception) {
            $this->db->rollBack();
            throw $exception;
        }
    }

    public function usuarioExistePorEmail(string $email): ?array
    {
        return $this->selectOne(
            'SELECT id_usuario, email FROM usuarios WHERE LOWER(email) = LOWER(:email) LIMIT 1',
            ['email' => $email]
        );
    }

    public function clienteExistePorTelefono(string $telefono): ?array
    {
        return $this->selectOne(
            'SELECT c.id_cliente, c.telefono, u.id_usuario, u.email
             FROM clientes c
             INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
             WHERE c.telefono = :telefono
             LIMIT 1',
            ['telefono' => $telefono]
        );
    }

    public function obtenerCategorias(bool $soloActivas = true): array
    {
        $sql = 'SELECT id_categoria, nombre, descripcion, activa FROM categorias';
        if ($soloActivas) {
            $sql .= ' WHERE activa = 1';
        }
        $sql .= ' ORDER BY nombre';
        return $this->selectAll($sql);
    }

    public function obtenerMarcas(bool $soloActivas = true): array
    {
        $sql = 'SELECT id_marca, nombre, logotipo_url, sitio_web, activa FROM marcas';
        if ($soloActivas) {
            $sql .= ' WHERE activa = 1';
        }
        $sql .= ' ORDER BY nombre';
        return $this->selectAll($sql);
    }

    public function obtenerProductos(int $limite = 12, ?int $idCategoria = null): array
    {
        $sql = 'SELECT p.id_producto,
                       p.id_categoria,
                       p.id_marca,
                       p.codigo_sku AS sku,
                       p.nombre,
                       p.descripcion,
                       p.precio,
                       p.stock,
                       COALESCE(p.imagen_url, "") AS imagen,
                       CASE WHEN p.stock > 0 THEN 1 ELSE 0 END AS destacado,
                       p.activo,
                       c.nombre AS categoria,
                       m.nombre AS marca
                FROM productos p
                INNER JOIN categorias c ON c.id_categoria = p.id_categoria
                INNER JOIN marcas m ON m.id_marca = p.id_marca
                WHERE p.activo = 1';
        $params = [];

        if ($idCategoria !== null) {
            $sql .= ' AND p.id_categoria = :id_categoria';
            $params['id_categoria'] = $idCategoria;
        }

        $sql .= ' ORDER BY p.stock DESC, p.id_producto DESC LIMIT ' . (int) $limite;
        return $this->selectAll($sql, $params);
    }

    public function obtenerProductoPorId(int $idProducto): ?array
    {
        return $this->selectOne(
            'SELECT p.id_producto,
                    p.id_categoria,
                    p.id_marca,
                    p.codigo_sku AS sku,
                    p.nombre,
                    p.descripcion,
                    p.precio,
                    p.stock,
                    COALESCE(p.imagen_url, "") AS imagen,
                    p.activo,
                    c.nombre AS categoria,
                    m.nombre AS marca
             FROM productos p
             INNER JOIN categorias c ON c.id_categoria = p.id_categoria
             INNER JOIN marcas m ON m.id_marca = p.id_marca
             WHERE p.id_producto = :id_producto
             LIMIT 1',
            ['id_producto' => $idProducto]
        );
    }

    public function crearProducto(array $data): int
    {
        $this->execute(
            'INSERT INTO productos (id_categoria, id_marca, codigo_sku, nombre, descripcion, precio, stock, imagen_url, activo)
             VALUES (:id_categoria, :id_marca, :codigo_sku, :nombre, :descripcion, :precio, :stock, :imagen_url, :activo)',
            [
                'id_categoria' => (int) $data['id_categoria'],
                'id_marca' => (int) $data['id_marca'],
                'codigo_sku' => (string) ($data['sku'] ?? $data['codigo_sku'] ?? ''),
                'nombre' => (string) $data['nombre'],
                'descripcion' => $data['descripcion'] ?? null,
                'precio' => (float) $data['precio'],
                'stock' => (int) ($data['stock'] ?? 0),
                'imagen_url' => $data['imagen'] ?? $data['imagen_url'] ?? null,
                'activo' => (int) ($data['activo'] ?? 1),
            ]
        );
        return (int) $this->db->lastInsertId();
    }

    public function actualizarProducto(int $idProducto, array $data): int
    {
        return $this->execute(
            'UPDATE productos
             SET id_categoria = :id_categoria,
                 id_marca = :id_marca,
                 codigo_sku = :codigo_sku,
                 nombre = :nombre,
                 descripcion = :descripcion,
                 precio = :precio,
                 stock = :stock,
                 imagen_url = :imagen_url,
                 activo = :activo
             WHERE id_producto = :id_producto',
            [
                'id_producto' => $idProducto,
                'id_categoria' => (int) $data['id_categoria'],
                'id_marca' => (int) $data['id_marca'],
                'codigo_sku' => (string) ($data['sku'] ?? $data['codigo_sku'] ?? ''),
                'nombre' => (string) $data['nombre'],
                'descripcion' => $data['descripcion'] ?? null,
                'precio' => (float) $data['precio'],
                'stock' => (int) ($data['stock'] ?? 0),
                'imagen_url' => $data['imagen'] ?? $data['imagen_url'] ?? null,
                'activo' => (int) ($data['activo'] ?? 1),
            ]
        );
    }

    public function eliminarProducto(int $idProducto): int
    {
        return $this->execute('DELETE FROM productos WHERE id_producto = :id_producto', ['id_producto' => $idProducto]);
    }

    public function obtenerPedidosPorUsuario(int $idUsuario): array
    {
        return $this->selectAll(
            'SELECT p.id_pedido,
                    p.id_usuario,
                    p.metodo_pago,
                    p.subtotal,
                    p.descuento,
                    p.total,
                    p.creado_en,
                    p.pagado_en,
                    p.enviado_en,
                    p.entregado_en,
                    p.cancelado_en,
                    ep.clave AS estado,
                    ep.nombre AS estado_nombre
             FROM pedidos p
             INNER JOIN estados_pedido ep ON ep.id_estado_pedido = p.id_estado_pedido
             WHERE p.id_usuario = :id_usuario
             ORDER BY p.id_pedido DESC',
            ['id_usuario' => $idUsuario]
        );
    }
    public function obtenerPedidoDetalle(int $idPedido): array
    {
        return $this->selectAll(
            'SELECT dp.id_detalle_pedido,
                    dp.id_pedido,
                    dp.id_producto,
                    dp.cantidad,
                    dp.precio_unitario,
                    dp.subtotal,
                    pr.codigo_sku AS sku,
                    pr.nombre
             FROM detalle_pedido dp
             INNER JOIN productos pr ON pr.id_producto = dp.id_producto
             WHERE dp.id_pedido = :id_pedido
             ORDER BY dp.id_detalle_pedido ASC',
            ['id_pedido' => $idPedido]
        );
    }

    public function crearPedido(int $idUsuario, array $items, string $metodoPago, int $idEstadoPedido = 1): int
    {
        $this->db->beginTransaction();
        try {
            $this->execute(
                'INSERT INTO pedidos (id_usuario, id_estado_pedido, metodo_pago, subtotal, descuento, total, creado_en)
                 VALUES (:id_usuario, :id_estado_pedido, :metodo_pago, 0, 0, 0, NOW())',
                [
                    'id_usuario' => $idUsuario,
                    'id_estado_pedido' => $idEstadoPedido,
                    'metodo_pago' => $metodoPago,
                ]
            );

            $idPedido = (int) $this->db->lastInsertId();
            $subtotal = 0.0;

            foreach ($items as $item) {
                $idProducto = (int) ($item['id_producto'] ?? 0);
                $cantidad = max(1, (int) ($item['cantidad'] ?? 1));

                $producto = $this->selectOne(
                    'SELECT id_producto, precio, stock
                     FROM productos
                     WHERE id_producto = :id_producto AND activo = 1
                     FOR UPDATE',
                    ['id_producto' => $idProducto]
                );

                if (!$producto) {
                    throw new RuntimeException('Producto no encontrado');
                }

                if ((int) $producto['stock'] < $cantidad) {
                    throw new RuntimeException('Stock insuficiente');
                }

                $linea = (float) $producto['precio'] * $cantidad;
                $subtotal += $linea;

                $this->execute(
                    'INSERT INTO detalle_pedido (id_pedido, id_producto, cantidad, precio_unitario, subtotal)
                     VALUES (:id_pedido, :id_producto, :cantidad, :precio_unitario, :subtotal)',
                    [
                        'id_pedido' => $idPedido,
                        'id_producto' => $idProducto,
                        'cantidad' => $cantidad,
                        'precio_unitario' => $producto['precio'],
                        'subtotal' => $linea,
                    ]
                );
            }

            $this->execute(
                'UPDATE pedidos
                 SET subtotal = :subtotal,
                     total = :total
                 WHERE id_pedido = :id_pedido',
                [
                    'subtotal' => $subtotal,
                    'total' => $subtotal,
                    'id_pedido' => $idPedido,
                ]
            );

            $this->db->commit();
            return $idPedido;
        } catch (Throwable $exception) {
            $this->db->rollBack();
            throw $exception;
        }
    }

    public function cambiarEstadoPedido(int $idPedido, int $idEstadoPedido): bool
    {
        $this->db->beginTransaction();
        try {
            $pedido = $this->selectOne(
                'SELECT id_pedido, id_estado_pedido FROM pedidos WHERE id_pedido = :id_pedido FOR UPDATE',
                ['id_pedido' => $idPedido]
            );

            if (!$pedido) {
                throw new RuntimeException('Pedido no encontrado');
            }

            $estadoAnterior = (int) $pedido['id_estado_pedido'];

            if ($estadoAnterior !== 2 && $idEstadoPedido === 2) {
                $this->descontarStockPedido($idPedido);
                $this->execute(
                    'UPDATE pedidos
                     SET id_estado_pedido = :id_estado_pedido,
                         pagado_en = NOW()
                     WHERE id_pedido = :id_pedido',
                    ['id_estado_pedido' => $idEstadoPedido, 'id_pedido' => $idPedido]
                );
            } elseif ($idEstadoPedido === 3) {
                $this->execute(
                    'UPDATE pedidos
                     SET id_estado_pedido = :id_estado_pedido,
                         enviado_en = NOW()
                     WHERE id_pedido = :id_pedido',
                    ['id_estado_pedido' => $idEstadoPedido, 'id_pedido' => $idPedido]
                );
            } elseif ($idEstadoPedido === 4) {
                $this->execute(
                    'UPDATE pedidos
                     SET id_estado_pedido = :id_estado_pedido,
                         entregado_en = NOW()
                     WHERE id_pedido = :id_pedido',
                    ['id_estado_pedido' => $idEstadoPedido, 'id_pedido' => $idPedido]
                );
            } elseif ($idEstadoPedido === 5) {
                $this->execute(
                    'UPDATE pedidos
                     SET id_estado_pedido = :id_estado_pedido,
                         cancelado_en = NOW()
                     WHERE id_pedido = :id_pedido',
                    ['id_estado_pedido' => $idEstadoPedido, 'id_pedido' => $idPedido]
                );
            } else {
                $this->execute(
                    'UPDATE pedidos
                     SET id_estado_pedido = :id_estado_pedido
                     WHERE id_pedido = :id_pedido',
                    ['id_estado_pedido' => $idEstadoPedido, 'id_pedido' => $idPedido]
                );
            }

            $this->db->commit();
            return true;
        } catch (Throwable $exception) {
            $this->db->rollBack();
            throw $exception;
        }
    }

    private function descontarStockPedido(int $idPedido): void
    {
        $items = $this->selectAll(
            'SELECT id_producto, cantidad FROM detalle_pedido WHERE id_pedido = :id_pedido FOR UPDATE',
            ['id_pedido' => $idPedido]
        );

        foreach ($items as $item) {
            $producto = $this->selectOne(
                'SELECT stock FROM productos WHERE id_producto = :id_producto FOR UPDATE',
                ['id_producto' => $item['id_producto']]
            );

            if (!$producto || (int) $producto['stock'] < (int) $item['cantidad']) {
                throw new RuntimeException('Stock insuficiente para completar el pago');
            }

            $this->execute(
                'UPDATE productos SET stock = stock - :cantidad WHERE id_producto = :id_producto',
                [
                    'cantidad' => $item['cantidad'],
                    'id_producto' => $item['id_producto'],
                ]
            );
        }
    }

    public function estadisticasAdministrador(): array
    {
        $totales = $this->selectOne(
            'SELECT
                (SELECT COUNT(*) FROM usuarios) AS usuarios,
                (SELECT COUNT(*) FROM clientes) AS clientes,
                (SELECT COUNT(*) FROM productos) AS productos,
                (SELECT COUNT(*) FROM pedidos) AS pedidos,
                (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE id_estado_pedido = 2) AS vendidos,
                (SELECT COALESCE(SUM(stock), 0) FROM productos) AS stock_total'
        );

        return $totales ?? [];
    }

    public function listarPedidosAdministrador(int $limite = 15): array
    {
        return $this->selectAll(
            'SELECT p.id_pedido,
                    p.id_usuario,
                    u.email AS correo,
                    u.nombre_completo AS cliente,
                    p.metodo_pago,
                    p.subtotal,
                    p.descuento,
                    p.total,
                    p.creado_en,
                    p.pagado_en,
                    ep.clave AS estado,
                    ep.nombre AS estado_nombre,
                    COUNT(dp.id_detalle_pedido) AS items
             FROM pedidos p
             INNER JOIN usuarios u ON u.id_usuario = p.id_usuario
             INNER JOIN estados_pedido ep ON ep.id_estado_pedido = p.id_estado_pedido
             LEFT JOIN detalle_pedido dp ON dp.id_pedido = p.id_pedido
               GROUP BY p.id_pedido, p.id_usuario, u.email, u.nombre_completo, p.metodo_pago, p.subtotal, p.descuento, p.total, p.creado_en, p.pagado_en, ep.clave, ep.nombre
             ORDER BY p.id_pedido DESC
             LIMIT ' . (int) $limite
        );
    }

    public function listarClientes(): array
    {
        return $this->selectAll(
            'SELECT u.id_usuario,
                    u.nombre_completo AS nombre,
                    u.email,
                    r.nombre_rol AS rol,
                    c.telefono,
                    c.direccion
             FROM usuarios u
             INNER JOIN roles r ON r.id_rol = u.id_rol
             LEFT JOIN clientes c ON c.id_usuario = u.id_usuario
             ORDER BY u.id_usuario DESC'
        );
    }
}
