export function westernDigits(raw: string): string {
  return raw.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf));
}

export function normaliseId(raw: string): string | null {
  const id = westernDigits(raw).trim();
  return /^\d{1,20}$/.test(id) ? id : null;
}
