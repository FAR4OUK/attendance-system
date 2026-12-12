import { canUsePasskey, registerPasskey } from './lib/identity';
import { onSubmit, value, warnInAppBrowser } from './lib/ui';

onSubmit('setup-form', async () => {
  if (!(await canUsePasskey())) throw new Error('Use a phone or computer with fingerprint, face or screen-lock sign-in.');
  await registerPasskey({ setup: value('code'), name: value('name'), collegeId: value('id') });
  location.assign('/admin');
});
warnInAppBrowser();
