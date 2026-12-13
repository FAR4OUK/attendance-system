import { drawQr, notes, poll, type Person } from './lib/live';
import { mark } from './lib/tables';
import { $, api, el, guard, onSubmit, value } from './lib/ui';

let current: number | null = null;
let stop = () => {};
let showHere = false;

async function home() {
  stop();
  current = null;
  $('session').hidden = true;
  $('start').hidden = false;
  const data = await api('GET', '/api/sessions');
  $('subject').replaceChildren(...data.subjects.map((s: any) => el('option', { value: String(s.id) }, s.name)));
  $('no-subjects').hidden = data.subjects.length > 0;
  $('recent').replaceChildren(
    ...data.recent.map((s: any) =>
      el('button', { class: 'row', click: () => open(s.id) },
        el('strong', {}, `${s.subject}, section ${s.section}${s.open ? ' (open)' : ''}`),
        el('span', { class: 'muted' }, `${new Date(s.started_at).toLocaleString()}, ${s.teacher ?? ''}`),
        el('span', { class: 'muted' }, `${s.count} present`),
      ),
    ),
  );
}

function open(id: number) {
  stop();
  current = id;
  $('start').hidden = true;
  $('session').hidden = false;
  $('name-check').replaceChildren();
  $('qr').textContent = '';
  delete $('qr').dataset.url;
  stop = poll(refresh);
  void guard(loadMissing);
}

async function loadMissing() {
  const { students } = await api('GET', `/api/sessions/${current}/missing`);
  $('missing').replaceChildren(...students.map((s: any) => el('option', { value: s.collegeId }, s.name)));
}

async function refresh() {
  if (current === null) return;
  const s = await api('GET', `/api/sessions/${current}/live`);
  if (s.id !== current) return;
  $('title').textContent = `${s.subject}, section ${s.section}`;
  $('state').textContent = s.open ? 'Open' : 'Closed';
  $('count').replaceChildren(String(s.count), el('span', {}, ' present'));
  $('end').hidden = !s.open;
  $('pairing').hidden = !s.open;
  // A closed session does not change by itself, so stop asking.
  if (!s.open) stop();
  $('here').textContent = showHere ? 'Hide QR here' : 'Show QR here';
  drawQr($('qr'), showHere ? s.qr : null);
  $('people').replaceChildren(
    ...(s.people as Person[]).map((p) =>
      el('div', {},
        mark('present'),
        el('div', { class: 'grow' },
          el('div', { class: 'name' }, el('bdi', {}, p.name)),
          el('div', { class: 'num muted' }, p.collegeId),
          notes(p) ? el('div', { class: 'warn' }, notes(p)) : null,
        ),
        el('button', { class: 'small danger', click: () => guard(async () => {
          if (!confirm(`Remove ${p.name} from this session?`)) return;
          await api('DELETE', `/api/sessions/${current}/attendance/${p.collegeId}`);
          await refresh();
        }) }, 'Remove'),
      ),
    ),
  );
}

onSubmit('start-form', async () => {
  const { id } = await api('POST', '/api/sessions', { subjectId: Number(value('subject')), section: Number(value('section')) });
  open(id);
});

onSubmit('pair-form', async () => {
  await api('POST', `/api/sessions/${current}/screens`, { code: value('screen-code') });
  $<HTMLFormElement>('pair-form').reset();
  $('message').textContent = 'The screen is connected.';
  $('message').className = 'ok';
});

onSubmit('manual-form', async () => {
  await api('POST', `/api/sessions/${current}/manual`, { collegeId: value('manual') });
  $<HTMLFormElement>('manual-form').reset();
  await Promise.all([refresh(), loadMissing()]);
});

$('here').onclick = () => guard(async () => { showHere = !showHere; delete $('qr').dataset.url; $('qr').textContent = ''; await refresh(); });
$('check').onclick = () =>
  guard(async () => {
    const { names } = await api('POST', `/api/sessions/${current}/name-check`, {});
    $('name-check').replaceChildren(el('p', { class: 'muted' }, 'Call these names. Remove anyone who does not answer.'), ...names.map((n: any) => el('p', { class: 'big' }, el('bdi', {}, n.name))));
  });
$('end').onclick = () => guard(async () => { await api('POST', `/api/sessions/${current}/end`, {}); await refresh(); });
$('delete').onclick = () =>
  guard(async () => {
    if (!confirm('Delete this whole session and its attendance? Use this only if it was started by mistake.')) return;
    await api('DELETE', `/api/sessions/${current}`);
    await home();
  });
$('back').onclick = () => guard(home);

void guard(home);
