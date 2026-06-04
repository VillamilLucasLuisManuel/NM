#!/usr/bin/env pwsh
# Levanta comprobaciones HTTP simples contra el servidor PHP local (asume server en http://127.0.0.1:8000)
$base = 'http://127.0.0.1:8000'
$endpoints = @(
    '/api/API.php?accion=home',
    '/api/API.php?accion=catalogo',
    '/api/API.php?accion=mis_pedidos',
    '/api/API.php?accion=dashboard_admin'
)
foreach ($ep in $endpoints) {
    $url = "$base$ep"
    try {
        $res = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 10
        Write-Output "OK: $url -> Status $($res.StatusCode)"
        $body = $res.Content
        if ($body.Length -gt 800) { $snippet = $body.Substring(0,800) + '...'; } else { $snippet = $body }
        Write-Output $snippet
    } catch {
        Write-Output "ERROR: $url -> $($_.Exception.Message)"
    }
    Write-Output "----"
}
