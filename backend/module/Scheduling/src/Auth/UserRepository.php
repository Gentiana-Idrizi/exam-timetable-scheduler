<?php

declare(strict_types=1);

namespace Scheduling\Auth;

use PDO;

final class UserRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findByEmail(string $email): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)');
        $stmt->execute([$email]);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    public function findById(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM users WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    public function create(string $email, string $passwordHash, string $role, ?string $fullName, ?string $studentCode = null): int
    {
        $stmt = $this->pdo->prepare(
            'INSERT INTO users (email, password_hash, role, full_name, student_code) VALUES (?, ?, ?, ?, ?) RETURNING id',
        );
        $stmt->execute([strtolower($email), $passwordHash, $role, $fullName, $studentCode]);
        return (int) $stmt->fetchColumn();
    }

    public function findByStudentCode(string $studentCode): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM users WHERE student_code = ?');
        $stmt->execute([$studentCode]);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    public function updatePassword(int $id, string $passwordHash): void
    {
        $this->pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([$passwordHash, $id]);
    }

    public function updateStudentCode(int $id, ?string $studentCode): void
    {
        $this->pdo->prepare('UPDATE users SET student_code = ? WHERE id = ?')->execute([$studentCode, $id]);
    }

    public function updateProfile(int $id, array $fields): void
    {
        $allowed = ['full_name', 'phone', 'birthplace', 'faculty', 'program', 'study_year', 'academic_title', 'department', 'student_code'];
        $fields  = array_intersect_key($fields, array_flip($allowed));
        if ($fields === []) {
            return;
        }
        $set = implode(', ', array_map(static fn (string $col): string => "$col = ?", array_keys($fields)));
        $this->pdo->prepare("UPDATE users SET $set WHERE id = ?")->execute([...array_values($fields), $id]);
    }

    public function courseCodes(int $userId): array
    {
        $stmt = $this->pdo->prepare('SELECT course_code FROM staff_courses WHERE user_id = ? ORDER BY course_code');
        $stmt->execute([$userId]);
        return array_map('strval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    public function setCourseCodes(int $userId, array $codes): void
    {
        $this->pdo->prepare('DELETE FROM staff_courses WHERE user_id = ?')->execute([$userId]);
        $stmt = $this->pdo->prepare('INSERT INTO staff_courses (user_id, course_code) VALUES (?, ?) ON CONFLICT DO NOTHING');
        foreach ($codes as $code) {
            $stmt->execute([$userId, $code]);
        }
    }

    public function updateRole(int $id, string $role): void
    {
        $this->pdo->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([$role, $id]);
    }
}
