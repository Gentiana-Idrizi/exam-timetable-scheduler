<?php

declare(strict_types=1);

namespace SchedulingTest\Auth;

use PHPUnit\Framework\TestCase;
use Scheduling\Auth\AuthService;
use Scheduling\Auth\Jwt;

final class JwtTest extends TestCase
{
    private const SECRET = 'sekret-testues-me-te-pakten-32-karaktere!!';

    public function testTokenIsVerifiedAndReturnsClaims(): void
    {
        $jwt    = new Jwt(self::SECRET, 3600);
        $claims = $jwt->decode($jwt->encode(['sub' => 7, 'role' => 'admin']));
        self::assertSame(7, $claims['sub']);
        self::assertSame('admin', $claims['role']);
    }

    public function testTamperedTokenIsRejected(): void
    {
        $jwt   = new Jwt(self::SECRET);
        $token = $jwt->encode(['sub' => 1, 'role' => 'student']);
        [$h, , $s] = explode('.', $token);
        $forged = rtrim(strtr(base64_encode((string) json_encode(['sub' => 1, 'role' => 'admin', 'exp' => time() + 99])), '+/', '-_'), '=');
        self::assertNull($jwt->decode("$h.$forged.$s"));
        self::assertNull((new Jwt(str_repeat('x', 40)))->decode($token));
    }

    public function testExpiredTokenIsRejected(): void
    {
        $jwt   = new Jwt(self::SECRET, 60);
        $token = $jwt->encode(['sub' => 1], now: 1_000_000);
        self::assertNull($jwt->decode($token, now: 1_000_061));
        self::assertNotNull($jwt->decode($token, now: 1_000_059));
    }

    public function testOnlyOfficialEmailsAreAllowed(): void
    {
        self::assertTrue(AuthService::isUniversityEmail('emri.mbiemri@student.uni-pr.edu'));
        self::assertTrue(AuthService::isUniversityEmail('Profesori@UNI-PR.EDU'));
        self::assertFalse(AuthService::isUniversityEmail('dikush@gmail.com'));
        self::assertFalse(AuthService::isUniversityEmail('x@uni-pr.edu.evil.com'));
        self::assertFalse(AuthService::isUniversityEmail('x@fake-uni-pr.edu'));
        self::assertSame('student', AuthService::roleForEmail('a@student.uni-pr.edu'));
        self::assertSame('staff', AuthService::roleForEmail('a@uni-pr.edu'));
        self::assertSame('Gentiana Idrizi', AuthService::nameFromEmail('gentiana.idrizi@student.uni-pr.edu'));
        self::assertTrue(AuthService::isValidStudentCode('200719100024'));
        self::assertFalse(AuthService::isValidStudentCode('12345'));
        self::assertFalse(AuthService::isValidStudentCode('2007-1910'));
    }
}
