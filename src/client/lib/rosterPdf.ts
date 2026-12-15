import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import { normaliseId } from '../../shared/ids';

type TextFragment = { str: string; dir: string; transform: number[]; width: number };
type Line = { y: number; fragments: TextFragment[] };
type Columns = { id: TextFragment; name: TextFragment; headers: TextFragment[]; y: number };

GlobalWorkerOptions.workerSrc = '/js/pdf.worker.min.mjs';

const clean = (value: string) => value.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').trim();
const center = (fragment: TextFragment) => fragment.transform[4]! + fragment.width / 2;
const idHeader = /\bid\b|student code|رقم\s*(?:الجلوس|القيد|الطالب)|كود/u;
const nameHeader = /\bname\b|(?:إ|ا)سم/u;
const serialHeader = /^(?:م|#|no\.?|serial)$/iu;

function findColumns(lines: Line[]): Columns | undefined {
  for (const { fragments, y } of lines) {
    const id = fragments.find((f) => idHeader.test(clean(f.str).toLowerCase()));
    const name = fragments.find((f) => nameHeader.test(clean(f.str).toLowerCase()));
    if (id && name && id !== name) return { id, name, headers: fragments, y };
  }
}

function nearestColumn(fragment: TextFragment, headers: TextFragment[]) {
  return headers.reduce((closest, next) =>
    Math.abs(center(next) - center(fragment)) < Math.abs(center(closest) - center(fragment)) ? next : closest,
  );
}

function formattedRow(id: string, words: TextFragment[]): string {
  const direction = words.some((fragment) => fragment.dir === 'rtl') ? -1 : 1;
  const name = words.sort((a, b) => direction * (a.transform[4]! - b.transform[4]!))
    .map((word) => clean(word.str)).join(' ').replace(/ +(\p{M})/gu, '$1');
  if (!/\p{L}/u.test(name) || name.includes('\uFFFD')) return 'Needs review: ' + id + ' ' + name;
  return id + '\t"' + name.replaceAll('"', '""') + '"';
}

function linesFromPage(fragments: TextFragment[]): string[] {
  const lines: Line[] = [];
  for (const fragment of fragments.sort((a, b) => b.transform[5]! - a.transform[5]!)) {
    const y = fragment.transform[5]!;
    const last = lines.at(-1);
    if (last && Math.abs(last.y - y) <= 6) last.fragments.push(fragment);
    else lines.push({ y, fragments: [fragment] });
  }

  const columns = findColumns(lines);
  return lines.flatMap(({ fragments, y }) => {
    const text = (fragment: TextFragment) => clean(fragment.str);
    if (columns) {
      if (y >= columns.y) return [];
      const idCell = fragments.filter((fragment) => nearestColumn(fragment, columns.headers) === columns.id);
      const digits = idCell.filter((fragment) => normaliseId(text(fragment)) !== null);
      const id = normaliseId(digits.sort((a, b) => center(a) - center(b)).map(text).join(''));
      const otherHeaders = columns.headers.filter((header) => header !== columns.id);
      const nameCell = fragments.filter((fragment) =>
        normaliseId(text(fragment)) === null && nearestColumn(fragment, otherHeaders) === columns.name,
      );
      if (id) return [formattedRow(id, nameCell)];
      // A serial number with a name but no student ID is an incomplete row.
      if (nameCell.length && fragments.some((fragment) =>
        normaliseId(text(fragment)) !== null && serialHeader.test(text(nearestColumn(fragment, columns.headers))),
      )) {
        return ['Needs review: ' + nameCell.map(text).join(' ')];
      }
      return [];
    }
    const ids = fragments.filter((fragment) => normaliseId(text(fragment)) !== null);
    const words = fragments.filter((fragment) => normaliseId(text(fragment)) === null);
    if (ids.length === 1 && words.length) {
      return [formattedRow(normaliseId(text(ids[0]!))!, words)];
    }
    // Some generators emit both columns in one text item.
    if (!ids.length && fragments.length === 1) {
      const single = text(fragments[0]!);
      if (/^(?:[0-9٠-٩۰-۹]{3,20}\s+\p{L}|\p{L}.*\s+[0-9٠-٩۰-۹]{3,20}$)/u.test(single)) return [single];
    }
    // Keep ambiguous numeric rows visible for correction in the roster preview.
    return ids.some((fragment) => text(fragment).length >= 3) ? ['Needs review: ' + fragments.map(text).join(' ')] : [];
  });
}

export async function readRosterPdf(file: Blob): Promise<string> {
  if (file.size > 20 * 1024 * 1024) throw new Error('This PDF exceeds 20 MB. Split it into smaller files and import them for the same subject.');

  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: '/js/pdf-cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/js/pdf-fonts/',
    useWasm: false,
    enableXfa: false,
  });
  try {
    const pdf = await task.promise;
    const roster = ['ID\tName'];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const { items } = await page.getTextContent();
      const lines = linesFromPage(items.filter((item): item is Extract<typeof item, { str: string }> =>
        'str' in item && Boolean(item.str.trim()),
      ));
      if (!lines.length) throw new Error('No readable student rows on page ' + pageNumber + '. Use a PDF with selectable IDs and names, or paste those columns.');
      roster.push(...lines);
      page.cleanup();
    }
    return roster.join('\n');
  } finally {
    await task.destroy();
  }
}
