<?php

declare(strict_types=1);

namespace Scheduling\Auth;

final class AuthService
{
    public const STUDENT_DOMAIN = 'student.uni-pr.edu';
    public const STAFF_DOMAIN   = 'uni-pr.edu';
    public const MIN_PASSWORD   = 8;

    public function __construct(private readonly UserRepository $users, private readonly Jwt $jwt)
    {
    }

    public static function isUniversityEmail(string $email): bool
    {
        return preg_match('/^[a-z0-9._%+-]+@(student\.)?uni-pr\.edu$/', strtolower(trim($email))) === 1;
    }

    public static function roleForEmail(string $email): string
    {
        return str_ends_with(strtolower(trim($email)), '@' . self::STUDENT_DOMAIN) ? 'student' : 'staff';
    }

    public static function isValidStudentCode(string $code): bool
    {
        return preg_match('/^\d{6,20}$/', $code) === 1;
    }

    public function register(string $email, string $password, ?string $fullName = null, ?string $studentCode = null): array
    {
        $email = strtolower(trim($email));
        if (! self::isUniversityEmail($email)) {
            throw new AuthException('Regjistrimi lejohet vetëm me email-in zyrtar (@student.uni-pr.edu ose @uni-pr.edu).', 422);
        }
        $fullName = trim((string) $fullName);
        if (mb_strlen($fullName) < 3 || mb_strlen($fullName) > 100) {
            throw new AuthException('Shkruani emrin dhe mbiemrin.', 422);
        }
        if (mb_strlen($password) < self::MIN_PASSWORD) {
            throw new AuthException(sprintf('Fjalëkalimi duhet të ketë të paktën %d karaktere.', self::MIN_PASSWORD), 422);
        }

        $role = self::roleForEmail($email);
        $studentCode = $role === 'student' ? trim((string) $studentCode) : null;
        if ($role === 'student') {
            if (! self::isValidStudentCode((string) $studentCode)) {
                throw new AuthException('Shkruani ID-në e studentit si në SEMS (vetëm shifra, p.sh. 200719100024).', 422);
            }
            if ($this->users->findByStudentCode((string) $studentCode) !== null) {
                throw new AuthException('Kjo ID studenti është e lidhur tashmë me një llogari tjetër.', 409);
            }
        }
        if ($this->users->findByEmail($email) !== null) {
            throw new AuthException('Ky email është regjistruar tashmë. Përdorni opsionin “Qasja”.', 409);
        }

        $id = $this->users->create($email, password_hash($password, PASSWORD_DEFAULT), $role, $fullName, $studentCode);

        return $this->issue((array) $this->users->findById($id));
    }

    public function login(string $email, string $password): array
    {
        $email = strtolower(trim($email));
        if (! self::isUniversityEmail($email)) {
            throw new AuthException('Qasja lejohet vetëm me email-in zyrtar (@student.uni-pr.edu ose @uni-pr.edu).', 422);
        }
        $user = $this->users->findByEmail($email);
        if ($user === null || ! password_verify($password, (string) $user['password_hash'])) {
            throw new AuthException('Email-i ose fjalëkalimi është i pasaktë.', 401);
        }
        return $this->issue($user);
    }

    public function userFromToken(string $token): ?array
    {
        $claims = $this->jwt->decode($token);
        if ($claims === null || ! isset($claims['sub'])) {
            return null;
        }
        $user = $this->users->findById((int) $claims['sub']);
        return $user === null ? null : self::profileOf($user);
    }

    public function updateStudentCode(int $userId, ?string $studentCode): array
    {
        $user = $this->users->findById($userId);
        if ($user === null) {
            throw new AuthException('Përdoruesi nuk u gjet.', 404);
        }
        if ($user['role'] !== 'student') {
            throw new AuthException('Vetëm studentët mund të lidhin ID-në e studentit.', 403);
        }
        $studentCode = $studentCode !== null ? trim($studentCode) : null;
        if ($studentCode === '') {
            $studentCode = null;
        }
        if ($studentCode !== null && ! self::isValidStudentCode($studentCode)) {
            throw new AuthException('ID-ja e studentit është e pavlefshme. Shkruani numrin si në SEMS (vetëm shifra, p.sh. 200719100024).', 422);
        }
        if ($studentCode !== null) {
            $owner = $this->users->findByStudentCode($studentCode);
            if ($owner !== null && (int) $owner['id'] !== $userId) {
                throw new AuthException('Kjo ID studenti është e lidhur tashmë me një llogari tjetër.', 409);
            }
        }
        $this->users->updateStudentCode($userId, $studentCode);
        return self::publicUser((array) $this->users->findById($userId));
    }

    public function profile(int $userId): array
    {
        $user = $this->users->findById($userId);
        if ($user === null) {
            throw new AuthException('Përdoruesi nuk u gjet.', 404);
        }
        return self::profileOf($user) + ['courses' => $this->users->courseCodes($userId)];
    }

