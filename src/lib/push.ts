import { savePushSubscription, removePushSubscription, getVapidPublicKey } from "@/lib/push.functions";

const SW_URL = "/sw.js";

export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function getPermission(): NotificationPermission | "unsupported" {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const normalizedKey = base64String.trim();
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (normalizedKey + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  if (raw.length !== 65 || raw.charCodeAt(0) !== 4) {
    throw new Error("Notifications key is invalid. Please try again later.");
  }
  const buf = new ArrayBuffer(raw.length);
  const view = new Uint8Array(buf);
  for (let i = 0; i < raw.length; i++) view[i] = raw.charCodeAt(i);
  return buf;
}

async function ensureRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration(SW_URL);
  if (existing) return existing;
  return navigator.serviceWorker.register(SW_URL);
}

function arrayBufferToBase64(buf: ArrayBuffer | null): string {
  if (!buf) return "";
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.byteLength; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

// A device registered with an older key never receives anything.
function usesKey(sub: PushSubscription, key: string): boolean {
  const used = arrayBufferToBase64(sub.options.applicationServerKey);
  return used === arrayBufferToBase64(urlBase64ToUint8Array(key));
}

/** Whether this device is registered for alerts, not just allowed to show them. */
export async function isPushEnabled(): Promise<boolean> {
  if (getPermission() !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration(SW_URL);
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return false;
  const { key } = await getVapidPublicKey();
  return !!key && usesKey(sub, key);
}

export async function enablePushNotifications(): Promise<{ ok: boolean; reason?: string }> {
  if (!isPushSupported()) return { ok: false, reason: "Push not supported on this browser." };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, reason: "Permission not granted." };

  const reg = await ensureRegistration();
  const { key } = await getVapidPublicKey();
  if (!key) return { ok: false, reason: "Notifications aren't configured yet." };

  let sub = await reg.pushManager.getSubscription();
  if (sub && !usesKey(sub, key)) {
    await sub.unsubscribe();
    sub = null;
  }
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key),
    });
  }
  const json = sub.toJSON();
  await savePushSubscription({
    data: {
      endpoint: sub.endpoint,
      p256dh: json.keys?.p256dh ?? arrayBufferToBase64(sub.getKey("p256dh")),
      auth: json.keys?.auth ?? arrayBufferToBase64(sub.getKey("auth")),
    },
  });
  return { ok: true };
}

export async function disablePushNotifications(): Promise<void> {
  if (!isPushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration(SW_URL);
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    try {
      await removePushSubscription({ data: { endpoint: sub.endpoint } });
    } catch (_) {
      /* best effort */
    }
    await sub.unsubscribe();
  }
}
