export type Theme = 'device' | 'light' | 'dark';

/** What the person chose before. Anything else means: follow the device. */
export const readTheme = (saved: string | null): Theme => (saved === 'light' || saved === 'dark' ? saved : 'device');
