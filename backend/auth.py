"""Authentication, password hashing & role-based access control (RBAC) helpers."""
from __future__ import annotations

from functools import wraps
from typing import Any, Callable

from flask import current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from backend import config
from backend.database import get_conn


def _serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="fairscreen-auth-v1")


def issue_token(user_id: int, role: str, email: str) -> str:
    return _serializer().dumps({"uid": user_id, "role": role, "email": email})


def verify_token(token: str) -> dict[str, Any] | None:
    try:
        data = _serializer().loads(token, max_age=config.TOKEN_MAX_AGE_SECONDS)
        if not isinstance(data, dict) or "uid" not in data:
            return None
        return data
    except (BadSignature, SignatureExpired):
        return None


def _extract_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    cookie_tok = request.cookies.get("fairscreen_token")
    if cookie_tok:
        return cookie_tok.strip()
    return None


def load_current_user() -> dict[str, Any] | None:
    token = _extract_token()
    if not token:
        return None
    payload = verify_token(token)
    if not payload:
        return None
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, display_name, role, candidate_id, consent_given, consent_timestamp, retention_days FROM users WHERE id = ?",
            (payload["uid"],),
        ).fetchone()
    if not row:
        return None
    return dict(row)


def require_auth(fn: Callable[..., Any]) -> Callable[..., Any]:
    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        user = load_current_user()
        if not user:
            return jsonify({"error": "Authentication required. Please sign in."}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def require_role(*roles: str) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(fn)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            user = load_current_user()
            if not user:
                return jsonify({"error": "Authentication required. Please sign in."}), 401
            if user["role"] not in roles:
                return jsonify({"error": f"Access denied. Requires role: {', '.join(roles)}."}), 403
            g.current_user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator
