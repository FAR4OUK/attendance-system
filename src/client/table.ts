import { buildTable } from '../shared/table';
import { weekKey } from '../shared/weeks';
import { matches } from './lib/flow';
import { notes } from './lib/live';
import { statusText, STATUS } from './lib/marks';
import { mark, NOTICE, when } from './lib/tables';
import { $, api, el, guard } from './lib/ui';

let subjectId = 0;
let subjectRequest = 0;
let data: any = null;

async function subjects() {
  const { subjects } = await api('GET', '/api/table');
  $('tabs').replaceChildren(
    ...subjects.map((s: any) => el('button', { 'data-id': String(s.id), click: () => guard(() => open(s.id)) }, s.name)),
  );
  if (subjects.length) await open(subjects[0].id);
  else $('message').textContent = 'No subjects yet. The admin adds them in Setup.';
}

async function open(id: number) {
  const request = ++subjectRequest;
  subjectId = id;
  data = null;
  $('tools').hidden = true;
  $('others-view').hidden = true;
  $('details').replaceChildren();
  $('head').replaceChildren();
  $('table').replaceChildren();
  for (const tab of $('tabs').children) {
    const chosen = (tab as HTMLElement).dataset.id === String(id);
    tab.classList.toggle('primary', chosen);
    tab.setAttribute('aria-pressed', String(chosen));
  }
  const records = await api('GET', `/api/table/${id}`).catch((error: unknown) => {
    if (request === subjectRequest) throw error;
  });
  if (request !== subjectRequest) return;
  data = { ...buildTable(records), canEdit: records.canEdit, thisWeek: weekKey(records.now, records.timezone, records.weekStart) };
  $('export').setAttribute('href', `/api/table/${id}/export`);
  $('tools').hidden = false;
  $('read-only').hidden = data.canEdit;
  draw();
}

const reload = () => open(subjectId);

function draw() {
  if (!data) return;
  const filter = $<HTMLInputElement>('search').value;
  const onlyNotices = $<HTMLInputElement>('only-notices').checked;
  const match = (r: any) => matches(r, filter) && (!onlyNotices || r.notice !== 'none');

  const head = () => el('tr', {},
    el('th', { class: 'name' }, 'Name'), el('th', { class: 'id' }, 'ID'),
    ...data.weeks.map((w: any, i: number) => el('th', { class: w.key === data.thisWeek ? 'now' : '', title: `Week of ${w.key}` },
      el('button', { 'aria-label': `Sessions in week ${i + 1}`, click: () => sessionsOf(i) }, String(i + 1)))),
    el('th', {}, 'Absences'), el('th', {}, 'Notice'),
  );
  const row = (r: any) => el('tr', { class: ({ first: 'noticed', second: 'noticed', suspended: 'suspended', exempt: 'exempt' } as Record<string, string>)[r.notice] ?? '' },
    el('td', { class: 'name' }, el('button', { click: () => guard(() => history(r.collegeId)) }, el('bdi', {}, r.name))),
    el('td', { class: 'id' }, r.collegeId),
    ...r.cells.map((c: any, i: number) => el('td', {}, el('button', {
      class: c.entries.some((e: any) => e.flags) ? 'flagged' : '',
      'aria-label': `${r.name}, week ${i + 1}: ${STATUS[c.value]!.label}${c.entries.some((e: any) => e.flags) ? ', has a warning' : ''}`,
      click: () => guard(() => cell(r, i)),
    }, mark(c.value)))),
    el('td', { class: 'num' }, String(r.absences)),
    el('td', { class: 'notice' }, NOTICE[r.notice]!),
  );
  $('head').replaceChildren(head());
  $('table').replaceChildren(...data.students.filter(match).map(row));
  $('others-view').hidden = data.others.length === 0;
  $('others-head').replaceChildren(head());
  $('others').replaceChildren(...data.others.map(row));
}

function panel(title: string, ...body: (Node | null)[]) {
  const close = el('button', { class: 'small', click: () => $('details').replaceChildren() }, 'Close');
  $('details').replaceChildren(el('div', { class: 'panel' }, close, el('h2', {}, el('bdi', {}, title)), ...body.filter((n): n is Node => n !== null)));
  $('details').scrollIntoView({ block: 'nearest' });
}

const action = (label: string, run: () => Promise<unknown>) =>
  el('button', { click: () => guard(async () => { await run(); await reload(); }) }, label);

