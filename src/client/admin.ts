import { $, api, el, guard, onSubmit, value } from './lib/ui';

type Staff = { id: number; name: string; isAdmin: boolean; isTeacher: boolean; collegeId: string | null };
type Subject = { id: number; name: string; termStart: string; teacherIds: number[]; enrolledCount: number };

const say = (text: string) => {
  $('message').textContent = text;
  $('message').className = 'ok';
};

function showLink(link: string) {
  $('invite-link').replaceChildren(
    el('p', {}, 'Send this link to the teacher only. It works once, for 7 days.'),
    el('input', { value: link, readonly: true, click: (e) => (e.target as HTMLInputElement).select() }),
    el('button', { type: 'button', click: () => guard(async () => { await navigator.clipboard.writeText(link); say('Copied'); }) }, 'Copy'),
  );
}

async function reset(body: { collegeId?: string; accountId?: number }, who: string) {
  if (!confirm(`Reset the sign-in of ${who}? Check their college card first. Attendance is kept.`)) return;
  const { link } = await api('POST', '/api/admin/reset', body);
  if (link) showLink(link);
  say(link ? 'Reset. Send them the new link below.' : 'Reset. They can sign up again.');
}

function subjectCard(subject: Subject, teachers: Staff[]) {
  const boxes = teachers.map((t) => {
    const box = el('input', { type: 'checkbox', value: String(t.id), checked: subject.teacherIds.includes(t.id) });
    return el('label', { class: 'check' }, box, t.name);
  });
  const name = el('input', { value: subject.name });
  const start = el('input', { type: 'date', value: subject.termStart });
  const card = el('div', { class: 'card' }, el('label', {}, 'Subject name', name), el('label', {}, 'First day of term', start), ...(boxes.length ? boxes : [el('p', { class: 'muted' }, 'Invite teachers first.')]));
  card.append(
    el('button', { click: () => guard(async () => {
      await api('PUT', `/api/admin/subjects/${subject.id}`, { name: name.value, termStart: start.value });
      const teacherIds = [...card.querySelectorAll<HTMLInputElement>('input[type=checkbox]:checked')].map((b) => Number(b.value));
      await api('PUT', `/api/admin/subjects/${subject.id}/teachers`, { teacherIds });
      say(`${name.value} saved`);
      await load();
    }) }, 'Save'),
    el('button', { click: () => guard(async () => {
      if (!confirm(`Remove ${subject.name}?`)) return;
      await api('DELETE', `/api/admin/subjects/${subject.id}`);
      await load();
    }) }, 'Remove'),
  );
  return card;
}

async function load() {
  const data = await api('GET', '/api/admin/overview');
  const staff = data.staff as Staff[];
  const teachers = staff.filter((s) => s.isTeacher);
  $('counts').textContent = `${data.counts.listed} rostered students across subjects, ${data.counts.signedUp} signed up.`;
  const selectedSubject = rosterSubject.value;
  rosterSubject.replaceChildren(
    el('option', { value: '' }, 'Choose a subject'),
    ...(data.subjects as Subject[]).map((s) => el('option', { value: String(s.id) }, `${s.name} · ${s.termStart} · ${s.enrolledCount} enrolled`)),
  );
  rosterSubject.value = [...rosterSubject.options].some((option) => option.value === selectedSubject) ? selectedSubject : '';
  if (rosterSubject.value !== selectedSubject) resetRoster();
  $('subjects').replaceChildren(...(data.subjects as Subject[]).map((s) => subjectCard(s, teachers)));
  $('staff').replaceChildren(
    ...staff.map((s) =>
      el('div', {},
        el('span', { class: 'grow' }, `${s.name} (${[s.isAdmin ? 'admin' : '', s.isTeacher ? 'teacher' : ''].filter(Boolean).join(', ')})`),
        el('button', { class: 'small', click: () => guard(() => reset({ accountId: s.id }, s.name)) }, 'Reset sign-in'),
        s.isAdmin && !s.collegeId
          ? el('button', { class: 'small', click: () => guard(async () => { await api('PUT', `/api/admin/accounts/${s.id}/teacher`, { isTeacher: !s.isTeacher }); await load(); }) }, s.isTeacher ? 'Stop teaching' : 'I also teach')
          : null,
      ),
    ),
  );
  const { timezone, weekStart, lat, lon, radiusM } = data.settings;
  $<HTMLInputElement>('timezone').value = timezone;
  $<HTMLSelectElement>('weekStart').value = String(weekStart);
  $<HTMLInputElement>('lat').value = lat ?? '';
  $<HTMLInputElement>('lon').value = lon ?? '';
  $<HTMLInputElement>('radius').value = String(radiusM);
  $('location-missing').hidden = lat !== null && lon !== null;
  const { changes } = await api('GET', '/api/changes');
  $('changes').replaceChildren(...changes.map((ch: any) => el('div', {}, el('span', { class: 'muted' }, `${new Date(ch.at).toLocaleString()}, ${ch.by}`), el('span', {}, `${ch.action}: ${ch.detail}`))));
}

let previewRevision = 0;
let fileRevision = 0;
let approvedList: { subjectId: number; text: string } | null = null;

