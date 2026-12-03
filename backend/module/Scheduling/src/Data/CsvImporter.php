<?php

declare(strict_types=1);

namespace Scheduling\Data;

final class CsvImporter
{
    public const MAX_ERRORS_LISTED = 100;
    public const MAX_ROWS          = 200000;

    private const STUDENT_HEADERS = ['student_id', 'student', 'studenti', 'id_studenti', 'id_student', 'nr_studentit', 'id'];
    private const COURSE_HEADERS  = ['course_code', 'course', 'course_id', 'lenda', 'lënda', 'kodi', 'kodi_lendes', 'kodi_i_lendes'];
    private const NAME_HEADERS    = ['course_name', 'emri_lendes', 'emri_i_lendes', 'emri', 'name', 'lenda_emri'];
    private const PROGRAM_HEADERS = ['program', 'drejtimi', 'departamenti'];
    private const YEAR_HEADERS    = ['year', 'viti', 'viti_studimeve'];

    public function parse(string $content): array
    {
        $content = preg_replace('/^\xEF\xBB\xBF/', '', $content) ?? $content;
        $content = str_replace(["\r\n", "\r"], "\n", $content);
        $lines   = explode("\n", $content);

        $delimiter = $this->detectDelimiter($lines);
        $columns   = ['student' => 0, 'course' => 1, 'name' => 2, 'program' => null, 'year' => null];
        $hasHeader = false;

        $enrollments = [];
        $courses     = [];
        $seen        = [];
        $errors      = [];
        $errorCount  = 0;
        $duplicates  = 0;
        $dataRows    = 0;
        $firstRow    = true;

        foreach ($lines as $i => $line) {
            $lineNo = $i + 1;
            if (trim($line) === '') {
                continue;
            }
            $cells = array_map(static fn ($c): string => trim((string) $c), str_getcsv($line, $delimiter, '"', ''));

            if ($firstRow) {
                $firstRow = false;
                $mapped   = $this->mapHeader($cells);
                if ($mapped !== null) {
                    $columns   = $mapped;
                    $hasHeader = true;
                    continue;
                }
            }

            $dataRows++;
            if ($dataRows > self::MAX_ROWS) {
                $this->addError($errors, $errorCount, $lineNo, sprintf('Skedari ka më shumë se %d rreshta; pjesa tjetër u injorua.', self::MAX_ROWS));
                break;
            }

            $student = $cells[$columns['student']] ?? '';
            $course  = $cells[$columns['course']] ?? '';

            if (count($cells) < 2) {
                $this->addError($errors, $errorCount, $lineNo, 'Rreshti duhet të ketë të paktën dy kolona: studenti dhe lënda.');
                continue;
            }
            if ($student === '') {
                $this->addError($errors, $errorCount, $lineNo, 'Mungon identifikuesi i studentit.');
                continue;
            }
            if ($course === '') {
                $this->addError($errors, $errorCount, $lineNo, 'Mungon kodi i lëndës.');
                continue;
            }
            if (mb_strlen($student) > 50 || preg_match('/^[\p{L}\p{N}._\/-]+$/u', $student) !== 1) {
                $this->addError($errors, $errorCount, $lineNo, sprintf('Identifikues i pavlefshëm i studentit: "%s".', mb_substr($student, 0, 60)));
                continue;
            }
            if (mb_strlen($course) > 50) {
                $this->addError($errors, $errorCount, $lineNo, 'Kodi i lëndës është më i gjatë se 50 karaktere.');
                continue;
            }

            $key = $student . "\0" . $course;
            if (isset($seen[$key])) {
                $duplicates++;
                continue;
            }
            $seen[$key] = true;
            $enrollments[] = ['student' => $student, 'course' => $course];

            $name    = $columns['name'] !== null ? ($cells[$columns['name']] ?? '') : '';
            $program = $columns['program'] !== null ? ($cells[$columns['program']] ?? '') : '';
            $year    = $columns['year'] !== null ? ($cells[$columns['year']] ?? '') : '';

            if (! isset($courses[$course])) {
                $courses[$course] = ['name' => $course, 'program' => null, 'year' => null];
            }
            if ($name !== '') {
                $courses[$course]['name'] = mb_substr($name, 0, 255);
            }
            if ($program !== '') {
                $courses[$course]['program'] = mb_substr($program, 0, 20);
            }
            if ($year !== '' && ctype_digit($year)) {
                $courses[$course]['year'] = (int) $year;
            }
        }

        [$courses, $enrollments, $merged, $mergedDuplicates] = $this->mergeSameCourses($courses, $enrollments);
        $duplicates += $mergedDuplicates;

        return [
            'enrollments' => $enrollments,
            'courses'     => $courses,
            'merged'      => $merged,
            'errors'      => $errors,
            'errorCount'  => $errorCount,
            'duplicates'  => $duplicates,
            'dataRows'    => $dataRows,
            'delimiter'   => $delimiter,
            'hasHeader'   => $hasHeader,
        ];
    }

