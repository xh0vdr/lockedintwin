// Web Push (RFC 8291, RFC 8188) and VAPID (RFC 8292) with WebCrypto only.
// The `web-push` package needs Node's `vm`, which the published server does not have.

const enc = new TextEncoder();
const EC = { name: "ECDH", namedCurve: "P-256" } as const;

const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
const toB64url = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.trim().replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const key = await crypto.subtle.importKey("raw", ikm as BufferSource, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "HKDF", hash: "SHA-256", salt: salt as BufferSource, info: info as BufferSource },
      key,
      bytes * 8,
    ),
  );
}

export async function encryptPayload(payload: string, p256dh: string, auth: string): Promise<Uint8Array> {
  const receiver = fromB64url(p256dh);
  const receiverKey = await crypto.subtle.importKey("raw", receiver as BufferSource, EC, false, []);
  const pair = (await crypto.subtle.generateKey(EC, true, ["deriveBits"])) as CryptoKeyPair;
  const sender = new Uint8Array((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer);
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: receiverKey }, pair.privateKey, 256),
  );
  const ikm = await hkdf(fromB64url(auth), shared, concat(enc.encode("WebPush: info\0"), receiver, sender), 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek as BufferSource, "AES-GCM", false, ["encrypt"]);
  // 0x02 marks the last record.
  const body = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce as BufferSource },
      key,
      concat(enc.encode(payload), new Uint8Array([2])) as BufferSource,
    ),
  );
  const recordSize = new Uint8Array([0, 0, 16, 0]);
  return concat(salt, recordSize, new Uint8Array([sender.length]), sender, body);
}

export type VapidKeys = { publicKey: string; privateKey: string; subject: string };

export async function vapidHeader(endpoint: string, keys: VapidKeys): Promise<string> {
  const pub = fromB64url(keys.publicKey);
  const key = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x: toB64url(pub.slice(1, 33)),
      y: toB64url(pub.slice(33, 65)),
      d: keys.privateKey.trim(),
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const part = (o: object) => toB64url(enc.encode(JSON.stringify(o)));
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: keys.subject,
  })}`;
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned));
  return `vapid t=${unsigned}.${toB64url(new Uint8Array(signature))}, k=${toB64url(pub)}`;
}

/** Sends one alert to one device and returns the push service's status. */
export async function sendWebPush(
  device: { endpoint: string; p256dh: string; auth: string },
  payload: string,
  keys: VapidKeys,
): Promise<number> {
  const res = await fetch(device.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidHeader(device.endpoint, keys),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(24 * 3600),
    },
    body: (await encryptPayload(payload, device.p256dh, device.auth)) as BodyInit,
  });
  if (!res.ok) console.error("[push] rejected", res.status, (await res.text()).slice(0, 200));
  return res.status;
}
