<?php
require 'config/ConexionDB.php';
require 'php/CRUD.php';
$db = (new ConexionDB())->connect();
$crud = new CRUD($db);
echo json_encode($crud->obtenerCategorias(), JSON_UNESCAPED_UNICODE);
