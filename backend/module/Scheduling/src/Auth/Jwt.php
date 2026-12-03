<?php

declare(strict_types=1);

namespace Scheduling\Auth;

use InvalidArgumentException;

final class Jwt
{
    public function __construct(private readonly string $secret, private readonly int $ttlSeconds = 28800)
    {
        if (strlen($secret) < 32) {
            throw new InvalidArgumentException('Sekreti i JWT duhet të ketë të paktën 32 karaktere.');
        }
    }

    public function encode(array $claims, ?int $now = null): string
    {
        $now ??= time();
        $claims += ['iat' => $now, 'exp' => $now + $this->ttlSeconds];

        $header  = self::base64UrlEncode((string) json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $payload = self::base64UrlEncode((string) json_encode($claims, JSON_UNESCAPED_UNICODE));
        $signature = self::base64UrlEncode(hash_hmac('sha256', "$header.$payload", $this->secret, true));

        return "$header.$payload.$signature";
    }

    public function decode(string $token, ?int $now = null): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }
        [$header, $payload, $signature] = $parts;

        $expected = self::base64UrlEncode(hash_hmac('sha256', "$header.$payload", $this->secret, true));
        if (! hash_equals($expected, $signature)) {
            return null;
        }

        $headerData = json_decode(self::base64UrlDecode($header), true);
        if (! is_array($headerData) || ($headerData['alg'] ?? null) !== 'HS256') {
            return null;
        }

        $claims = json_decode(self::base64UrlDecode($payload), true);
        if (! is_array($claims) || ! isset($claims['exp']) || (int) $claims['exp'] < ($now ?? time())) {
            return null;
        }

        return $claims;
    }

    private static function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function base64UrlDecode(string $data): string
    {
        return (string) base64_decode(strtr($data, '-_', '+/'), true);
    }
}
