<?php

declare(strict_types=1);

namespace Scheduling;

use Laminas\Http\Response;
use Laminas\Mvc\Application;
use Laminas\Mvc\MvcEvent;
use Throwable;

final class Module
{
    public function getConfig(): array
    {
        $config = include __DIR__ . '/../config/module.config.php';
        return $config;
    }

    public function onBootstrap(MvcEvent $event): void
    {
        $events = $event->getApplication()->getEventManager();
        $events->attach(MvcEvent::EVENT_DISPATCH_ERROR, [$this, 'onError'], 100);
        $events->attach(MvcEvent::EVENT_RENDER_ERROR, [$this, 'onError'], 100);
    }

    public function onError(MvcEvent $event): ?Response
    {
        $response = $event->getResponse();
        if (! $response instanceof Response) {
            return null;
        }

        $error     = (string) $event->getError();
        $exception = $event->getParam('exception');
        $notFound  = in_array($error, [
            Application::ERROR_ROUTER_NO_MATCH,
            Application::ERROR_CONTROLLER_NOT_FOUND,
            Application::ERROR_CONTROLLER_INVALID,
        ], true);

        $payload = $notFound
            ? ['error' => 'Burimi nuk u gjet.']
            : ['error' => 'Gabim i brendshëm në server.'];

        if (! $notFound && $exception instanceof Throwable && getenv('APP_ENV') !== 'production') {
            $payload['message'] = $exception->getMessage();
            $payload['file']    = $exception->getFile() . ':' . $exception->getLine();
        }

        $response->setStatusCode($notFound ? 404 : 500);
        $response->getHeaders()->addHeaderLine('Content-Type', 'application/json; charset=utf-8');
        $response->setContent((string) json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

        $event->setResult($response);
        $event->stopPropagation(true);
        return $response;
    }
}
