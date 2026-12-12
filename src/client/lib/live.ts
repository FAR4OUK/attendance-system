import qrcode from 'qrcode-generator';

export type Person = { collegeId: string; name: string; section: number | null; source: string; flags: string; guest: boolean };

const FLAG_TEXT: Record<string, string> = {
  one_phone: 'may be one phone',
  password: 'password sign-in',
  vague_location: 'location unclear',
};

export function notes(p: { guest?: boolean; section?: number | null; source?: string; flags?: string }): string {
  return [
    p.guest ? `guest (section ${p.section})` : '',
    p.source === 'teacher' ? 'added by teacher' : '',
    ...(p.flags ?? '').split(' ').filter(Boolean).map((f) => FLAG_TEXT[f] ?? f),
  ].filter(Boolean).join(', ');
}

export function drawQr(node: HTMLElement, token: string | null): void {
  if (!token) {
    node.textContent = '';
    return;
  }
  const url = `${location.origin}/scan#${token}`;
  if (node.dataset.url === url) return;
  node.dataset.url = url;
  const code = qrcode(0, 'M');
  code.addData(url);
  code.make();
  node.innerHTML = code.createSvgTag({ scalable: true, margin: 8 });
}

/** Calls refresh now and every few seconds, never overlapping. Returns a stop function. */
export function poll(refresh: () => Promise<void>, everyMs = 3000): () => void {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    await refresh().catch(() => {});
    if (!stopped) setTimeout(tick, everyMs);
  };
  void tick();
  return () => (stopped = true);
}
