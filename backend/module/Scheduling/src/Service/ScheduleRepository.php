<?php

declare(strict_types=1);

namespace Scheduling\Service;

use PDO;
use Scheduling\Algorithm\ColoringResult;
use Scheduling\Algorithm\ScheduleValidator;
use Scheduling\Data\DatasetRepository;
use Throwable;

final class ScheduleRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function create(
        int $batchId,
        ColoringResult $result,
        array $calendar,
        string $startDate,
        array $times,
        ?int $userId,
        array $excludedDates = [],
        bool $onePerDay = false,
    ): int {
        $this->pdo->beginTransaction();
        try {
            $stmt = $this->pdo->prepare(
                "INSERT INTO schedules (batch_id, algorithm, status, num_slots, time_ms, start_date, times, excluded_dates, one_per_day, created_by)
                 VALUES (?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?) RETURNING id",
            );
            $stmt->execute([
                $batchId, $result->algorithm, $result->slotCount(), round($result->timeMs, 4),
                $startDate, implode(',', $times), implode(',', $excludedDates), $onePerDay ? 'true' : 'false', $userId,
            ]);
            $scheduleId = (int) $stmt->fetchColumn();

            $slotStmt = $this->pdo->prepare(
                'INSERT INTO schedule_slots (schedule_id, slot_index, exam_date, exam_time) VALUES (?, ?, ?, ?)',
            );
            foreach ($calendar as $slot) {
                $slotStmt->execute([$scheduleId, $slot['slot'], $slot['date'], $slot['time']]);
            }

            $courseIds = $this->pdo->query('SELECT code, id FROM courses')->fetchAll(PDO::FETCH_KEY_PAIR);
            $assignStmt = $this->pdo->prepare(
                'INSERT INTO schedule_assignments (schedule_id, course_id, slot_index) VALUES (?, ?, ?)',
            );
            foreach ($result->colors as $code => $slot) {
                $assignStmt->execute([$scheduleId, $courseIds[(string) $code], $slot]);
            }

            $this->pdo->commit();
            return $scheduleId;
        } catch (Throwable $e) {
            $this->pdo->rollBack();
            throw $e;
        }
    }

    public function list(): array
    {
        $rows = $this->pdo->query(
            "SELECT s.id, s.batch_id, s.algorithm, s.status, s.num_slots, s.time_ms, s.start_date, s.times, s.excluded_dates, s.one_per_day,
                    (SELECT COUNT(DISTINCT exam_date) FROM schedule_slots WHERE schedule_id = s.id) AS exam_days,
                    s.created_at, s.published_at, u.email AS created_by_email,
                    b.source, b.file_name, b.students, b.courses, b.enrollments,
                    (SELECT MIN(exam_date) FROM schedule_slots WHERE schedule_id = s.id) AS first_date,
                    (SELECT MAX(exam_date) FROM schedule_slots WHERE schedule_id = s.id) AS last_date
             FROM schedules s
             JOIN import_batches b ON b.id = s.batch_id
             LEFT JOIN users u ON u.id = s.created_by
             ORDER BY s.id DESC",
        )->fetchAll();
        return array_map([$this, 'summaryRow'], $rows);
    }

    public function publishedId(): ?int
    {
        $id = $this->pdo->query("SELECT id FROM schedules WHERE status = 'published' LIMIT 1")->fetchColumn();
        return $id === false ? null : (int) $id;
    }

    public function find(int $id, DatasetRepository $datasets): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT s.*, b.source, b.file_name, b.students, b.courses, b.enrollments, u.email AS created_by_email
             FROM schedules s JOIN import_batches b ON b.id = s.batch_id
             LEFT JOIN users u ON u.id = s.created_by WHERE s.id = ?',
        );
        $stmt->execute([$id]);
        $schedule = $stmt->fetch();
        if ($schedule === false) {
            return null;
        }

        $courses     = $datasets->courses((int) $schedule['batch_id']);
        $enrollments = $datasets->enrollments((int) $schedule['batch_id']);
        $graph       = SolverService::buildGraph($courses, $enrollments);
        $byCode      = [];
        foreach ($courses as $c) {
            $byCode[$c['code']] = $c + ['degree' => $graph->degree($c['code'])];
        }

        $slotStmt = $this->pdo->prepare(
            'SELECT sl.slot_index, sl.exam_date, sl.exam_time, c.code
             FROM schedule_slots sl
             LEFT JOIN schedule_assignments a ON a.schedule_id = sl.schedule_id AND a.slot_index = sl.slot_index
             LEFT JOIN courses c ON c.id = a.course_id
             WHERE sl.schedule_id = ?
             ORDER BY sl.slot_index, c.code',
        );
        $slotStmt->execute([$id]);

        $timetable = [];
        $colors    = [];
        foreach ($slotStmt->fetchAll() as $row) {
            $slot = (int) $row['slot_index'];
            if (! isset($timetable[$slot])) {
                $date = (string) $row['exam_date'];
                $timetable[$slot] = [
                    'slot'    => $slot,
                    'label'   => 'T' . ($slot + 1),
                    'date'    => $date,
                    'weekday' => SlotCalendar::weekdayName($date),
                    'time'    => substr((string) $row['exam_time'], 0, 5),
                    'courses' => [],
                ];
            }
            if ($row['code'] !== null) {
                $code = (string) $row['code'];
                $colors[$code] = $slot;
                $timetable[$slot]['courses'][] = $byCode[$code] ?? [
                    'code' => $code, 'name' => $code, 'program' => '', 'year' => 0, 'students' => 0, 'degree' => 0,
                ];
            }
        }

        $validator = new ScheduleValidator();
        $conflicts = $validator->conflicts($graph, $colors);
        $missing   = $validator->unassigned($graph, $colors);

        $dateOf = [];
        foreach ($timetable as $slotData) {
            foreach ($slotData['courses'] as $course) {
                $dateOf[$course['code']] = $slotData['date'];
            }
        }
        $sameDay = 0;
        foreach ($graph->edges() as $edge) {
            if (isset($dateOf[$edge['source']], $dateOf[$edge['target']]) && $dateOf[$edge['source']] === $dateOf[$edge['target']]) {
                $sameDay++;
            }
        }
        $onePerDay = in_array($schedule['one_per_day'] ?? false, [true, 't', 'true', 1, '1'], true);

        $timetable = array_values($timetable);
        $schedule['exam_days']  = count(array_unique(array_column($timetable, 'date')));
        $schedule['first_date'] = $timetable[0]['date'] ?? null;
        $schedule['last_date']  = $timetable === [] ? null : $timetable[count($timetable) - 1]['date'];

        return $this->summaryRow($schedule) + [
            'timetable'  => $timetable,
            'validation' => [
                'valid'            => $conflicts === [] && $missing === [] && (! $onePerDay || $sameDay === 0),
                'conflicts'        => count($conflicts),
                'unassigned'       => count($missing),
                'edges'            => $graph->edgeCount(),
                'sameDayConflicts' => $sameDay,
            ],
        ];
    }

    public function publish(int $id): bool
    {
        $this->pdo->beginTransaction();
        try {
            $this->pdo->prepare(
                "UPDATE schedules SET status = 'draft', published_at = NULL WHERE status = 'published' AND id <> ?",
            )->execute([$id]);
            $stmt = $this->pdo->prepare("UPDATE schedules SET status = 'published', published_at = NOW() WHERE id = ?");
            $stmt->execute([$id]);
            $this->pdo->commit();
            return $stmt->rowCount() === 1;
        } catch (Throwable $e) {
            $this->pdo->rollBack();
            throw $e;
        }
    }

    public function unpublish(int $id): bool
    {
        $stmt = $this->pdo->prepare("UPDATE schedules SET status = 'draft', published_at = NULL WHERE id = ? AND status = 'published'");
        $stmt->execute([$id]);
        return $stmt->rowCount() === 1;
    }

    public function deleteAllDrafts(): int
    {
        return (int) $this->pdo->exec("DELETE FROM schedules WHERE status = 'draft'");
    }

    public function deleteDraft(int $id): bool
    {
        $stmt = $this->pdo->prepare("DELETE FROM schedules WHERE id = ? AND status = 'draft'");
        $stmt->execute([$id]);
        return $stmt->rowCount() === 1;
    }

    private function summaryRow(array $row): array
    {
        return [
            'id'          => (int) $row['id'],
            'batchId'     => (int) $row['batch_id'],
            'algorithm'   => (string) $row['algorithm'],
            'status'      => (string) $row['status'],
            'slots'       => (int) $row['num_slots'],
            'timeMs'      => (float) $row['time_ms'],
            'startDate'   => $row['start_date'] !== null ? (string) $row['start_date'] : null,
            'times'       => $row['times'] ? explode(',', (string) $row['times']) : [],
            'excludedDates' => ! empty($row['excluded_dates']) ? explode(',', (string) $row['excluded_dates']) : [],
            'onePerDay'     => in_array($row['one_per_day'] ?? false, [true, 't', 'true', 1, '1'], true),
            'days'          => isset($row['exam_days']) ? (int) $row['exam_days'] : null,
            'firstDate'   => $row['first_date'] ?? null,
            'lastDate'    => $row['last_date'] ?? null,
            'createdAt'   => (string) $row['created_at'],
            'publishedAt' => $row['published_at'] !== null ? (string) $row['published_at'] : null,
            'createdBy'   => $row['created_by_email'] ?? null,
            'dataset'     => [
                'source'      => (string) $row['source'],
                'fileName'    => $row['file_name'],
                'students'    => (int) $row['students'],
                'courses'     => (int) $row['courses'],
                'enrollments' => (int) $row['enrollments'],
            ],
        ];
    }
}
