#!/usr/bin/env pwsh
# Abre las páginas principales del proyecto en el navegador predeterminado
$pages = @(
    "d:\\PROYECTO techn\\index.html",
    "d:\\PROYECTO techn\\vistas\\login.html",
    "d:\\PROYECTO techn\\vistas\\registro.html",
    "d:\\PROYECTO techn\\vistas\\cliente.html",
    "d:\\PROYECTO techn\\vistas\\dueno.html"
)
foreach ($p in $pages) {
    if (Test-Path $p) {
        Start-Process $p
        Start-Sleep -Milliseconds 300
        Write-Output "Opened: $p"
    } else {
        Write-Output "Not found: $p"
    }
}
