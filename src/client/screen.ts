import { drawQr, poll } from './lib/live';
import { $, el } from './lib/ui';

const KEY = 'screenPairing';
type Pairing = { code: string; display: string; at: number };

async function pairing(): Promise<Pairing> {
  const saved: Pairing | null = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
  // Codes last 10 minutes; get a new one a little before that unless already connected.
  if (saved && (saved.at === 0 || Date.now() - saved.at < 9 * 60_000)) return saved;
  const res = await fetch('/api/screens', { method: 'POST' });
  const fresh = { ...(await res.json()), at: Date.now() };
  sessionStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

poll(async () => {
  const current = await pairing();
  const state = await (await fetch('/api/screens/state', { headers: { 'x-display': current.display } })).json();
  $('waiting').hidden = !state.waiting;
  $('live').hidden = !!state.waiting;
  if (state.waiting) {
    if (current.at === 0) sessionStorage.removeItem(KEY);
    else $('code').textContent = current.code;
    return;
  }
  sessionStorage.setItem(KEY, JSON.stringify({ ...current, at: 0 }));
  $('title').textContent = `${state.subject}, section ${state.section}`;
  $('count').textContent = `${state.count} present`;
  $('closed').hidden = state.open;
  drawQr($('qr'), state.qr);
  $('names').replaceChildren(...state.people.map((p: any) => el('span', { dir: 'auto', class: 'card' }, p.name)));
  $('name-check').hidden = !state.nameCheck;
  $('picked').replaceChildren(...(state.nameCheck ?? []).map((p: any) => el('p', { class: 'big', dir: 'auto' }, p.name)));
});
