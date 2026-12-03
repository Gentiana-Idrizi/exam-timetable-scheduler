<?php

declare(strict_types=1);

namespace SchedulingTest\Data;

use PHPUnit\Framework\TestCase;
use Scheduling\Data\CsvImporter;

final class CsvImporterTest extends TestCase
{
    public function testCsvWithHeaderAndSemicolon(): void
    {
        $csv = "\xEF\xBB\xBFstudent_id;course_code;course_name\r\n"
            . "200719100024;IKS-201;Bazat e të dhënave\r\n"
            . "200719100024;IKS-202;Algoritmet\r\n"
            . "200719100025;IKS-201;Bazat e të dhënave\r\n";

        $r = (new CsvImporter())->parse($csv);

        self::assertTrue($r['hasHeader']);
        self::assertSame(';', $r['delimiter']);
        self::assertCount(3, $r['enrollments']);
        self::assertSame('Bazat e të dhënave', $r['courses']['IKS-201']['name']);
        self::assertSame(0, $r['errorCount']);
    }

    public function testCsvWithoutHeaderAndTwoColumns(): void
    {
        $r = (new CsvImporter())->parse("S1,MAT\nS1,FIZ\nS2,MAT\n");
        self::assertFalse($r['hasHeader']);
        self::assertCount(3, $r['enrollments']);
        self::assertSame('MAT', $r['courses']['MAT']['name']);
    }

    public function testInvalidRowsAreReportedWithRowNumber(): void
    {
        $csv = "studenti,lenda\nS1,MAT\n,FIZ\nS2,\nS3\nS1,MAT\nS 4,MAT\n\nS5,PRG\n";
        $r   = (new CsvImporter())->parse($csv);

        self::assertCount(2, $r['enrollments']);
        self::assertSame(1, $r['duplicates']);
        self::assertSame(4, $r['errorCount']);
        self::assertSame([3, 4, 5, 7], array_column($r['errors'], 'line'));
    }

    public function testQuotesAndCommaInsideName(): void
    {
        $r = (new CsvImporter())->parse("student_id,course_code,course_name\nS1,EL-1,\"Qarqet, elektrike\"\n");
        self::assertSame('Qarqet, elektrike', $r['courses']['EL-1']['name']);
    }

    public function testCoursesWithSameNameAreMergedIntoOneExam(): void
    {
        $csv = "student_id;course_code;course_name;program\n"
            . "S1;IKS-201;Elektronika;IKS\n"
            . "S2;IKS-207;  elektronika ;IKS\n"
            . "S1;IKS-207;Elektronika;IKS\n"
            . "S3;TEL-201;Elektronika;TEL\n";

        $r = (new CsvImporter())->parse($csv);

        self::assertSame(['IKS-201', 'TEL-201'], array_keys($r['courses']));
        self::assertSame([['code' => 'IKS-201', 'name' => 'Elektronika', 'codes' => ['IKS-207']]], $r['merged']);
        self::assertSame(['IKS-201', 'IKS-201', 'TEL-201'], array_column($r['enrollments'], 'course'));
        self::assertSame(1, $r['duplicates']);
    }
}
