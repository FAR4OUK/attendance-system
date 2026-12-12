import { canUsePasskey, newSalt, passwordKey, registerPasskey } from './lib/identity';
import { $, api, guard, onSubmit, value, warnInAppBrowser } from './lib/ui';

const invite = new URLSearchParams(location.hash.slice(1)).get('invite');
let listed = false;

const done = () => location.assign('/');
const details = () => ({ collegeId: value('id'), name: value('name'), section: Number(value('section')) });

onSubmit('id-form', async () => {
  const found = await api('POST', '/api/auth/lookup', { collegeId: value('id') });
  if (found.taken) throw new Error('This ID already has an account. If it is yours and you did not make it, ask a teacher to reset it.');
  listed = !!found.name;
  $('found').textContent = listed ? `Is this you? ${found.name}` : 'This ID is not on the class list. Check it, or type your name to continue.';
  $('name-row').hidden = listed;
  $<HTMLInputElement>('name').required = !listed;
  const passkey = await canUsePasskey();
  $('passkey-help').hidden = !passkey;
  $('password-row').hidden = passkey;
  $<HTMLInputElement>('password').required = !passkey;
  $('details').hidden = false;
});

$('id').addEventListener('input', () => ($('details').hidden = true));

onSubmit('details', async () => {
  if (await canUsePasskey()) await registerPasskey(details());
  else {
    const salt = newSalt();
    await api('POST', '/api/auth/password/register', { ...details(), salt, key: await passwordKey(value('password'), salt) });
  }
  done();
});

$('teacher').onclick = () =>
  guard(async () => {
    if (!(await canUsePasskey())) throw new Error('Open this link on a phone or computer with fingerprint, face or screen-lock sign-in.');
    await registerPasskey({ invite });
    done();
  });

$('invite-view').hidden = !invite;
$('student-view').hidden = !!invite;
warnInAppBrowser();
