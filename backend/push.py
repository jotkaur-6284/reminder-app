import json
import os
from pywebpush import WebPushException, webpush


class SubscriptionGone(Exception):
    """The browser unsubscribed or the subscription expired (HTTP 404/410)."""


def send_push(sub, title: str, body: str) -> None:
    try:
        webpush(
            subscription_info={"endpoint": sub.endpoint, "keys": {"p256dh": sub.p256dh, "auth": sub.auth}},
            data=json.dumps({"title": title, "body": body}),
            vapid_private_key=os.environ["VAPID_PRIVATE_KEY"],
            vapid_claims={"sub": os.getenv("VAPID_SUBJECT", "mailto:you@example.com")},
            ttl=3600,
        )
    except WebPushException as e:
        if e.response is not None and e.response.status_code in (404, 410):
            raise SubscriptionGone() from e
        raise
