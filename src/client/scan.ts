import { startAuthentication } from '@simplewebauthn/browser';
import jsQR from 'jsqr';
import { oneAtATime, unlockThenLocate } from './lib/flow';
import { passwordKey, signInWithPasskey } from './lib/identity';
import { $, api, el, guard, onSubmit, value, warnInAppBrowser } from './lib/ui';

type Start = { password?: boolean; options?: any; challengeToken?: string };

let token = location.hash.slice(1);
let pass = '';
let collegeId = '';
let presence: Start | null = null;
let position: Promise<GeolocationPosition> | null = null;

const show = (id: string) => ['scanner', 'sign-in', 'confirm', 'result'].forEach((v) => ($(v).hidden = v !== id));

const locate = () =>
  new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      resolve,
      () => reject(new Error('We could not get your location. Allow location for this website, turn on precise location, then try again.')),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    ),
  );

function freshPosition() {
  position = locate();
  position.catch(() => {});
}

async function begin() {
  if (!token) return openScanner();
  history.replaceState(null, '', '/scan');
  // Take the pass first: the code is only good for a few seconds.
  ({ pass } = await api('POST', '/api/scan/start', { token }));
  await ready();
}

async function ready() {
  const { account } = await api('GET', '/api/auth/me');
  if (!account) return show('sign-in');
  if (!account.collegeId) throw new Error('Only students can record attendance.');
  collegeId = account.collegeId;
  $('who').textContent = `${account.name} (${account.collegeId})`;
  presence = await api<Start>('POST', '/api/auth/presence/options', {});
  $('password-row').hidden = !presence.password;
  freshPosition();
  show('confirm');
}

async function record() {
  if (!presence) return;
  const { password, options, challengeToken } = presence;
  const prove = async (): Promise<Record<string, unknown>> => {
    if (!password) return { assertion: await startAuthentication({ optionsJSON: options }), challengeToken };
    const { salt } = await api('POST', '/api/auth/password/salt', { collegeId });
    return { passwordKey: await passwordKey(value('password'), salt) };
  };
  const [proof, { coords }] = await unlockThenLocate(prove, position ?? locate());
  const result = await api('POST', '/api/scan/finish', { pass, lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy, proof });
  $('result-text').textContent = result.message + (result.guest ? ' (as a guest)' : '');
  show('result');
}

const tap = oneAtATime(() =>
  guard(async () => {
    const button = $<HTMLButtonElement>('record');
    button.disabled = true;
    try {
      await record();
    } catch (error) {
      // A proof works once, and the student may have moved: get both again for the retry.
      presence = await api<Start>('POST', '/api/auth/presence/options', {});
      freshPosition();
      throw error;
    } finally {
      button.disabled = false;
    }
  }),
);
$('record').onclick = () => void tap();

$('passkey').onclick = () => guard(async () => { await signInWithPasskey(); await ready(); });
onSubmit('password-form', async () => {
  const id = value('id');
  const { salt } = await api('POST', '/api/auth/password/salt', { collegeId: id });
  await api('POST', '/api/auth/password/login', { collegeId: id, key: await passwordKey(value('sign-in-password'), salt) });
  await ready();
});

// For phones whose camera app opens links in the wrong browser.
async function openScanner() {
  show('scanner');
}

$('open-camera').onclick = () =>
  guard(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).catch(() => {
      throw new Error('Allow the camera, or scan the code with your camera app instead.');
    });
    const video = el('video', { playsinline: true, muted: true, style: 'width:100%' });
    video.srcObject = stream;
    $('camera').replaceChildren(video);
    await video.play();
    const canvas = el('canvas');
    const look = () => {
      if (video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(video, 0, 0);
        const found = jsQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
        if (found?.data.startsWith(`${location.origin}/scan#`)) {
          stream.getTracks().forEach((t) => t.stop());
          $('camera').replaceChildren();
          token = found.data.split('#')[1]!;
          void guard(begin);
          return;
        }
      }
      requestAnimationFrame(look);
    };
    look();
  });

warnInAppBrowser();
void guard(begin);
