const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const id = localStorage.getItem("subscriptionId");
  const res = await fetch(BASE + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(id ? { "X-Subscription-Id": id } : {}) },
  });
  if (!res.ok) {
    if (res.status === 401) localStorage.removeItem("subscriptionId");
    let msg = "Something went wrong. Please try again.";
    try {
      const d = await res.json();
      msg = typeof d.detail === "string" ? d.detail : d.detail?.[0]?.msg || msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

export const saveSubscription = (sub) => request("/api/subscriptions", { method: "POST", body: JSON.stringify(sub) });
export const getReminders = () => request("/api/reminders");
export const createReminder = (r) => request("/api/reminders", { method: "POST", body: JSON.stringify(r) });
export const deleteReminder = (id) => request(`/api/reminders/${id}`, { method: "DELETE" });
