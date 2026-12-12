import { describe, expect, it } from 'vitest';
import { parseClassList } from '../../src/shared/classList';

const student = (collegeId: string, name: string, section: number | null = null) => ({ collegeId, name, section });

describe('parseClassList', () => {
  it('reads a Markdown table and reports duplicates and bad rows by line', () => {
    const r = parseClassList('| ID | Name |\n|---|---|\n| 101 | علي حسن |\n| 101 | Other |\n| x | Bad |');
    expect(r.students).toEqual([student('101', 'علي حسن')]);
    expect(r.problems.map((p) => p.line)).toEqual([4, 5]);
  });

  it('does not take a serial number column for the ID', () => {
    expect(parseClassList('| م | الاسم | الكود |\n|--|--|--|\n| 1 | منى | ٢٠٢١٠٥ |').students).toEqual([student('202105', 'منى')]);
    expect(parseClassList('| 1 | 202106 | Omar Ali |').students).toEqual([student('202106', 'Omar Ali')]);
  });

  it('reads CSV with a section column and quoted names', () => {
    expect(parseClassList('id,name,section\n101,"Hassan, Ali",3').students).toEqual([student('101', 'Hassan, Ali', 3)]);
  });

  it('reads plain lines as a PDF conversion may produce them, skipping headings', () => {
    const r = parseClassList('# Senior year\n\n1 202101 Ali Hassan\nمنى سيد 202102\nsomething odd');
    expect(r.students).toEqual([student('202101', 'Ali Hassan'), student('202102', 'منى سيد')]);
    expect(r.problems.map((p) => p.line)).toEqual([5]);
  });
});

it('ignores the invisible direction marks that Arabic PDF text carries', () => {
  const { students, problems } = parseClassList('| ID | Name |\n|--|--|\n| ‏900001‎ | ‫منى علي‬ |\n‏900002 سارة‏');
  expect(problems).toEqual([]);
  expect(students.map((s) => [s.collegeId, s.name])).toEqual([['900001', 'منى علي'], ['900002', 'سارة']]);
});
