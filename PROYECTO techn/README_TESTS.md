# Pruebas y comprobaciones rápidas

Pasos rápidos para que puedas ver cómo ejecuto pruebas en este repositorio.

1) Levantar servidor PHP integrado (si usas XAMPP puedes omitir esto):

```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t .
```

2) Abrir las páginas principales (se abrirán en el navegador predeterminado):

```powershell
pwsh .\scripts\open_pages.ps1
```

3) Ejecutar comprobaciones HTTP básicas contra endpoints del API (asumiendo servidor en :8000):

```powershell
pwsh .\scripts\run_http_checks.ps1
```

4) Pruebas avanzadas E2E con Playwright (opcional):

- Instalar Node.js y Playwright

```bash
npm init -y
npm i -D @playwright/test
npx playwright install
```

- Crear tests en `tests/playwright/` y ejecutar `npx playwright test`.

Notas:
- `tests/smoke.php` ya valida cifrado y conexión DB.
- Los endpoints que requieren autenticación devuelven error 401 cuando no hay sesión.
