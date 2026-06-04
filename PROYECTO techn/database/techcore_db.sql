-- TechCore Solutions - Esquema normalizado base
-- Importar en MySQL 8+ / MariaDB con InnoDB y utf8mb4

CREATE DATABASE IF NOT EXISTS techcore_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE techcore_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS auditoria_eventos;
DROP TABLE IF EXISTS detalle_pedido;
DROP TABLE IF EXISTS pedidos;
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS marcas;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS clientes;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS estados_pedido;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS cupones_descuento;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE roles (
  id_rol INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  clave VARCHAR(30) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL,
  descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE usuarios (
  id_usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_rol INT UNSIGNED NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  usuario VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuarios_roles FOREIGN KEY (id_rol) REFERENCES roles(id_rol)
) ENGINE=InnoDB;

CREATE TABLE clientes (
  id_cliente INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT UNSIGNED NOT NULL UNIQUE,
  dni_rfc VARCHAR(50) NOT NULL UNIQUE,
  telefono VARCHAR(25) NOT NULL,
  direccion VARCHAR(255) NOT NULL,
  CONSTRAINT fk_clientes_usuarios FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE categorias (
  id_categoria INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  descripcion VARCHAR(255) NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE marcas (
  id_marca INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  activa TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE productos (
  id_producto INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(50) NOT NULL UNIQUE,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  precio DECIMAL(12,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  imagen VARCHAR(255) NULL,
  id_categoria INT UNSIGNED NOT NULL,
  id_marca INT UNSIGNED NOT NULL,
  destacado TINYINT(1) NOT NULL DEFAULT 0,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_productos_precio CHECK (precio >= 0),
  CONSTRAINT chk_productos_stock CHECK (stock >= 0),
  CONSTRAINT fk_productos_categoria FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria),
  CONSTRAINT fk_productos_marca FOREIGN KEY (id_marca) REFERENCES marcas(id_marca)
) ENGINE=InnoDB;

CREATE TABLE estados_pedido (
  id_estado_pedido INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  clave VARCHAR(30) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE pedidos (
  id_pedido INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT UNSIGNED NOT NULL,
  id_estado_pedido INT UNSIGNED NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  descuento DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pagado_en TIMESTAMP NULL DEFAULT NULL,
  enviado_en TIMESTAMP NULL DEFAULT NULL,
  entregado_en TIMESTAMP NULL DEFAULT NULL,
  cancelado_en TIMESTAMP NULL DEFAULT NULL,
  observaciones VARCHAR(255) NULL,
  CONSTRAINT fk_pedidos_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
  CONSTRAINT fk_pedidos_estado FOREIGN KEY (id_estado_pedido) REFERENCES estados_pedido(id_estado_pedido)
) ENGINE=InnoDB;

CREATE TABLE detalle_pedido (
  id_detalle_pedido INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pedido INT UNSIGNED NOT NULL,
  id_producto INT UNSIGNED NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  CONSTRAINT chk_detalle_cantidad CHECK (cantidad > 0),
  CONSTRAINT fk_detalle_pedido FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido) ON DELETE CASCADE,
  CONSTRAINT fk_detalle_producto FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
) ENGINE=InnoDB;

CREATE TABLE cupones_descuento (
  id_cupon INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo_cupon VARCHAR(50) NOT NULL UNIQUE,
  porcentaje_descuento DECIMAL(5,2) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT chk_cupon_porcentaje CHECK (porcentaje_descuento >= 0)
) ENGINE=InnoDB;

CREATE TABLE auditoria_eventos (
  id_evento BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT UNSIGNED NULL,
  evento VARCHAR(100) NOT NULL,
  contexto JSON NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_evento_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT INTO roles (clave, nombre, descripcion) VALUES
('admin', 'Administrador', 'Control total del sistema'),
('vendedor', 'Vendedor', 'Operación comercial'),
('cliente', 'Cliente', 'Compra y seguimiento de pedidos');

INSERT INTO estados_pedido (clave, nombre) VALUES
('pendiente', 'Pendiente'),
('pagado', 'Pagado'),
('enviado', 'Enviado'),
('entregado', 'Entregado'),
('cancelado', 'Cancelado');

INSERT INTO categorias (nombre, descripcion) VALUES
('Procesadores', 'CPUs y cómputo de alto rendimiento'),
('Tarjetas Gráficas', 'GPUs para gaming y diseño'),
('Laptops', 'Portátiles para trabajo y juego'),
('Almacenamiento', 'SSD, HDD y externos'),
('Periféricos', 'Teclados, mouse, audio y más');

INSERT INTO marcas (nombre) VALUES
('AMD'), ('Intel'), ('NVIDIA'), ('ASUS'), ('Lenovo'), ('Kingston'), ('Logitech');

INSERT INTO usuarios (id_rol, nombre, usuario, email, password_hash) VALUES
(1, 'Dueño TechCore', 'dueno', 'dueno@techcore.com', '$2y$10$Zr.Z1CY8AlG8KN71wF5E7.i003WA/Mm.VbciGjQ0vyE5QQC35fGhe'),
(2, 'Vendedor Demo', 'vendedor1', 'vendedor@techcore.com', '$2y$10$Zr.Z1CY8AlG8KN71wF5E7.i003WA/Mm.VbciGjQ0vyE5QQC35fGhe'),
(3, 'Cliente Demo', 'cliente1', 'cliente@correo.com', '$2y$10$Zr.Z1CY8AlG8KN71wF5E7.i003WA/Mm.VbciGjQ0vyE5QQC35fGhe');

INSERT INTO clientes (id_usuario, dni_rfc, telefono, direccion) VALUES
(3, 'RFC-CLIENTE-01', '5551234567', 'Calle Central 100, Ciudad TechCore');

INSERT INTO productos (sku, nombre, descripcion, precio, stock, imagen, id_categoria, id_marca, destacado) VALUES
('TC-PROC-001', 'AMD Ryzen 7 7700X', 'Procesador de alto desempeño', 4899.00, 24, NULL, 1, 1, 1),
('TC-GPU-002', 'NVIDIA RTX 4070', 'Tarjeta gráfica para gaming 1440p', 18999.00, 8, NULL, 2, 3, 1),
('TC-LAP-003', 'Lenovo Legion 5', 'Laptop para trabajo y juego', 21999.00, 12, NULL, 3, 5, 1),
('TC-SSD-004', 'Kingston NV2 1TB', 'SSD NVMe de gran velocidad', 1499.00, 40, NULL, 4, 6, 1),
('TC-AUD-005', 'Logitech G Pro X', 'Periférico de audio gamer', 2599.00, 18, NULL, 5, 7, 0);
