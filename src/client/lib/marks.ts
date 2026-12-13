// The four states of a week. Each has its own shape (style.css) and letter, not only a colour.
export const STATUS: Record<string, { letter: string; label: string }> = {
  present: { letter: 'P', label: 'Present' },
  absent: { letter: 'A', label: 'Absent' },
  excused: { letter: 'E', label: 'Excused' },
  blank: { letter: '', label: 'Not decided' },
};

export const statusText = (values: string[]) => values.map((v) => STATUS[v]!.letter || '–').join(' ');
