"""Run once: python generate_keys.py  -> copy the two keys into .env / Render settings."""
import base64
from cryptography.hazmat.primitives import serialization as s
from py_vapid import Vapid

b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
v = Vapid()
v.generate_keys()
pub = v.public_key.public_bytes(s.Encoding.X962, s.PublicFormat.UncompressedPoint)
priv = v.private_key.private_bytes(s.Encoding.DER, s.PrivateFormat.PKCS8, s.NoEncryption())
print("VAPID_PUBLIC_KEY=" + b64(pub))
print("VAPID_PRIVATE_KEY=" + b64(priv))
