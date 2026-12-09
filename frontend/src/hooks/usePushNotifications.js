import { useCallback, useState } from "react";
import { saveSubscription } from "../api";

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

// The browser wants the VAPID key as bytes, not as a base64url string.
function urlBase64ToUint8Array(b64) {
  const s = (b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

export function usePushNotifications() {
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const [permission, setPermission] = useState(supported ? Notification.permission : "unsupported");
  const [subscriptionId, setSubscriptionId] = useState(localStorage.getItem("subscriptionId"));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const enable = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      if (!VAPID_PUBLIC_KEY) throw new Error("VITE_VAPID_PUBLIC_KEY is missing in .env");
      const perm = await Notification.requestPermission(); // must be triggered by a click
      setPermission(perm);
      if (perm !== "granted") throw new Error("Notification permission was not granted.");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) }));
      const { id } = await saveSubscription(sub.toJSON());
      localStorage.setItem("subscriptionId", String(id));
      setSubscriptionId(String(id));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { supported, permission, enabled: permission === "granted" && !!subscriptionId, enable, loading, error };
}
