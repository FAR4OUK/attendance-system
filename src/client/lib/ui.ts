export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

type Attrs = Record<string, string | boolean | ((e: Event) => void)>;

/** Builds elements with text nodes only, so a typed name can never become markup. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (typeof value === 'function') node.addEventListener(key, value);
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false) node.setAttribute(key, value);
  }
  node.append(...children.filter((c): c is Node | string => c !== null));
  return node;
}

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? 'Something went wrong');
  return data as T;
}

/** Runs an action and shows what went wrong in #message. */
export async function guard(action: () => Promise<void> | void): Promise<void> {
  const message = $('message');
  if (message) message.textContent = '';
  try {
    await action();
  } catch (error) {
    const text = (error as Error).name === 'NotAllowedError' ? 'Sign-in was cancelled. Please try again.' : (error as Error).message;
    if (message) {
      message.textContent = text;
      message.className = 'error';
      message.scrollIntoView({ block: 'nearest' });
    } else alert(text);
  }
}

export function onSubmit(id: string, action: () => Promise<void>): void {
  $(id).addEventListener('submit', (e) => {
    e.preventDefault();
    void guard(action);
  });
}

export const value = (id: string) => $<HTMLInputElement>(id).value.trim();

export function warnInAppBrowser(): void {
  if (/FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)/.test(navigator.userAgent)) {
    document.body.prepend(el('p', { class: 'error' }, 'This page opened inside another app. Open it in Safari or Chrome to continue.'));
  }
}
