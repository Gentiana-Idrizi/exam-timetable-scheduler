<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use InvalidArgumentException;
use Scheduling\Data\CsvImporter;
use Scheduling\Data\DataGenerator;
use Scheduling\Service\SolverService;

final class DataController extends AbstractApiController
{
    private const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

    public function summaryAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        $repo  = $this->datasets();
        $batch = $repo->latestBatch();
        if ($batch === null) {
            return $this->json(['batch' => null, 'courses' => [], 'history' => []]);
        }

        $courses = $repo->courses((int) $batch['id']);
        usort($courses, static fn (array $a, array $b): int => $b['students'] <=> $a['students']);

        return $this->json([
            'batch'   => $this->batchToArray($batch),
            'publishedBatchId' => $repo->publishedScheduleBatchId(),
            'courses' => $courses,
            'history' => array_map([$this, 'batchToArray'], $repo->batches(10)),
        ]);
    }

    public function importAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'POST') {
            return $this->error('Përdor metodën POST.', 405);
        }

        $file = $this->request()->getFiles()->get('file');
        if (! is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            $code = is_array($file) ? (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) : UPLOAD_ERR_NO_FILE;
            $message = match ($code) {
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'Skedari është shumë i madh për konfigurimin e PHP-së (upload_max_filesize).',
                UPLOAD_ERR_NO_FILE => 'Zgjidhni një skedar CSV.',
                default => 'Ngarkimi i skedarit dështoi (kodi ' . $code . ').',
            };
            return $this->error($message, 422);
        }
        if ((int) $file['size'] > self::MAX_UPLOAD_BYTES) {
            return $this->error('Skedari nuk mund të jetë më i madh se 10 MB.', 422);
        }
        $name = (string) ($file['name'] ?? 'paraqitjet.csv');
        if (! preg_match('/\.(csv|txt)$/i', $name)) {
            return $this->error('Lejohen vetëm skedarë .csv ose .txt.', 422);
        }

        $content = (string) file_get_contents((string) $file['tmp_name']);
        if (! mb_check_encoding($content, 'UTF-8')) {
            $content = mb_convert_encoding($content, 'UTF-8', 'Windows-1252');
        }

        $parsed = (new CsvImporter())->parse($content);
        $report = [
            'fileName'   => $name,
            'dataRows'   => $parsed['dataRows'],
            'imported'   => count($parsed['enrollments']),
            'duplicates' => $parsed['duplicates'],
            'merged'     => $parsed['merged'],
            'errorCount' => $parsed['errorCount'],
            'errors'     => $parsed['errors'],
            'hasHeader'  => $parsed['hasHeader'],
            'delimiter'  => $parsed['delimiter'] === "\t" ? 'tab' : $parsed['delimiter'],
        ];

        if ($parsed['enrollments'] === []) {
            return $this->error('Skedari nuk përmban asnjë paraqitje të vlefshme.', 422, ['report' => $report]);
        }

        $user    = $this->currentUser();
        $batchId = $this->datasets()->saveBatch('csv', $name, $parsed['courses'], $parsed['enrollments'], [], (int) $user['id']);

        return $this->json([
            'batch'  => $this->batchToArray((array) $this->datasets()->findBatch($batchId)),
            'report' => $report,
        ], 201);
    }

    public function generateAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'POST') {
            return $this->error('Përdor metodën POST.', 405);
        }
        $body = $this->jsonBody();
        $params = [
            'courses'  => $this->clamp($body['courses'] ?? null, 2, 400, 40),
            'students' => $this->clamp($body['students'] ?? null, 1, 20000, 800),
            'programs' => $this->clamp($body['programs'] ?? null, 1, 4, 4),
            'years'    => $this->clamp($body['years'] ?? null, 1, 3, 3),
            'seed'     => $this->clamp($body['seed'] ?? null, 0, PHP_INT_MAX, 42),
        ];

        $data = (new DataGenerator())->generate(
            $params['courses'], $params['students'], $params['programs'], $params['years'], $params['seed'],
        );

        $courses = [];
        foreach ($data['courses'] as $c) {
            $courses[$c['code']] = ['name' => $c['name'], 'program' => $c['program'], 'year' => $c['year']];
        }
        $meta = [];
        foreach ($data['students'] as $s) {
            $meta[$s['id']] = ['program' => $s['program'], 'year' => $s['year']];
        }

        $user    = $this->currentUser();
        $label   = sprintf('Gjeneruar: %d lëndë, %d studentë, seed %d', $params['courses'], $params['students'], $params['seed']);
        $batchId = $this->datasets()->saveBatch('generator', $label, $courses, $data['enrollments'], $meta, (int) $user['id']);

        return $this->json([
            'batch'  => $this->batchToArray((array) $this->datasets()->findBatch($batchId)),
            'params' => $params,
        ], 201);
    }

    public function batchAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'DELETE') {
            return $this->error('Përdor metodën DELETE.', 405);
        }
        $id = $this->routeId();
        return $this->datasets()->deleteBatch($id)
            ? $this->json(['deleted' => true])
            : $this->error('Importi nuk u gjet.', 404);
    }

    public function resetAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'DELETE') {
            return $this->error('Përdor metodën DELETE.', 405);
        }
        return $this->json(['deleted' => $this->datasets()->deleteAll()]);
    }

    public function graphAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        $repo  = $this->datasets();
        $batch = $repo->latestBatch();
        if ($batch === null) {
            return $this->error('Nuk ka të dhëna. Importoni një CSV ose gjeneroni të dhëna te “Të dhënat”.', 404);
        }

        $query = $this->request()->getQuery();
        try {
            $startDate = $this->startDate($query->get('startDate'));
        } catch (InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        }

        $result = (new SolverService())->solveForDisplay(
            $repo->courses((int) $batch['id']),
            $repo->enrollments((int) $batch['id']),
            $startDate,
            $this->times($query->get('times')),
        );

        return $this->json(['batch' => $this->batchToArray($batch)] + $result);
    }

    private function batchToArray(array $batch): array
    {
        return [
            'id'          => (int) $batch['id'],
            'source'      => (string) $batch['source'],
            'fileName'    => $batch['file_name'],
            'students'    => (int) $batch['students'],
            'courses'     => (int) $batch['courses'],
            'enrollments' => (int) $batch['enrollments'],
            'createdAt'   => (string) $batch['created_at'],
            'createdBy'   => $batch['created_by_email'] ?? null,
        ];
    }
}
