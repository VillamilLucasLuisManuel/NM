<?php

class ConexionDB
{
    private string $host = 'localhost';
    private array $ports = [3308, 3306];
    private string $dbName = 'techcore_db';
    private string $username = 'root';
    private string $password = '';
    private array $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    public function connect(): PDO
    {
        $lastException = null;

        foreach ($this->ports as $port) {
            try {
                $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $this->host, $port, $this->dbName);
                return new PDO($dsn, $this->username, $this->password, $this->options);
            } catch (PDOException $exception) {
                $lastException = $exception;
            }
        }

        throw new PDOException(
            'No fue posible conectar a MySQL en los puertos configurados',
            (int) ($lastException?->getCode() ?: 0),
            $lastException
        );
    }
}
