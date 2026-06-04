<?php
require __DIR__ . '/../config/ConexionDB.php';
try {
    $db = (new ConexionDB())->connect();
    $hash = password_hash('Admin123!', PASSWORD_DEFAULT);
    $stmt = $db->prepare('UPDATE usuarios SET password_hash = :h WHERE email = :e');
    $stmt->execute([':h' => $hash, ':e' => 'admin.e2e@local.test']);
    echo "UPDATED\n";
} catch (Throwable $e) {
    echo $e->getMessage() . "\n";
}
