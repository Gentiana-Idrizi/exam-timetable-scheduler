<?php

declare(strict_types=1);

namespace Scheduling\Data;

use PDO;
use Throwable;

final class DatasetRepository
{
    private const CHUNK = 500;

    public function __construct(private readonly PDO $pdo)
    {
    }

    public function saveBatch(
        string $source,
        ?string $fileName,
        array $courses,
        array $enrollments,
        array $studentsMeta = [],
        ?int $userId = null,
    ): int {
        $this->pdo->beginTransaction();
        try {
            $stmt = $this->pdo->prepare(
                'INSERT INTO import_batches (source, file_name, created_by) VALUES (?, ?, ?) RETURNING id',
            );
            $stmt->execute([$source, $fileName, $userId]);
            $batchId = (int) $stmt->fetchColumn();

            $courseStmt = $this->pdo->prepare(
                'INSERT INTO courses (code, name, program, year) VALUES (?, ?, ?, ?)
                 ON CONFLICT (code) DO UPDATE SET
                    name    = CASE WHEN EXCLUDED.name = EXCLUDED.code THEN courses.name ELSE EXCLUDED.name END,
                    program = COALESCE(EXCLUDED.program, courses.program),
                    year    = COALESCE(EXCLUDED.year, courses.year)
                 RETURNING id',
            );
            $courseIds = [];
            foreach ($courses as $code => $course) {
                $courseStmt->execute([(string) $code, $course['name'], $course['program'], $course['year']]);
                $courseIds[(string) $code] = (int) $courseStmt->fetchColumn();
            }

            $studentStmt = $this->pdo->prepare(
                'INSERT INTO students (student_code, program, year) VALUES (?, ?, ?)
                 ON CONFLICT (student_code) DO UPDATE SET
                    program = COALESCE(EXCLUDED.program, students.program),
                    year    = COALESCE(EXCLUDED.year, students.year)
                 RETURNING id',
            );
            $studentIds = [];
            foreach ($enrollments as $row) {
                $code = $row['student'];
                if (! isset($studentIds[$code])) {
                    $meta = $studentsMeta[$code] ?? ['program' => null, 'year' => null];
                    $studentStmt->execute([$code, $meta['program'], $meta['year']]);
                    $studentIds[$code] = (int) $studentStmt->fetchColumn();
                }
            }

            foreach (array_chunk($enrollments, self::CHUNK) as $chunk) {
                $placeholders = implode(',', array_fill(0, count($chunk), '(?, ?, ?)'));
                $values = [];
                foreach ($chunk as $row) {
                    array_push($values, $batchId, $studentIds[$row['student']], $courseIds[$row['course']]);
                }
                $this->pdo
                    ->prepare("INSERT INTO enrollments (batch_id, student_id, course_id) VALUES $placeholders ON CONFLICT DO NOTHING")
                    ->execute($values);
            }

            $this->pdo->prepare(
                'UPDATE import_batches SET students = ?, courses = ?, enrollments = ? WHERE id = ?',
            )->execute([count($studentIds), count($courseIds), count($enrollments), $batchId]);

            $this->pdo->commit();
            return $batchId;
        } catch (Throwable $e) {
            $this->pdo->rollBack();
            throw $e;
        }
    }

    public function latestBatch(): ?array
    {
        $row = $this->pdo->query(
            'SELECT b.*, u.email AS created_by_email FROM import_batches b
             LEFT JOIN users u ON u.id = b.created_by ORDER BY b.id DESC LIMIT 1',
        )->fetch();
        return $row === false ? null : $row;
    }

    public function findBatch(int $id): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT b.*, u.email AS created_by_email FROM import_batches b LEFT JOIN users u ON u.id = b.created_by WHERE b.id = ?',
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    public function deleteBatch(int $id): bool
    {
        $stmt = $this->pdo->prepare('DELETE FROM import_batches WHERE id = ?');
        $stmt->execute([$id]);
        $this->deleteOrphans();
        return $stmt->rowCount() === 1;
    }

    public function deleteAll(): int
    {
        $count = (int) $this->pdo->exec('DELETE FROM import_batches');
        $this->deleteOrphans();
        return $count;
    }

    public function publishedScheduleBatchId(): ?int
    {
        $id = $this->pdo->query("SELECT batch_id FROM schedules WHERE status = 'published' LIMIT 1")->fetchColumn();
        return $id === false ? null : (int) $id;
    }

    private function deleteOrphans(): void
    {
        $this->pdo->exec('DELETE FROM students s WHERE NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id)');
        $this->pdo->exec(
            'DELETE FROM courses c WHERE NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id)
               AND NOT EXISTS (SELECT 1 FROM schedule_assignments a WHERE a.course_id = c.id)',
        );
    }

    public function batches(int $limit = 10): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT b.id, b.source, b.file_name, b.students, b.courses, b.enrollments, b.created_at, u.email AS created_by_email
             FROM import_batches b LEFT JOIN users u ON u.id = b.created_by ORDER BY b.id DESC LIMIT ?',
        );
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }

    public function courses(int $batchId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT c.code, c.name, c.program, c.year, COUNT(*) AS students
             FROM enrollments e JOIN courses c ON c.id = e.course_id
             WHERE e.batch_id = ?
             GROUP BY c.id ORDER BY c.code',
        );
        $stmt->execute([$batchId]);
        return array_map(static fn (array $r): array => [
            'code'     => (string) $r['code'],
            'name'     => (string) $r['name'],
            'program'  => (string) ($r['program'] ?? ''),
            'year'     => (int) ($r['year'] ?? 0),
            'students' => (int) $r['students'],
        ], $stmt->fetchAll());
    }

    public function enrollments(int $batchId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT s.student_code AS student, c.code AS course
             FROM enrollments e
             JOIN students s ON s.id = e.student_id
             JOIN courses  c ON c.id = e.course_id
             WHERE e.batch_id = ?',
        );
        $stmt->execute([$batchId]);
        return array_map(
            static fn (array $r): array => ['student' => (string) $r['student'], 'course' => (string) $r['course']],
            $stmt->fetchAll(),
        );
    }

    public function coursesOfStudent(int $batchId, string $studentCode): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT c.code FROM enrollments e
             JOIN students s ON s.id = e.student_id
             JOIN courses  c ON c.id = e.course_id
             WHERE e.batch_id = ? AND s.student_code = ?
             ORDER BY c.code',
        );
        $stmt->execute([$batchId, $studentCode]);
        return array_map('strval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }
}
