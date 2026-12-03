<?php

declare(strict_types=1);

use Scheduling\Auth\UserRepository;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';

[$script, $email, $password] = $argv + [null, null, null];
$name = $argv[3] ?? 'Faculty Administration';

if ($email === null || $password === null) {
    fwrite(STDERR, "Usage: php bin/create-admin.php <email@uni-pr.edu> <password> [\"Name\"]\n");
    exit(1);
}
$email = strtolower(trim($email));
if (preg_match('/^[a-z0-9._%+-]+@uni-pr\.edu$/', $email) !== 1) {
    fwrite(STDERR, "Error: the administrator must have a staff e-mail (@uni-pr.edu).\n");
    exit(1);
}
if (mb_strlen($password) < 8) {
    fwrite(STDERR, "Error: the password must have at least 8 characters.\n");
    exit(1);
}

$config = array_replace_recursive(
    require 'config/autoload/global.php',
    is_file('config/autoload/local.php') ? require 'config/autoload/local.php' : [],
);
$db = $config['db'];

try {
    $pdo = new PDO($db['dsn'], $db['username'], $db['password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (PDOException $e) {
    fwrite(STDERR, 'Database connection failed: ' . $e->getMessage() . "\n");
    exit(1);
}

$users    = new UserRepository($pdo);
$existing = $users->findByEmail($email);
$hash     = password_hash($password, PASSWORD_DEFAULT);

if ($existing !== null) {
    $users->updatePassword((int) $existing['id'], $hash);
    $users->updateRole((int) $existing['id'], 'admin');
    echo "Administrator updated: $email\n";
} else {
    $users->create($email, $hash, 'admin', $name);
    echo "Administrator created: $email\n";
}
