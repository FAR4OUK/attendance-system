// A software passkey, so the server's real WebAuthn verification runs in tests.
const enc = new TextEncoder();
const b64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const join = (...parts: (Uint8Array | number[])[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
const sha = async (data: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', data));

function head(major: number, n: number): number[] {
  if (n < 24) return [(major << 5) | n];
  if (n < 256) return [(major << 5) | 24, n];
  return [(major << 5) | 25, n >> 8, n & 255];
}
function cbor(value: unknown): Uint8Array {
  if (typeof value === 'number') return join(value >= 0 ? head(0, value) : head(1, -1 - value));
  if (typeof value === 'string') return join(head(3, value.length), enc.encode(value));
  if (value instanceof Uint8Array) return join(head(2, value.length), value);
  const entries = value instanceof Map ? [...value] : Object.entries(value as object);
  return join(head(5, entries.length), ...entries.flatMap(([k, v]) => [cbor(k), cbor(v)]));
}

function derSignature(raw: Uint8Array): Uint8Array {
  const int = (part: Uint8Array) => {
    let i = 0;
    while (i < part.length - 1 && part[i] === 0) i++;
    const body = part[i]! & 0x80 ? join([0], part.slice(i)) : part.slice(i);
    return join([2, body.length], body);
  };
  const body = join(int(raw.slice(0, 32)), int(raw.slice(32)));
  return join([0x30, body.length], body);
}

export class Authenticator {
  private counter = 0;
  private id = crypto.getRandomValues(new Uint8Array(16));
  private keys?: CryptoKeyPair;

  private clientData(type: string, challenge: string) {
    return enc.encode(JSON.stringify({ type, challenge, origin: 'http://localhost', crossOrigin: false }));
  }
  private async authData(flags: number, extra: Uint8Array = new Uint8Array()) {
    this.counter++;
    return join(await sha(enc.encode('localhost')), [flags], [0, 0, 0, this.counter], extra);
  }

  async create(options: { challenge: string }) {
    this.keys = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    const jwk = (await crypto.subtle.exportKey('jwk', this.keys.publicKey)) as JsonWebKey;
    const cose = cbor(new Map<number, unknown>([[1, 2], [3, -7], [-1, 1], [-2, unb64(jwk.x!)], [-3, unb64(jwk.y!)]]));
    const attested = join(new Uint8Array(16), [0, this.id.length], this.id, cose);
    const authData = await this.authData(0x45, attested);
    return {
      id: b64(this.id), rawId: b64(this.id), type: 'public-key' as const, clientExtensionResults: {},
      response: {
        clientDataJSON: b64(this.clientData('webauthn.create', options.challenge)),
        attestationObject: b64(cbor({ fmt: 'none', attStmt: {}, authData })),
      },
    };
  }

  async get(options: { challenge: string }) {
    const clientData = this.clientData('webauthn.get', options.challenge);
    const authData = await this.authData(0x05);
    const signed = join(authData, await sha(clientData));
    const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, this.keys!.privateKey, signed));
    return {
      id: b64(this.id), rawId: b64(this.id), type: 'public-key' as const, clientExtensionResults: {},
      response: { clientDataJSON: b64(clientData), authenticatorData: b64(authData), signature: b64(derSignature(raw)) },
    };
  }
}
