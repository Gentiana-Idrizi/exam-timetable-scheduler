<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use Scheduling\Auth\AuthException;

final class AuthController extends AbstractApiController
{
    public function registerAction()
    {
        if ($this->method() !== 'POST') {
            return $this->error('Përdor metodën POST.', 405);
        }
        $body = $this->jsonBody();
        try {
            return $this->json($this->auth()->register(
                (string) ($body['email'] ?? ''),
                (string) ($body['password'] ?? ''),
                isset($body['name']) ? (string) $body['name'] : null,
                isset($body['studentCode']) ? (string) $body['studentCode'] : null,
            ), 201);
        } catch (AuthException $e) {
            return $this->error($e->getMessage(), $e->status());
        }
    }

    public function loginAction()
    {
        if ($this->method() !== 'POST') {
            return $this->error('Përdor metodën POST.', 405);
        }
        $body = $this->jsonBody();
        try {
            return $this->json($this->auth()->login(
                (string) ($body['email'] ?? ''),
                (string) ($body['password'] ?? ''),
            ));
        } catch (AuthException $e) {
            return $this->error($e->getMessage(), $e->status());
        }
    }

    public function meAction()
    {
        if ($deny = $this->denyUnless()) {
            return $deny;
        }
        return $this->json(['user' => $this->currentUser()]);
    }

    public function profileAction()
    {
        if ($deny = $this->denyUnless()) {
            return $deny;
        }
        $userId = (int) $this->currentUser()['id'];
        try {
            if ($this->method() === 'GET') {
                return $this->json(['profile' => $this->auth()->profile($userId)]);
            }
            if ($this->method() !== 'POST') {
                return $this->error('Metodë e palejuar.', 405);
            }
            $profile = $this->auth()->updateProfile($userId, $this->jsonBody());
            return $this->json(['profile' => $profile, 'user' => $profile]);
        } catch (AuthException $e) {
            return $this->error($e->getMessage(), $e->status());
        }
    }
}
