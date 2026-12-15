import { passwordKey, signInWithPasskey } from './lib/identity';
import { $, api, el, guard, onSubmit, value, warnInAppBrowser } from './lib/ui';

async function show() {
  const { account } = await api('GET', '/api/auth/me');
  $('signed-out').hidden = !!account;
  $('signed-in').hidden = !account;
  if (!account) return;
  $('who').textContent = account.name;
  $('account-id').textContent = account.collegeId ? ` · ${account.collegeId}` : '';
  $('student-home').hidden = !account.collegeId;
  $('staff-home').hidden = !account.isTeacher && !account.isAdmin;
  const link = (href: string, title: string, description: string) => el('a', { href, class: 'home-card' },
    el('strong', {}, title, el('span', { 'aria-hidden': 'true' }, '↗')), el('p', {}, description));
  $('links').replaceChildren(
    ...[
      account.isTeacher ? link('/teacher', 'Lab sessions', 'Start or manage a session.') : null,
      account.isTeacher ? link('/screen', 'Lab projector', 'Display the QR code in class.') : null,
      account.isTeacher || account.isAdmin ? link('/table', 'Attendance register', 'Review attendance by subject.') : null,
      account.isAdmin ? link('/admin', 'Admin setup', 'Manage subjects, rosters and location.') : null,
    ].filter((n) => n !== null),
  );
}

$('passkey').onclick = () => guard(async () => { await signInWithPasskey(); await show(); });
onSubmit('password-form', async () => {
  const collegeId = value('id');
  const { salt } = await api('POST', '/api/auth/password/salt', { collegeId });
  await api('POST', '/api/auth/password/login', { collegeId, key: await passwordKey(value('password'), salt) });
  await show();
});
$('sign-out').onclick = () => guard(async () => { await api('POST', '/api/auth/logout', {}); await show(); });

warnInAppBrowser();
void guard(show);
