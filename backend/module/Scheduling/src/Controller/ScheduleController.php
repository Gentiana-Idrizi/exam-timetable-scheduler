<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use InvalidArgumentException;
use Scheduling\Service\KosovoHolidays;
use Scheduling\Service\SolverService;

final class ScheduleController extends AbstractApiController
{
    public function collectionAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() === 'GET') {
            $active = $this->datasets()->latestBatch();
            return $this->json([
                'schedules'     => $this->schedules()->list(),
                'activeBatchId' => $active !== null ? (int) $active['id'] : null,
            ]);
        }
        if ($this->method() !== 'POST') {
            return $this->error('Metodë e palejuar.', 405);
        }

        $datasets = $this->datasets();
        $batch    = $datasets->latestBatch();
        if ($batch === null) {
            return $this->error('Nuk ka të dhëna. Importoni paraqitjet te “Të dhënat” para gjenerimit të orarit.', 422);
        }

        $body = $this->jsonBody();
        try {
            $startDate = $this->startDate($body['startDate'] ?? null);
        } catch (InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        }
        $times         = $this->times($body['times'] ?? null);
        $excludedDates = $this->dates($body['excludedDates'] ?? []);
        $skipWeekends = ! array_key_exists('skipWeekends', $body) || (bool) $body['skipWeekends'];
        $algorithmKey = in_array($body['algorithm'] ?? 'dsatur', SolverService::ALGORITHMS, true)
            ? (string) ($body['algorithm'] ?? 'dsatur')
            : 'dsatur';

        $courses     = $datasets->courses((int) $batch['id']);
        $enrollments = $datasets->enrollments((int) $batch['id']);
        $graph       = SolverService::buildGraph($courses, $enrollments);
        $result      = SolverService::algorithm($algorithmKey)->solve($graph);

        $onePerDay = ! array_key_exists('onePerDay', $body) || (bool) $body['onePerDay'];

        $solver = new SolverService();
        $byCode = array_column($solver->nodes($courses, $enrollments, $graph), null, 'code');
        if ($onePerDay) {
            $plan     = $solver->daySchedule($result, $byCode, $startDate, $times, $skipWeekends, $excludedDates);
            $result   = $plan['result'];
            $calendar = $plan['calendar'];
        } else {
            $calendar = array_map(
                static fn (array $slot): array => ['slot' => $slot['slot'], 'date' => $slot['date'], 'time' => $slot['time']],
                $solver->timetable($result, $byCode, $startDate, $times, $skipWeekends, $excludedDates),
            );
        }

        $user = $this->currentUser();
        $id   = $this->schedules()->create(
            (int) $batch['id'], $result, $calendar, $startDate, $times, (int) $user['id'], $excludedDates, $onePerDay,
        );

        return $this->json(['schedule' => $this->schedules()->find($id, $datasets)], 201);
    }

    public function itemAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        $id = $this->routeId();

        if ($this->method() === 'DELETE') {
            return $this->schedules()->deleteDraft($id)
                ? $this->json(['deleted' => true])
                : $this->error('Vetëm oraret draft mund të fshihen.', 409);
        }

        $schedule = $this->schedules()->find($id, $this->datasets());
        return $schedule === null
            ? $this->error('Orari nuk u gjet.', 404)
            : $this->json(['schedule' => $schedule]);
    }

    public function publishAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'POST') {
            return $this->error('Përdor metodën POST.', 405);
        }
        $id       = $this->routeId();
        $schedule = $this->schedules()->find($id, $this->datasets());
        if ($schedule === null) {
            return $this->error('Orari nuk u gjet.', 404);
        }
        if (! $schedule['validation']['valid']) {
            return $this->error('Orari ka konflikte ose lëndë pa termin dhe nuk mund të publikohet.', 409);
        }
        $active = $this->datasets()->latestBatch();
        if ($active === null || (int) $active['id'] !== (int) $schedule['batchId']) {
            return $this->error(sprintf(
                'Ky orar është gjeneruar nga të dhëna të vjetra (%s). Gjeneroni një orar të ri nga importi aktiv (%s) dhe publikoni atë, që studentët të shohin provimet e tyre.',
                $schedule['dataset']['fileName'] ?? 'të gjeneruara',
                $active['file_name'] ?? 'pa të dhëna',
            ), 409);
        }
        $this->schedules()->publish($id);
        return $this->json(['schedule' => $this->schedules()->find($id, $this->datasets())]);
    }

    public function unpublishAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'POST') {
            return $this->error('Përdor metodën POST.', 405);
        }
        $id = $this->routeId();
        if (! $this->schedules()->unpublish($id)) {
            return $this->error('Ky orar nuk është i publikuar.', 409);
        }
        return $this->json(['schedule' => $this->schedules()->find($id, $this->datasets())]);
    }

    public function publishedAction()
    {
        if ($deny = $this->denyUnless()) {
            return $deny;
        }
        $id = $this->schedules()->publishedId();
        if ($id === null) {
            return $this->json([
                'published' => false,
                'message'   => 'Orari përfundimtar i provimeve nuk është caktuar ende.',
            ]);
        }
        $schedule = $this->schedules()->find($id, $this->datasets());

        $user        = $this->currentUser();
        $studentCode = $user['studentCode'] ?? null;
        $mine        = null;
        if ($user['role'] === 'student') {
            $mine = $studentCode !== null
                ? $this->datasets()->coursesOfStudent((int) $schedule['batchId'], (string) $studentCode)
                : null;
        } else {
            $teaching = $this->auth()->courseCodes((int) $user['id']);
            if ($teaching !== []) {
                $inSchedule = [];
                foreach ($schedule['timetable'] as $slot) {
                    foreach ($slot['courses'] as $course) {
                        $inSchedule[$course['code']] = true;
                    }
                }
                $mine = array_values(array_filter($teaching, static fn (string $c): bool => isset($inSchedule[$c])));
            }
        }

        return $this->json([
            'published'   => true,
            'schedule'    => $schedule,
            'myCourses'   => $mine,
            'studentCode' => $studentCode,
        ]);
    }

    public function draftsAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'DELETE') {
            return $this->error('Përdor metodën DELETE.', 405);
        }
        return $this->json(['deleted' => $this->schedules()->deleteAllDrafts()]);
    }

    public function holidaysAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        $year = $this->clamp($this->request()->getQuery('year'), 2000, 2099, (int) date('Y'));
        return $this->json(['year' => $year, 'holidays' => (new KosovoHolidays())->forYear($year)]);
    }

    private function dates(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }
        $dates = [];
        foreach (array_slice($value, 0, 200) as $d) {
            if (is_string($d) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $d, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
                $dates[$d] = true;
            }
        }
        $list = array_keys($dates);
        sort($list);
        return $list;
    }
}
