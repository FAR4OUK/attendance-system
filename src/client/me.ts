import { NOTICE, SYMBOL } from './lib/tables';
import { $, api, el, guard } from './lib/ui';

void guard(async () => {
  const data = await api('GET', '/api/me');
  $('who').textContent = `${data.name} (${data.collegeId})`;
  $('subjects').replaceChildren(
    ...data.subjects.map((s: any) =>
      el('div', { class: 'card' },
        el('h2', {}, s.name),
        el('p', { class: 'big' }, s.row.cells.map((c: any) => SYMBOL[c.value]).join(' ') || 'No sessions yet'),
        el('p', { class: s.row.absences >= 3 ? 'error' : '' }, `${s.row.absences} absences ${NOTICE[s.row.notice]}`),
      ),
    ),
  );
});