function cell(r: any, i: number) {
  const c = r.cells[i];
  const week = data.weeks[i].key;
  const url = `/api/table/${subjectId}/override`;
  const target = { collegeId: r.collegeId, week };
  panel(
    `${r.name}, week ${i + 1} (from ${week})`,
    el('p', { class: 'big' }, mark(c.value), ` ${STATUS[c.value]!.label}`),
    c.mark ? el('p', {}, `Marked ${c.mark.value} by ${c.mark.by} on ${when(c.mark.at)}`) : null,
    ...c.entries.map((e: any) =>
      el('p', {},
        `${when(e.at)}, section ${e.section}, ${e.teacher}${notes(e) ? `, ${notes({ ...e, section: e.section })}` : ''} `,
        data.canEdit ? el('button', { class: 'small', click: () => guard(async () => {
          if (!confirm('Remove this attendance?')) return;
          await api('DELETE', `/api/sessions/${e.sessionId}/attendance/${r.collegeId}`);
          await reload();
        }) }, 'Remove') : null,
      ),
    ),
    ...(data.canEdit
      ? [
          action('Mark present', () => api('PUT', url, { ...target, value: 'present' })),
          action('Mark excused', () => api('PUT', url, { ...target, value: 'excused' })),
          c.mark ? action('Clear the mark', () => api('DELETE', url, target)) : null,
        ]
      : []),
  );
}

function sessionsOf(i: number) {
  const week = data.weeks[i];
  const attended = (id: number) =>
    [...data.students, ...data.others].filter((r: any) => r.cells[i].entries.some((e: any) => e.sessionId === id)).length;
  panel(
    `Sessions in week ${i + 1} (from ${week.key})`,
    ...week.sessions.map((s: any) =>
      el('p', {},
        `${when(s.at)}, section ${s.section}, ${s.teacher}, ${attended(s.id)} present `,
        data.canEdit ? el('button', { class: 'small', click: () => guard(async () => {
          if (!confirm(`Delete this session and its ${attended(s.id)} attendance? Use this only if it was started by mistake.`)) return;
          await api('DELETE', `/api/sessions/${s.id}`);
          await reload();
        }) }, 'Delete') : null,
      ),
    ),
  );
}

async function history(collegeId: string) {
  const request = subjectRequest;
  const h = await api('GET', `/api/students/${collegeId}/history?subjectId=${subjectId}`).catch((error: unknown) => {
    if (request === subjectRequest) throw error;
  });
  if (request !== subjectRequest) return;
  const row = [...data.students, ...data.others].find((r: any) => r.collegeId === collegeId);
  const listed = data.students.some((r: any) => r.collegeId === collegeId);
  const section = el('input', { type: 'number', min: '1', max: '99', value: String(h.student.section ?? '') });
  const linkTo = el('input', { inputmode: 'numeric', list: 'listed' });
  const exempt = `/api/table/${subjectId}/exempt`;
  panel(
    `${h.student.name} (${collegeId})`,
    el('p', {}, h.student.signedUp ? 'Has an account.' : 'Has not signed up.'),
    row?.exempt ? el('p', {}, `Exempt from suspension in this subject, set by ${row.exempt.by} on ${when(row.exempt.at)}.`) : null,
    data.canEdit && listed
      ? action(row?.exempt ? 'Remove exemption' : 'Exempt from suspension', () => api(row?.exempt ? 'DELETE' : 'PUT', exempt, { collegeId }))
      : null,
    el('label', {}, 'Section', section),
    action('Save section', () => api('PUT', `/api/students/${collegeId}/section`, { subjectId, section: Number(section.value) })),
    h.student.signedUp
      ? action('Reset sign-in (check their college card first)', async () => {
          if (confirm(`Reset the sign-in of ${h.student.name}? Attendance is kept.`)) await api('POST', '/api/admin/reset', { collegeId });
        })
      : null,
    !listed && data.canEdit ? el('label', {}, 'This ID is not on the class list. Link it to this listed ID:', linkTo) : null,
    !listed && data.canEdit
      ? el('datalist', { id: 'listed' }, ...data.students.map((s: any) => el('option', { value: s.collegeId }, s.name)))
      : null,
    !listed && data.canEdit ? action('Link', () => api('POST', `/api/table/${subjectId}/link`, { fromId: collegeId, toId: linkTo.value })) : null,
    el('h2', {}, 'All subjects'),
    ...h.subjects.map((s: any) => el('p', {}, `${s.name}: `, el('span', { class: 'num' }, statusText(s.row.cells.map((c: any) => c.value))), `, ${s.row.absences} ${s.row.absences === 1 ? 'absence' : 'absences'}${NOTICE[s.row.notice] ? `, ${NOTICE[s.row.notice]}` : ''}`)),
    el('h2', {}, 'Every attendance'),
    ...h.records.map((r: any) => el('p', {}, `${when(r.at)}, ${r.subject}, section ${r.section}, ${r.teacher}${notes(r) ? `, ${notes(r)}` : ''}`)),
  );
}

$('search').addEventListener('input', draw);
$('only-notices').addEventListener('change', draw);
void guard(subjects);
