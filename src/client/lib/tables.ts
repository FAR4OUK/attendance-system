export const SYMBOL: Record<string, string> = { present: '✅', absent: '❌', excused: '🟡', blank: '·' };
export const NOTICE: Record<string, string> = {
  none: '', first: 'First notice', second: 'Second notice', suspended: 'Suspended', exempt: 'Exempt',
};
export const when = (ms: number) => new Date(ms).toLocaleString();
