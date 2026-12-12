import { env } from 'cloudflare:workers';
import app from '../../src/index';
import type { Env } from '../../src/env';

export const testEnv = env as unknown as Env;

export class Client {
  private cookies = new Map<string, string>();

  constructor(private headers: Record<string, string> = {}) {}

  async call<T = any>(method: string, path: string, body?: unknown): Promise<{ status: number; data: T; text: string }> {
    const headers: Record<string, string> = { origin: 'http://localhost', 'user-agent': 'iPhone Safari', ...this.headers };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (this.cookies.size) headers.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    const res = await app.request(
      `http://localhost${path}`,
      { method, headers, body: body === undefined ? undefined : JSON.stringify(body) },
      testEnv,
    );
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const [name, value] = pair!.split('=');
      if (value) this.cookies.set(name!, value);
      else this.cookies.delete(name!);
    }
    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}
    return { status: res.status, data, text };
  }

  get = <T = any>(path: string) => this.call<T>('GET', path);
  post = <T = any>(path: string, body: unknown = {}) => this.call<T>('POST', path, body);
  put = <T = any>(path: string, body: unknown = {}) => this.call<T>('PUT', path, body);
  del = <T = any>(path: string, body?: unknown) => this.call<T>('DELETE', path, body);
}