    public function courseCodes(int $userId): array
    {
        return $this->users->courseCodes($userId);
    }

    public function updateProfile(int $userId, array $data): array
    {
        $user = $this->users->findById($userId);
        if ($user === null) {
            throw new AuthException('Përdoruesi nuk u gjet.', 404);
        }
        $isStudent = $user['role'] === 'student';
        $fields    = [];

        $text = static function (mixed $value, int $max, string $label): ?string {
            $value = trim((string) $value);
            if (mb_strlen($value) > $max) {
                throw new AuthException(sprintf('%s mund të ketë maksimum %d karaktere.', $label, $max), 422);
            }
            return $value === '' ? null : $value;
        };

        if (array_key_exists('name', $data)) {
            $name = trim((string) $data['name']);
            if (mb_strlen($name) < 3 || mb_strlen($name) > 100) {
                throw new AuthException('Shkruani emrin dhe mbiemrin.', 422);
            }
            $fields['full_name'] = $name;
        }
        if (array_key_exists('phone', $data)) {
            $phone = preg_replace('/[\s\-\/()]/', '', (string) $data['phone']) ?? '';
            if (str_starts_with($phone, '00')) {
                $phone = '+' . substr($phone, 2);
            } elseif (preg_match('/^0\d{8}$/', $phone) === 1) {
                $phone = '+383' . substr($phone, 1);
            }
            if ($phone !== '' && preg_match('/^\+?\d{8,15}$/', $phone) !== 1) {
                throw new AuthException('Numri i telefonit është i pavlefshëm. Formati: +383 dhe 8 shifra (p.sh. +38344123456).', 422);
            }
            $fields['phone'] = $phone === '' ? null : $phone;
        }
        if (array_key_exists('birthplace', $data)) {
            $fields['birthplace'] = $text($data['birthplace'], 100, 'Vendlindja');
        }
        if (array_key_exists('faculty', $data)) {
            $fields['faculty'] = $text($data['faculty'], 150, 'Fakulteti');
        }

        if ($isStudent) {
            if (array_key_exists('program', $data)) {
                $fields['program'] = $text($data['program'], 120, 'Drejtimi');
            }
            if (array_key_exists('studyYear', $data)) {
                $year = $data['studyYear'];
                if ($year === null || $year === '') {
                    $fields['study_year'] = null;
                } elseif (! is_numeric($year) || (int) $year < 1 || (int) $year > 6) {
                    throw new AuthException('Viti i studimeve duhet të jetë nga 1 deri në 6.', 422);
                } else {
                    $fields['study_year'] = (int) $year;
                }
            }
        } else {
            if (array_key_exists('academicTitle', $data)) {
                $fields['academic_title'] = $text($data['academicTitle'], 50, 'Titulli akademik');
            }
            if (array_key_exists('department', $data)) {
                $fields['department'] = $text($data['department'], 120, 'Departamenti');
            }
        }

        $this->users->updateProfile($userId, $fields);

        if (array_key_exists('studentCode', $data)) {
            $this->updateStudentCode($userId, $data['studentCode'] === null ? null : (string) $data['studentCode']);
        }

        return $this->profile($userId);
    }

    public static function profileOf(array $user): array
    {
        return self::publicUser($user) + [
            'phone'         => $user['phone'] ?? null,
            'birthplace'    => $user['birthplace'] ?? null,
            'faculty'       => $user['faculty'] ?? null,
            'program'       => $user['program'] ?? null,
            'studyYear'     => isset($user['study_year']) ? (int) $user['study_year'] : null,
            'academicTitle' => $user['academic_title'] ?? null,
            'department'    => $user['department'] ?? null,
            'createdAt'     => (string) ($user['created_at'] ?? ''),
        ];
    }

    private function issue(array $user): array
    {
        $token = $this->jwt->encode(['sub' => (int) $user['id'], 'role' => $user['role']]);
        return ['token' => $token, 'user' => self::profileOf($user)];
    }

    public static function publicUser(array $user): array
    {
        $email = (string) $user['email'];
        return [
            'id'          => (int) $user['id'],
            'email'       => $email,
            'name'        => (string) ($user['full_name'] ?: self::nameFromEmail($email)),
            'role'        => (string) $user['role'],
            'studentCode' => isset($user['student_code']) && $user['student_code'] !== '' ? (string) $user['student_code'] : null,
        ];
    }

    public static function nameFromEmail(string $email): string
    {
        $local = explode('@', $email)[0];
        $parts = array_filter(preg_split('/[._-]+/', $local) ?: []);
        return implode(' ', array_map(static fn (string $p): string => mb_convert_case($p, MB_CASE_TITLE), $parts));
    }
}
