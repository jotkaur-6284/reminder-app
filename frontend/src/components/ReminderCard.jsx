export default function ReminderCard({ reminder, onDelete }) {
  const when = new Date(reminder.remind_at).toLocaleString([], {
    weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  });
  return (
    <li className="card">
      <div>
        <div className="chip-text">{reminder.category.toUpperCase()}</div>
        <div className="card-title">{reminder.title}</div>
        <div className="muted">{when}</div>
      </div>
      <button className="icon-btn" aria-label={`Delete ${reminder.title}`} onClick={() => onDelete(reminder.id)}>&times;</button>
    </li>
  );
}