    private function mergeSameCourses(array $courses, array $enrollments): array
    {
        $keep   = [];
        $target = [];
        foreach ($courses as $code => $course) {
            $code = (string) $code;
            if ($course['name'] === $code) {
                continue;
            }
            $key = mb_strtolower(preg_replace('/\s+/u', ' ', trim($course['name'])) ?? $course['name']) . "\0" . mb_strtolower((string) $course['program']);
            if (isset($keep[$key])) {
                $target[$code] = $keep[$key];
            } else {
                $keep[$key] = $code;
            }
        }
        if ($target === []) {
            return [$courses, $enrollments, [], 0];
        }

        $merged = [];
        foreach ($target as $from => $to) {
            $merged[$to] ??= ['code' => $to, 'name' => $courses[$to]['name'], 'codes' => []];
            $merged[$to]['codes'][] = $from;
            unset($courses[$from]);
        }

        $seen       = [];
        $result     = [];
        $duplicates = 0;
        foreach ($enrollments as $row) {
            $row['course'] = $target[$row['course']] ?? $row['course'];
            $key           = $row['student'] . "\0" . $row['course'];
            if (isset($seen[$key])) {
                $duplicates++;
                continue;
            }
            $seen[$key] = true;
            $result[]   = $row;
        }

        return [$courses, $result, array_values($merged), $duplicates];
    }

    private function detectDelimiter(array $lines): string
    {
        foreach ($lines as $line) {
            if (trim($line) === '') {
                continue;
            }
            $counts = [';' => substr_count($line, ';'), ',' => substr_count($line, ','), "\t" => substr_count($line, "\t")];
            arsort($counts);
            $best = (string) array_key_first($counts);
            return $counts[$best] > 0 ? $best : ',';
        }
        return ',';
    }

    private function mapHeader(array $cells): ?array
    {
        $normalized = array_map(
            static fn (string $c): string => str_replace([' ', '-'], '_', mb_strtolower($c)),
            $cells,
        );
        $find = static function (array $names) use ($normalized): ?int {
            foreach ($normalized as $index => $cell) {
                if (in_array($cell, $names, true)) {
                    return $index;
                }
            }
            return null;
        };

        $student = $find(self::STUDENT_HEADERS);
        $course  = $find(self::COURSE_HEADERS);
        if ($student === null || $course === null || $student === $course) {
            return null;
        }
        return [
            'student' => $student,
            'course'  => $course,
            'name'    => $find(self::NAME_HEADERS),
            'program' => $find(self::PROGRAM_HEADERS),
            'year'    => $find(self::YEAR_HEADERS),
        ];
    }

    private function addError(array &$errors, int &$count, int $line, string $message): void
    {
        $count++;
        if (count($errors) < self::MAX_ERRORS_LISTED) {
            $errors[] = ['line' => $line, 'message' => $message];
        }
    }
}
