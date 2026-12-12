// Small rules the pages follow, kept apart from the pages so they can be tested.
import { westernDigits } from '../../shared/ids';

/** Ignores new calls while one is still running, such as a second tap on a button. */
export function oneAtATime(action: () => Promise<void>): () => Promise<void> {
  let running = false;
  return async () => {
    if (running) return;
    running = true;
    try {
      await action();
    } finally {
      running = false;
    }
  };
}

/**
 * The unlock prompt must follow the tap at once, or iPhone Safari may refuse it.
 * The location request is already running and is read afterwards.
 */
export async function unlockThenLocate<P, W>(prove: () => Promise<P>, where: Promise<W>): Promise<[P, W]> {
  const proof = await prove();
  return [proof, await where];
}

const CODE_RENEW_MS = 9 * 60_000;
const UNCONNECTED_MS = 30 * 60_000;

/**
 * What a lab screen does next. `at` is when its code was made (0 once connected),
 * `since` is when it started waiting. A forgotten screen must stop asking the server.
 */
export function screenStep(saved: { at: number; since: number } | null, now: number): 'new' | 'keep' | 'stop' {
  if (!saved) return 'new';
  if (saved.at === 0) return 'keep';
  if (now - saved.since > UNCONNECTED_MS) return 'stop';
  return now - saved.at < CODE_RENEW_MS ? 'keep' : 'new';
}

export function matches(row: { name: string; collegeId: string }, typed: string): boolean {
  const query = westernDigits(typed).trim().toLowerCase();
  return !query || row.name.toLowerCase().includes(query) || row.collegeId.includes(query);
}
