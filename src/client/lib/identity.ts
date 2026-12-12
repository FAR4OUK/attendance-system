import { platformAuthenticatorIsAvailable, startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { api } from './ui';

export const canUsePasskey = async () => 'PublicKeyCredential' in window && (await platformAuthenticatorIsAvailable());

export async function registerPasskey(details: Record<string, unknown>): Promise<void> {
  const { options, challengeToken } = await api('POST', '/api/auth/register/options', details);
  const response = await startRegistration({ optionsJSON: options });
  await api('POST', '/api/auth/register/verify', { challengeToken, response });
}

export async function signInWithPasskey(): Promise<void> {
  const { options, challengeToken } = await api('POST', '/api/auth/login/options', {});
  const response = await startAuthentication({ optionsJSON: options });
  await api('POST', '/api/auth/login/verify', { challengeToken, response });
}

/** Proof for one action: the phone's unlock, or the password for phones without passkeys. */
export async function proveIdentity(collegeId: string, askPassword: () => Promise<string>): Promise<Record<string, unknown>> {
  const start = await api('POST', '/api/auth/presence/options', {});
  if (start.password) {
    const { salt } = await api('POST', '/api/auth/password/salt', { collegeId });
    return { passwordKey: await passwordKey(await askPassword(), salt) };
  }
  return { assertion: await startAuthentication({ optionsJSON: start.options }), challengeToken: start.challengeToken };
}

export const newSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** The slow part of password hashing happens on the phone; the free server cannot afford it. */
export async function passwordKey(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 600_000 }, base, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits))).replace(/=+$/, '');
}
