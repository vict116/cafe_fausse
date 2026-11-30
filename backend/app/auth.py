"""Single shared admin password -> short-lived signed token (Authorization: Bearer ...)."""
import hmac
from functools import wraps

from flask import current_app, jsonify, request
from itsdangerous import BadSignature, URLSafeTimedSerializer

TOKEN_MAX_AGE_SECONDS = 8 * 60 * 60


def _serializer():
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="cafe-fausse-admin")


def issue_token() -> str:
    return _serializer().dumps({"role": "admin"})


def password_matches(candidate) -> bool:
    expected = current_app.config.get("ADMIN_PASSWORD")
    if not expected or not isinstance(candidate, str):
        return False
    return hmac.compare_digest(candidate.encode("utf-8"), expected.encode("utf-8"))


def require_admin(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        token = header[7:] if header.startswith("Bearer ") else ""
        try:
            _serializer().loads(token, max_age=TOKEN_MAX_AGE_SECONDS)
        except BadSignature:  # also covers expired tokens
            return jsonify(error="Please sign in to continue."), 401
        return view(*args, **kwargs)

    return wrapper
