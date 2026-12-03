<?php

declare(strict_types=1);

use Scheduling\Auth\UserRepository;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';

$file = $argv[1] ?? 'data/seed/stafi-fiek.json';
if (! is_file($file)) {
    fwrite(STDERR, "File not found: $file\n");
    exit(1);
}
$staff = json_decode((string) file_get_contents($file), true);
if (! is_array($staff)) {
    fwrite(STDERR, "Invalid JSON file.\n");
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

$users   = new UserRepository($pdo);
$created = 0;
$updated = 0;

$pdo->beginTransaction();
foreach ($staff as $person) {
    $email = strtolower(trim((string) $person['email']));
    if (preg_match('/^[a-z0-9._%+-]+@uni-pr\.edu$/', $email) !== 1) {
        fwrite(STDERR, "Skipped (invalid e-mail): $email\n");
        continue;
    }
    $existing = $users->findByEmail($email);
    if ($existing !== null && $existing['role'] === 'admin') {
        fwrite(STDERR, "Skipped (administrator account): $email\n");
        continue;
    }
    if ($existing === null) {
        $id = $users->create($email, (string) $person['passwordHash'], 'staff', (string) $person['name']);
        $created++;
    } else {
        $id = (int) $existing['id'];
        $users->updatePassword($id, (string) $person['passwordHash']);
        $updated++;
    }
    $users->updateProfile($id, [
        'full_name'      => (string) $person['name'],
        'academic_title' => $person['title'] ?? null,
        'faculty'        => $person['faculty'] ?? 'Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike',
    ]);
    $users->setCourseCodes($id, array_map('strval', $person['courses'] ?? []));
}
$pdo->commit();

echo "Academic staff: $created new accounts, $updated updated.\n";
