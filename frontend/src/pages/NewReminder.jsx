import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { createReminder } from "../api";

export default function NewReminder() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", date: "", time: "", note: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!state?.category) return <Navigate to="/" replace />; // opened directly: go pick a category first

  const set = (key) => (e) => { setForm({ ...form, [key]: e.target.value }); setError(""); };
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Please enter a title.");
    if (!form.date || !form.time) return setError("Please choose a date and time.");
    const when = new Date(`${form.date}T${form.time}`); // parsed in the user's local timezone
    if (when <= new Date()) return setError("Pick a time in the future.");
    setSaving(true);
    try {
      await createReminder({ category: state.category, title: form.title, note: form.note, remind_at: when.toISOString() });
      navigate("/", { state: { saved: true } });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <>
      <Link to="/" className="back">&larr; Back</Link>
      <h1>New reminder</h1>
      <div className="pill">{state.category}</div>
      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" value={form.title} onChange={set("title")} maxLength={100} placeholder="e.g. Rahul's birthday" />
        </div>
        <div className="row">
          <div className="field"><label htmlFor="date">Date</label><input id="date" type="date" min={today} value={form.date} onChange={set("date")} /></div>
          <div className="field"><label htmlFor="time">Time</label><input id="time" type="time" value={form.time} onChange={set("time")} /></div>
        </div>
        <div className="field">
          <label htmlFor="note">Note (optional)</label>
          <textarea id="note" rows={4} maxLength={300} value={form.note} onChange={set("note")} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" type="submit" disabled={saving}>{saving ? "Saving..." : "Save reminder"}</button>
        <p className="muted small">You will get a notification on this phone at the time you set.</p>
      </form>
    </>
  );
}
