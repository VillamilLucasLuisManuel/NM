# TechCore Solutions

Proyecto web base para tienda de hardware y cómputo con PHP, MySQL y frontend HTML/CSS/JS.

## Estructura
- `index.html` inicia la experiencia pública.
- `vistas/` contiene login, registro y paneles por rol.
- `assets/css/style.css` centraliza el diseño responsivo.
- `assets/js/app.js` maneja renderizado, búsquedas y formularios.
- `config/ConexionDB.php` define la conexión PDO.
- `php/` contiene la capa operativa central: CRUD, cifrado, router y handlers GET/POST.
- `models/` contiene la lógica de negocio.
- `api/API.php` expone autenticación, catálogo y pedidos.
- `database/techcore_db.sql` es el esquema normalizado.

## Uso local (rápido)
1. Asegúrate de tener XAMPP (PHP 8+) y MySQL en ejecución.
2. Si aún no importaste la BD, importa `database/techcore_db.sql` en tu servidor MySQL.
3. Desde la raíz del proyecto, arranca el servidor PHP de desarrollo:

```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t .
```

4. Abre en el navegador:
- Inicio: http://127.0.0.1:8000/index.html
- Cliente: http://127.0.0.1:8000/vistas/cliente.html
- Dueño: http://127.0.0.1:8000/vistas/dueno.html
- Login: http://127.0.0.1:8000/vistas/login.html

## Credenciales de prueba (E2E)
- Admin: admin.e2e@local.test / Admin123!

## Pruebas rápidas (PowerShell)
```powershell
# Ejecuta el script de smoke tests (si existe)
C:\xampp\php\php.exe tests\smoke.php

# Verifica endpoint home
Invoke-WebRequest -Uri 'http://127.0.0.1:8000/php/API.php?accion=home' -UseBasicParsing | Select-Object -ExpandProperty Content
```

## Cambios realizados
- Se ajustó `php/CRUD.php` para crear idempotentemente las tablas `pedidos` y `detalle_pedido` y evitar errores DDL en entornos existentes.
- Se corrigieron consultas y se reparó parse errors detectados durante pruebas.
- Se limpiaron textos técnicos visibles en `vistas/` para una presentación limpia al cliente.

## Siguientes pasos sugeridos
- Mover o asegurar `database/techcore_db.sql` fuera del acceso público si no quieres exponer el esquema.
- Si quieres, hago un commit y/o genero capturas adicionales o un video corto del flujo E2E.

---
_Este README fue actualizado automáticamente para facilitar la verificación local de la demo._
