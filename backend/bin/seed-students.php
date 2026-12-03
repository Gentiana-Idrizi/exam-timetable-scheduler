<?php

declare(strict_types=1);

use Scheduling\Auth\UserRepository;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';

$file = $argv[1] ?? 'data/seed/studentet.json';
if (! is_file($file)) {
    fwrite(STDERR, "File not found: $file\n");
    exit(1);
}
$students = json_decode((string) file_get_contents($file), true);
if (! is_array($students)) {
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
$skipped = 0;

$pdo->beginTransaction();
foreach ($students as $s) {
    $email = strtolower(trim((string) $s['email']));
    $code  = trim((string) $s['studentCode']);
    if (preg_match('/^[a-z0-9._%+-]+@student\.uni-pr\.edu$/', $email) !== 1 || preg_match('/^\d{6,20}$/', $code) !== 1) {
        fwrite(STDERR, "Skipped (invalid e-mail or ID): $email\n");
        $skipped++;
        continue;
    }
    $existing = $users->findByEmail($email);
    $owner    = $users->findByStudentCode($code);
    if ($owner !== null && ($existing === null || (int) $owner['id'] !== (int) $existing['id'])) {
        fwrite(STDERR, "Skipped (ID $code is linked to {$owner['email']}): $email\n");
        $skipped++;
        continue;
    }
    if ($existing === null) {
        $id = $users->create($email, (string) $s['passwordHash'], 'student', (string) $s['name'], $code);
        $created++;
    } else {
        $id = (int) $existing['id'];
        $users->updatePassword($id, (string) $s['passwordHash']);
        $updated++;
    }
    $users->updateProfile($id, [
        'full_name'    => (string) $s['name'],
        'student_code' => $code,
        'faculty'      => $s['faculty'] ?? 'Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike',
        'program'      => $s['program'] ?? null,
        'study_year'   => isset($s['studyYear']) ? (int) $s['studyYear'] : null,
    ]);
}
$pdo->commit();

echo "Students: $created new accounts, $updated updated" . ($skipped > 0 ? ", $skipped skipped" : '') . ".\n";
