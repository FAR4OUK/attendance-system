import { passwordKey, signInWithPasskey } from './lib/identity';
import { $, api, el, guard, onSubmit, value, warnInAppBrowser } from './lib/ui';

async function show() {
  const { account } = await api('GET', '/api/auth/me');
  $('signed-out').hidden = !!account;
  $('signed-in').hidden = !account;
  if (!account) return;
  $('who').textContent = account.name + (account.collegeId ? ` (${account.collegeId})` : '');
  const link = (href: string, text: string) => el('p', {}, el('a', { href, class: 'big' }, text));
  $('links').replaceChildren(
    ...[
      account.collegeId ? link('/me', 'My attendance') : null,
      account.isTeacher ? link('/teacher', 'Start a session') : null,
      account.isTeacher || account.isAdmin ? link('/table', 'Attendance tables') : null,
      account.isAdmin ? link('/admin', 'Setup') : null,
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
