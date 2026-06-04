<?php
require 'config/ConexionDB.php';
try {
    $db = (new ConexionDB())->connect();
    echo "CONNECT_OK\n";
} catch (Throwable $e) {
    echo $e->getMessage() . "\n";
}
