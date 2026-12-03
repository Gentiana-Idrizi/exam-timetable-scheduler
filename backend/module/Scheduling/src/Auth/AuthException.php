<?php

declare(strict_types=1);

namespace Scheduling\Auth;

use RuntimeException;

final class AuthException extends RuntimeException
{
    public function __construct(string $message, private readonly int $status = 400)
    {
        parent::__construct($message);
    }

    public function status(): int
    {
        return $this->status;
    }
}
