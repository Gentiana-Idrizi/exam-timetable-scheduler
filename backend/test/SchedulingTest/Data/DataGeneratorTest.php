<?php

declare(strict_types=1);

namespace SchedulingTest\Data;

use PHPUnit\Framework\TestCase;
use Scheduling\Data\DataGenerator;

final class DataGeneratorTest extends TestCase
{
    public function testSameSeedGivesSameData(): void
    {
        $g = new DataGenerator();
        self::assertSame($g->generate(20, 100, 3, 3, 9), $g->generate(20, 100, 3, 3, 9));
        self::assertNotSame($g->generate(20, 100, 3, 3, 9), $g->generate(20, 100, 3, 3, 10));
    }

    public function testGeneratesUniqueStudentsForLargeCounts(): void
    {
        $data = (new DataGenerator())->generate(200, 12000, 4, 3, 1);
        $ids  = array_column($data['students'], 'id');
        self::assertCount(12000, $ids);
        self::assertCount(12000, array_unique($ids));
        self::assertMatchesRegularExpression('/^\d{12}$/', $ids[0]);
        self::assertCount(200, $data['courses']);
        self::assertCount(200, array_unique(array_column($data['courses'], 'code')));
    }

    public function testNoCourseNameIsRepeated(): void
    {
        $data  = (new DataGenerator())->generate(400, 100, 4, 3, 7);
        $names = array_column($data['courses'], 'name');
        self::assertCount(400, array_unique($names));
        self::assertSame([], preg_grep('/ II+$/', $names));
    }
}
