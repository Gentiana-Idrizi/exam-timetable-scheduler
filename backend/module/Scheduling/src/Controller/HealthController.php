<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use Throwable;

final class HealthController extends AbstractApiController
{
    public function indexAction()
    {
        $db = ['status' => 'ok'];
        try {
            $pdo = $this->pdo();
            $db['tables'] = (int) $pdo->query(
                "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public'",
            )->fetchColumn();
            $db['admins'] = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn();
        } catch (Throwable $e) {
            $db = ['status' => 'error', 'message' => $e->getPrevious()?->getMessage() ?? $e->getMessage()];
        }

        return $this->json(['ok' => true, 'php' => PHP_VERSION, 'db' => $db]);
    }
}