function invalidatePreview() {
  approvedList = null;
  $('commit').hidden = true;
  $('preview-result').replaceChildren();
  return ++previewRevision;
}

const preview = $<HTMLButtonElement>('preview');
const rosterSubject = $<HTMLSelectElement>('roster-subject');
const rosterFile = $<HTMLInputElement>('file');

function resetRoster() {
  fileRevision++;
  rosterFile.value = '';
  rosterFile.disabled = !rosterSubject.value;
  $<HTMLTextAreaElement>('list').value = '';
  preview.disabled = !rosterSubject.value;
  invalidatePreview();
}

rosterSubject.addEventListener('change', resetRoster);
$('list').addEventListener('input', () => {
  fileRevision++;
  preview.disabled = !rosterSubject.value;
  invalidatePreview();
});
$('file').addEventListener('change', () =>
  guard(async () => {
    const revision = ++fileRevision;
    invalidatePreview();
    const file = rosterFile.files?.[0];
    preview.disabled = !!file;
    if (file) {
      $<HTMLTextAreaElement>('list').value = '';
      try {
        const content = file.name.toLowerCase().endsWith('.pdf')
          ? await (await import('./lib/rosterPdf')).readRosterPdf(file)
          : await file.text();
        if (revision === fileRevision) $<HTMLTextAreaElement>('list').value = content;
      } finally {
        if (revision === fileRevision) preview.disabled = !rosterSubject.value;
      }
    }
  }),
);

preview.onclick = () =>
  guard(async () => {
    const revision = invalidatePreview();
    const subjectId = Number(rosterSubject.value);
    const text = value('list');
    const result = await api('POST', '/api/admin/class-list/preview', { subjectId, text });
    if (revision !== previewRevision || text !== value('list')) return;
    $('preview-result').replaceChildren(
      el('p', { class: 'big' }, `${result.students.length} students found, ${result.problems.length} lines with problems.`),
      ...result.problems.map((p: any) => el('p', { class: 'warn' }, `Line ${p.line}: ${p.reason}`)),
      el('div', { class: 'scroll' }, el('table', {},
        el('tr', {}, el('th', {}, 'ID'), el('th', {}, 'Name'), el('th', {}, 'Section')),
        ...result.students.map((s: any) => el('tr', {}, el('td', {}, s.collegeId), el('td', { class: 'name' }, el('bdi', {}, s.name)), el('td', {}, String(s.section ?? '')))),
      )),
    );
    if (result.students.length > 0 && result.problems.length === 0) {
      approvedList = { subjectId, text };
      $('commit').textContent = `Save ${result.students.length} to this subject`;
      $('commit').hidden = false;
    } else if (result.problems.length > 0) {
      $('preview-result').prepend(el('p', { class: 'warn' }, 'Correct these rows in the text box and preview again before saving.'));
    }
  });

$('commit').onclick = () =>
  guard(async () => {
    const approved = approvedList;
    if (!approved || approved.text !== value('list') || approved.subjectId !== Number(rosterSubject.value)) return;
    const subjectName = rosterSubject.selectedOptions[0]?.textContent;
    const revision = previewRevision;
    $('commit').hidden = true;
    approvedList = null;
    const result = await api('POST', '/api/admin/class-list/commit', approved).catch((error: unknown) => {
      if (revision === previewRevision) {
        approvedList = approved;
        $('commit').hidden = false;
      }
      throw error;
    });
    if (revision === previewRevision) invalidatePreview();
    say(`Saved ${result.saved} students to ${subjectName}.`);
    await load();
  });

onSubmit('subject-form', async () => {
  await api('POST', '/api/admin/subjects', { name: value('subject-name'), termStart: value('term-start') });
  $<HTMLFormElement>('subject-form').reset();
  await load();
});

onSubmit('invite-form', async () => {
  const { link } = await api('POST', '/api/admin/invites', { name: value('teacher-name'), isAdmin: $<HTMLInputElement>('teacher-admin').checked });
  $<HTMLFormElement>('invite-form').reset();
  showLink(link);
});

onSubmit('reset-form', async () => reset({ collegeId: value('reset-id') }, `ID ${value('reset-id')}`));

$('here').onclick = () =>
  guard(() => new Promise<void>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      (p) => {
        $<HTMLInputElement>('lat').value = p.coords.latitude.toFixed(6);
        $<HTMLInputElement>('lon').value = p.coords.longitude.toFixed(6);
        say(`Filled in, accurate to about ${Math.round(p.coords.accuracy)} m. Press Save settings.`);
        resolve();
      },
      () => reject(new Error('Allow location and try again')),
      { enableHighAccuracy: true, timeout: 20000 },
    ),
  ));

onSubmit('settings-form', async () => {
  const number = (id: string) => (value(id) === '' ? null : Number(value(id)));
  await api('PUT', '/api/admin/settings', { timezone: value('timezone'), weekStart: Number(value('weekStart')), lat: number('lat'), lon: number('lon'), radiusM: Number(value('radius')) });
  say('Settings saved');
  await load();
});

void guard(load);
