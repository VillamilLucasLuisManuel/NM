<?php
require 'config/ConexionDB.php';
require 'php/CRUD.php';
try {
    $db = (new ConexionDB())->connect();
    $crud = new CRUD($db);
    echo "CRUD_OK\n";
} catch (Throwable $e) {
    echo get_class($e) . ': ' . $e->getMessage() . "\n";
}
