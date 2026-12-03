<?php

declare(strict_types=1);

return [
    'db' => [
        'dsn'      => 'pgsql:host=localhost;port=5432;dbname=exam_timetable',
        'username' => 'postgres',
        'password' => '',
    ],
    'auth' => [
        'jwt_secret' => '',
        'key_file'   => 'data/jwt.key',
        'token_ttl'  => 8 * 3600,
    ],
    'scheduling' => [
        'default_times'     => ['09:00', '12:00', '15:00'],
        'skip_weekends'     => true,
        'demo_max_courses'  => 80,
        'demo_max_students' => 5000,
    ],
];
