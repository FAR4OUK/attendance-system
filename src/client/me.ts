import { mark, NOTICE } from './lib/tables';
import { $, api, el, guard } from './lib/ui';

void guard(async () => {
  const data = await api('GET', '/api/me');
  $('who').textContent = `${data.name} (${data.collegeId})`;
  $('subjects').replaceChildren(
    ...data.subjects.map((s: any) =>
      el('div', { class: 'card' },
        el('h2', {}, s.name),
        s.row.cells.length
          ? el('div', { class: 'marks' }, ...s.row.cells.map((c: any) => mark(c.value)))
          : el('p', { class: 'muted' }, 'No sessions yet'),
        el('p', {}, `${s.row.absences} ${s.row.absences === 1 ? 'absence' : 'absences'}`),
        NOTICE[s.row.notice] ? el('p', { class: s.row.notice === 'suspended' ? 'error' : 'warn' }, NOTICE[s.row.notice]!) : null,
      ),
    ),
  );
});
