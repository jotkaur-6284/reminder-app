import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ReminderCard from "../components/ReminderCard.jsx";
import { usePushNotifications } from "../hooks/usePushNotifications.js";
import { deleteReminder, getReminders } from "../api";

const CATEGORIES = ["Birthday", "Anniversary", "Interview", "Meeting"];

export default function Home() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const push = usePushNotifications();
  const [category, setCategory] = useState("more");
  const [custom, setCustom] = useState("");
  const [formError, setFormError] = useState("");
  const [reminders, setReminders] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | loading | error
  const [listError, setListError] = useState("");

  useEffect(() => {
    if (!push.enabled) return;
    setStatus("loading");
    getReminders()
      .then((data) => { setReminders(data); setStatus("idle"); })
      .catch((e) => { setListError(e.message); setStatus("error"); });
  }, [push.enabled]);

  const onContinue = () => {
    const value = category === "more" ? custom.trim() : category;
    if (!push.enabled) return setFormError("Please enable notifications first.");
    if (!value) return setFormError("Type what this reminder is for.");
    if (value.length > 30) return setFormError("Keep it under 30 characters.");
    navigate("/new", { state: { category: value } });
  };

  const onDelete = async (id) => {
    const previous = reminders;
    setReminders(previous.filter((r) => r.id !== id)); // optimistic update
    try { await deleteReminder(id); } catch (e) { setReminders(previous); setListError(e.message); }
  };

  return (
    <>
      <h1>Reminders</h1>
      {state?.saved && <p className="success" role="status">Reminder set. You will get a notification.</p>}

      <section className="panel">
        <div className="card-title">Turn on notifications</div>
        {!push.supported ? (
          <p className="muted">This browser does not support push notifications. On iPhone, add this app to your Home Screen first.</p>
        ) : push.enabled ? (
          <p className="muted">Notifications are on for this device.</p>
        ) : (
          <>
            <p className="muted">Allow notifications so your reminders reach this phone, even when the app is closed.</p>
            <button className="btn primary" onClick={push.enable} disabled={push.loading}>
              {push.loading ? "Enabling..." : "Enable notifications"}
            </button>
          </>
        )}
        {push.error && <p className="error" role="alert">{push.error}</p>}
      </section>

      <div className="field">
        <label htmlFor="category">What is this reminder for?</label>
        <select id="category" value={category} onChange={(e) => { setCategory(e.target.value); setFormError(""); }}>
          <option value="more">More (type your own)</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        {category === "more" && (
          <input aria-label="Your own category" placeholder="Type your own, e.g. Doctor appointment" maxLength={30}
            value={custom} onChange={(e) => { setCustom(e.target.value); setFormError(""); }} className="accent" />
        )}
        {formError && <p className="error" role="alert">{formError}</p>}
        <button className="btn dark" onClick={onContinue}>Continue</button>
      </div>

      <h2>Upcoming</h2>
      {status === "loading" && <p className="muted">Loading...</p>}
      {status === "error" && <p className="error" role="alert">{listError}</p>}
      {status === "idle" && push.enabled && reminders.length === 0 && <p className="muted">No reminders yet.</p>}
      <ul className="list">
        {reminders.map((r) => <ReminderCard key={r.id} reminder={r} onDelete={onDelete} />)}
      </ul>
    </>
  );
}
