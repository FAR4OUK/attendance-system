import { screenStep } from './lib/flow';
import { drawQr, poll } from './lib/live';
import { $, el } from './lib/ui';

const KEY = 'screenPairing';
type Pairing = { code: string; display: string; at: number; since: number };

const saved = (): Pairing | null => JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
const save = (pairing: Pairing) => sessionStorage.setItem(KEY, JSON.stringify(pairing));
let stop = () => {};

async function refresh() {
  let current = saved();
  const step = screenStep(current, Date.now());
  if (step === 'stop') {
    stop();
    $('code').textContent = '';
    $('wake').hidden = false;
    return;
  }
  if (step === 'new') {
    const res = await fetch('/api/screens', { method: 'POST' });
    current = { ...(await res.json()), at: Date.now(), since: current?.since ?? Date.now() } as Pairing;
    save(current);
  }
  const state = await (await fetch('/api/screens/state', { headers: { 'x-display': current!.display } })).json();
  $('waiting').hidden = !state.waiting;
  $('live').hidden = !!state.waiting;
  if (state.waiting) {
    // A connected screen whose session is over starts again with a new code.
    if (current!.at === 0) sessionStorage.removeItem(KEY);
    else $('code').textContent = current!.code;
    return;
  }
  save({ ...current!, at: 0 });
  $('title').textContent = `${state.subject}, section ${state.section}`;
  $('count').replaceChildren(String(state.count), el('span', {}, ' present'));
  $('closed').hidden = state.open;
  drawQr($('qr'), state.qr);
  // Newest first, so a student can see their own name arrive.
  $('names').replaceChildren(...[...state.people].reverse().map((p: any) => el('span', { dir: 'auto' }, p.name)));
  $('names').hidden = !!state.nameCheck;
  $('name-check').hidden = !state.nameCheck;
  $('picked').replaceChildren(...(state.nameCheck ?? []).map((p: any) => el('p', {}, el('bdi', {}, p.name))));
}

function start() {
  stop();
  $('wake').hidden = true;
  stop = poll(refresh);
}

$('wake').onclick = () => {
  sessionStorage.removeItem(KEY);
  start();
};

start();
