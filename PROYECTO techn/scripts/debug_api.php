<?php
$_GET['accion'] = 'home';
$_SERVER['REQUEST_METHOD'] = 'GET';
chdir(__DIR__ . '/../');
include 'php/API.php';
