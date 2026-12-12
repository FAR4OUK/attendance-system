import { normaliseId, westernDigits } from './ids';

export type ListedStudent = { collegeId: string; name: string; section: number | null };
export type ListProblem = { line: number; reason: string };
type Columns = { id: number; name: number; section: number };

const ID_HEADER = /\bid\b|code|كود|جلوس|القيد/i;
const NAME_HEADER = /name|اسم/i;
const SECTION_HEADER = /section|\bsec\b|group|سكشن|مجموع/i;

// A PDF conversion without tables gives "serial id name" or "serial name id".
const ID_FIRST = /^(?:\d{1,4}[\s.)-]+)?(\d{3,20})\s+(\D+)$/;
const NAME_FIRST = /^(?:\d{1,4}[\s.)-]+)?(\D+?)\s+(\d{3,20})$/;

function splitCells(line: string): string[] | null {
  if (line.includes('|')) return line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  if (!/[,;\t]/.test(line)) return null;
  const cells = line.match(/("(?:[^"]|"")*"|[^,;\t]*)([,;\t]|$)/g) ?? [];
  return cells.slice(0, -1).map((c) => c.replace(/[,;\t]$/, '').trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"'));
}

function findColumns(cells: string[]): Columns | null {
  if (cells.some((c) => /\d/.test(westernDigits(c)))) return null;
  const columns = {
    id: cells.findIndex((c) => ID_HEADER.test(c)),
    name: cells.findIndex((c) => NAME_HEADER.test(c)),
    section: cells.findIndex((c) => SECTION_HEADER.test(c)),
  };
  return columns.id >= 0 || columns.name >= 0 ? columns : null;
}

function fromCells(cells: string[], columns: Columns | null): ListedStudent | null {
  const numbers = cells.map(normaliseId).filter((c): c is string => c !== null);
  // Guessed IDs need 3 digits, so a serial number is never mistaken for one.
  const guessed = numbers.filter((n) => n.length >= 3).sort((a, b) => b.length - a.length)[0];
  const collegeId = columns && columns.id >= 0 ? normaliseId(cells[columns.id] ?? '') : guessed;
  const name = columns && columns.name >= 0 ? cells[columns.name] : cells.find((c) => c && normaliseId(c) === null);
  if (!collegeId || !name) return null;
  const section = columns && columns.section >= 0 ? Number(normaliseId(cells[columns.section] ?? '')) || null : null;
  return { collegeId, name, section };
}

function fromPlain(line: string): ListedStudent | null {
  const text = westernDigits(line);
  const first = ID_FIRST.exec(text);
  if (first) return { collegeId: first[1]!, name: first[2]!.trim(), section: null };
  const last = NAME_FIRST.exec(text);
  return last ? { collegeId: last[2]!, name: last[1]!.trim(), section: null } : null;
}

export function parseClassList(text: string): { students: ListedStudent[]; problems: ListProblem[] } {
  const students: ListedStudent[] = [];
  const problems: ListProblem[] = [];
  const seen = new Set<string>();
  let columns: Columns | null = null;

  // PDF converters leave invisible direction marks in Arabic text.
  const visible = text.replace(/[\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');

  visible.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith('#') || /^[|\s:-]+$/.test(line)) return;
    const cells = splitCells(line);
    if (cells && !columns && !students.length) {
      columns = findColumns(cells);
      if (columns) return;
    }
    const student = cells ? fromCells(cells, columns) : fromPlain(line);
    if (!student) problems.push({ line: index + 1, reason: 'Could not find an ID and a name' });
    else if (seen.has(student.collegeId)) problems.push({ line: index + 1, reason: `ID ${student.collegeId} appears twice` });
    else {
      seen.add(student.collegeId);
      students.push(student);
    }
  });
  return { students, problems };
}
