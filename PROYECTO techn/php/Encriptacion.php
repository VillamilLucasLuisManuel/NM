<?php

class Encriptacion
{
    private string $cipher = 'AES-256-CBC';
    private string $key;

    public function __construct(?string $key = null)
    {
        $this->key = hash('sha256', $key ?? ($_ENV['TECHCORE_CRYPT_KEY'] ?? 'techcore-demo-key'), true);
    }

    public function cifrar(string $texto): string
    {
        $ivLength = openssl_cipher_iv_length($this->cipher);
        $iv = random_bytes($ivLength);
        $raw = openssl_encrypt($texto, $this->cipher, $this->key, OPENSSL_RAW_DATA, $iv);
        if ($raw === false) {
            throw new RuntimeException('No fue posible cifrar la información');
        }

        $mac = hash_hmac('sha256', $iv . $raw, $this->key, true);
        return base64_encode($iv . $mac . $raw);
    }

    public function decifrar(string $texto): string|false
    {
        $payload = base64_decode($texto, true);
        if ($payload === false) {
            return false;
        }

        $ivLength = openssl_cipher_iv_length($this->cipher);
        $macLength = 32;
        if (strlen($payload) <= ($ivLength + $macLength)) {
            return false;
        }

        $iv = substr($payload, 0, $ivLength);
        $mac = substr($payload, $ivLength, $macLength);
        $raw = substr($payload, $ivLength + $macLength);
        $expectedMac = hash_hmac('sha256', $iv . $raw, $this->key, true);

        if (!hash_equals($mac, $expectedMac)) {
            return false;
        }

        $decrypted = openssl_decrypt($raw, $this->cipher, $this->key, OPENSSL_RAW_DATA, $iv);
        return $decrypted === false ? false : $decrypted;
    }

    public function hashPassword(string $password): string
    {
        return password_hash($password, PASSWORD_DEFAULT);
    }

    public function verifyPassword(string $password, string $hash): bool
    {
        return password_verify($password, $hash);
    }
}
