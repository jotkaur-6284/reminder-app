import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from apscheduler.schedulers.background import BackgroundScheduler
from dotenv import load_dotenv

load_dotenv()  # must run before models.py reads DATABASE_URL

from fastapi import Depends, FastAPI, Header, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from models import Base, Reminder, SessionLocal, Subscription, engine, utcnow
from push import SubscriptionGone, send_push

log = logging.getLogger("reminders")


def send_due_reminders() -> None:
    """Poller: runs every 30s, sends everything that is due and not yet sent."""
    with SessionLocal() as db:
        due = db.scalars(select(Reminder).where(Reminder.sent == False, Reminder.remind_at <= utcnow()).limit(100)).all()  # noqa: E712
        for r in due:
            sub = r.subscription
            body = r.title + (f" - {r.note}" if r.note else "")
            r.sent = True  # mark first so a slow push can never cause a double send
            db.commit()
            try:
                send_push(sub, r.category, body)
            except SubscriptionGone:
                db.delete(sub)  # dead subscription: remove it and its reminders
                db.commit()
            except Exception:
                log.exception("push failed for reminder %s", r.id)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    scheduler = BackgroundScheduler(timezone="UTC")
    scheduler.add_job(send_due_reminders, "interval", seconds=30, max_instances=1, coalesce=True)
    scheduler.start()
    yield
    scheduler.shutdown()


app = FastAPI(title="Reminder API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    with SessionLocal() as db:
        yield db


def get_sub(x_subscription_id: Optional[int] = Header(None), db: Session = Depends(get_db)) -> Subscription:
    sub = db.get(Subscription, x_subscription_id) if x_subscription_id else None
    if not sub:
        raise HTTPException(401, "Please enable notifications first.")
    return sub


class SubscriptionIn(BaseModel):
    endpoint: str
    keys: dict[str, str]


class ReminderIn(BaseModel):
    category: str = Field(min_length=1, max_length=30)
    title: str = Field(min_length=1, max_length=100)
    note: str = Field(default="", max_length=300)
    remind_at: datetime

    @field_validator("category", "title", mode="before")
    @classmethod
    def strip(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("remind_at")
    @classmethod
    def to_utc(cls, v: datetime):
        if v.tzinfo is None:
            raise ValueError("remind_at must include a timezone")
        v = v.astimezone(timezone.utc).replace(tzinfo=None)
        if v <= utcnow():
            raise ValueError("Pick a time in the future")
        return v


def out(r: Reminder) -> dict:
    return {"id": r.id, "category": r.category, "title": r.title, "note": r.note, "remind_at": r.remind_at.isoformat() + "Z"}


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/api/subscriptions")
def save_subscription(data: SubscriptionIn, db: Session = Depends(get_db)):
    if "p256dh" not in data.keys or "auth" not in data.keys:
        raise HTTPException(422, "Invalid subscription keys")
    sub = db.scalar(select(Subscription).where(Subscription.endpoint == data.endpoint))
    if not sub:
        sub = Subscription(endpoint=data.endpoint)
        db.add(sub)
    sub.p256dh, sub.auth = data.keys["p256dh"], data.keys["auth"]
    db.commit()
    return {"id": sub.id}


@app.get("/api/reminders")
def list_reminders(sub: Subscription = Depends(get_sub), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Reminder).where(Reminder.subscription_id == sub.id, Reminder.sent == False).order_by(Reminder.remind_at)  # noqa: E712
    ).all()
    return [out(r) for r in rows]


@app.post("/api/reminders", status_code=201)
def create_reminder(data: ReminderIn, sub: Subscription = Depends(get_sub), db: Session = Depends(get_db)):
    r = Reminder(subscription_id=sub.id, **data.model_dump())
    db.add(r)
    db.commit()
    return out(r)


@app.delete("/api/reminders/{reminder_id}", status_code=204)
def delete_reminder(reminder_id: int, sub: Subscription = Depends(get_sub), db: Session = Depends(get_db)):
    r = db.get(Reminder, reminder_id)
    if not r or r.subscription_id != sub.id:
        raise HTTPException(404, "Reminder not found")
    db.delete(r)
    db.commit()
    return Response(status_code=204)


@app.post("/api/test-push")
def test_push(sub: Subscription = Depends(get_sub)):
    try:
        send_push(sub, "Test", "Notifications are working!")
    except Exception as e:
        raise HTTPException(502, f"Push failed: {e}")
    return {"sent": True}
