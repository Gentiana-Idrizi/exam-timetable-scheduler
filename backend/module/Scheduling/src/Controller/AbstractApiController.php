<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use InvalidArgumentException;
use Laminas\Http\Request;
use Laminas\Http\Response;
use Laminas\Mvc\Controller\AbstractActionController;
use PDO;
use Psr\Container\ContainerInterface;
use Scheduling\Auth\AuthService;
use Scheduling\Auth\Jwt;
use Scheduling\Auth\UserRepository;
use Scheduling\Data\DatasetRepository;
use Scheduling\Service\ScheduleRepository;
use Scheduling\Service\SlotCalendar;

abstract class AbstractApiController extends AbstractActionController
{
    private ?PDO $pdo = null;
    private ?array $user = null;
    private bool $userResolved = false;

    public function __construct(protected readonly ContainerInterface $container)
    {
    }

    protected function json(array $data, int $status = 200): Response
    {
        $response = $this->getResponse();
        $response->setStatusCode($status);
        $response->getHeaders()->addHeaderLine('Content-Type', 'application/json; charset=utf-8');
        $response->setContent((string) json_encode(
            $data,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION,
        ));
        return $response;
    }

    protected function error(string $message, int $status = 400, array $extra = []): Response
    {
        return $this->json(['error' => $message] + $extra, $status);
    }

    protected function request(): Request
    {
        $request = $this->getRequest();
        return $request;
    }

    protected function method(): string
    {
        return strtoupper($this->request()->getMethod());
    }

    protected function jsonBody(): array
    {
        $content = $this->request()->getContent();
        if ($content === '') {
            return [];
        }
        $data = json_decode($content, true);
        return is_array($data) ? $data : [];
    }

    protected function routeId(): int
    {
        return (int) $this->params()->fromRoute('id', 0);
    }

    protected function config(): array
    {
        $config = $this->container->get('config');
        return $config;
    }

    protected function pdo(): PDO
    {
        return $this->pdo ??= $this->container->get(PDO::class);
    }

    protected function datasets(): DatasetRepository
    {
        return new DatasetRepository($this->pdo());
    }

    protected function schedules(): ScheduleRepository
    {
        return new ScheduleRepository($this->pdo());
    }

    protected function auth(): AuthService
    {
        $config = $this->config();
        $auth   = $config['auth'] ?? [];
        return new AuthService(
            new UserRepository($this->pdo()),
            new Jwt(self::jwtSecret($auth), (int) ($auth['token_ttl'] ?? 28800)),
        );
    }

    private static function jwtSecret(array $auth): string
    {
        $secret = (string) ($auth['jwt_secret'] ?? '');
        if (strlen($secret) >= 32) {
            return $secret;
        }
        $file = (string) ($auth['key_file'] ?? 'data/jwt.key');
        if (is_file($file)) {
            $stored = trim((string) file_get_contents($file));
            if (strlen($stored) >= 32) {
                return $stored;
            }
        }
        $generated = bin2hex(random_bytes(32));
        file_put_contents($file, $generated);
        return $generated;
    }

    protected function currentUser(): ?array
    {
        if ($this->userResolved) {
            return $this->user;
        }
        $this->userResolved = true;

        $header = $this->request()->getHeader('Authorization');
        $value  = $header !== false ? $header->getFieldValue() : ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
        if (! is_string($value) || ! preg_match('/^Bearer\s+(\S+)$/i', $value, $m)) {
            return null;
        }
        return $this->user = $this->auth()->userFromToken($m[1]);
    }

    protected function denyUnless(string ...$roles): ?Response
    {
        $user = $this->currentUser();
        if ($user === null) {
            return $this->error('Duhet të kyçeni për të vazhduar.', 401);
        }
        if ($roles !== [] && ! in_array($user['role'], $roles, true)) {
            return $this->error('Nuk keni qasje në këtë veprim. Kërkohet roli i administratorit.', 403);
        }
        return null;
    }

    protected function clamp(mixed $value, int $min, int $max, int $default): int
    {
        if (! is_numeric($value)) {
            return $default;
        }
        return max($min, min($max, (int) $value));
    }

    protected function times(mixed $times): array
    {
        $default = $this->config()['scheduling']['default_times'] ?? ['09:00', '12:00', '15:00'];
        if (is_string($times)) {
            $times = array_map('trim', explode(',', $times));
        }
        if (! is_array($times)) {
            return $default;
        }
        $valid = array_values(array_unique(array_filter(
            $times,
            static fn ($t): bool => is_string($t) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $t) === 1,
        )));
        sort($valid);
        return $valid === [] ? $default : $valid;
    }

    protected function startDate(mixed $value): string
    {
        if (! is_string($value) || $value === '') {
            return SlotCalendar::nextMonday();
        }
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) !== 1 || ! checkdate((int) substr($value, 5, 2), (int) substr($value, 8, 2), (int) substr($value, 0, 4))) {
            throw new InvalidArgumentException('Data e fillimit duhet të jetë në formatin VVVV-MM-DD.');
        }
        return $value;
    }
}
