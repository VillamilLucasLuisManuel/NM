<?php

declare(strict_types=1);

require_once __DIR__ . '/../php/Encriptacion.php';
require_once __DIR__ . '/../config/ConexionDB.php';

$crypto = new Encriptacion();
$plain = 'TechCore123!';
$cipher = $crypto->cifrar($plain);
$roundTrip = $crypto->decifrar($cipher);

echo 'ENCRYPT:' . (($roundTrip === $plain) ? 'OK' : 'FAIL') . PHP_EOL;

try {
    $db = (new ConexionDB())->connect();
    $count = (int) $db->query('SELECT COUNT(*) FROM roles')->fetchColumn();
    echo 'DB:OK:' . $count . PHP_EOL;
} catch (Throwable $exception) {
    echo 'DB:FAIL:' . $exception->getMessage() . PHP_EOL;
}
