import { STATUS } from './marks';
import { el } from './ui';

export const mark = (value: string) =>
  el('span', { class: `mark ${value}`, role: 'img', 'aria-label': STATUS[value]!.label }, STATUS[value]!.letter);

export const NOTICE: Record<string, string> = {
  none: '', first: '1st notice', second: '2nd notice', suspended: 'Suspended', exempt: 'Exempt',
};
export const when = (ms: number) => new Date(ms).toLocaleString();
