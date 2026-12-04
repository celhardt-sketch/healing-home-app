import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import jwt

from .config import JWT_ALGORITHM, JWT_EXPIRY_HOURS, get_jwt_secret
from .database import get_db

# How long a "stay signed in" refresh token lasts from the last time it is used.
REFRESH_TOKEN_DAYS = 90

# PBKDF2-HMAC-SHA256 settings (matching course platform)
PBKDF2_ITERATIONS = 600_000
HASH_ALGORITHM = "sha256"
SALT_LENGTH = 32  # 256-bit random salt


def generate_salt() -> str:
    """Generate a cryptographically secure unique random salt."""
    return secrets.token_hex(SALT_LENGTH)


def hash_password(password: str, salt: str) -> str:
    """
    Hash a password using PBKDF2-HMAC-SHA256 with 600,000 iterations.
    Each user has a unique random salt. Never stored in plaintext.
    """
    dk = hashlib.pbkdf2_hmac(
        HASH_ALGORITHM,
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    )
    return dk.hex()


def verify_password(password: str, salt: str, stored_hash: str) -> bool:
    """Verify a password against stored hash and salt."""
    computed_hash = hash_password(password, salt)
    # Constant-time comparison to prevent timing attacks
    return secrets.compare_digest(computed_hash, stored_hash)


def access_token_seconds() -> int:
    """Lifetime of an access token, in seconds. Same 7-day window as before."""
    return JWT_EXPIRY_HOURS * 3600


def create_token(user_id: int, email: str, token_version: int = 0) -> str:
    """
    Create a JWT token. Algorithm pinned to HS256.
    Secret stored ONLY as environment variable (never in code).

    `tv` is the user's token version. Password resets bump that version so
    older tokens stop working. Tokens issued before this field existed have
    no `tv` and are treated as version 0.
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "email": email,
        "tv": int(token_version),
        "iat": now,
        "exp": now + timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def _hash_refresh(token: str) -> str:
    """Hash a refresh token for storage. The raw token is never stored."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _as_utc(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def issue_refresh_token(conn, user_id: int) -> str:
    """Store a new refresh token and return the raw value once. Caller commits."""
    raw = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_DAYS)
    conn.execute(
        "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
        (user_id, _hash_refresh(raw), expires.isoformat()),
    )
    return raw


def refresh_token_is_current(conn, user_id: int, raw: str | None) -> bool:
    """True when this raw token is an unrevoked, unexpired refresh token for this user."""
    if not raw or len(raw) > 512:
        return False
    row = conn.execute(
        "SELECT user_id, expires_at, revoked FROM refresh_tokens WHERE token_hash = ?",
        (_hash_refresh(raw),),
    ).fetchone()
    if not row or row["revoked"]:
        return False
    if int(row["user_id"]) != int(user_id):
        return False
    return _as_utc(row["expires_at"]) > datetime.now(timezone.utc)


def end_user_sessions(conn, user_id: int) -> int:
    """End every session for this user. Caller commits.

    Bumps token_version so existing access tokens fail, and revokes refresh
    tokens so a phone that stayed signed in has to sign in again.
    Returns the new token version.
    """
    conn.execute(
        "UPDATE users SET token_version = COALESCE(token_version, 0) + 1 WHERE id = ?",
        (user_id,),
    )
    conn.execute(
        "UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ? AND revoked = 0",
        (user_id,),
    )
    row = conn.execute("SELECT token_version FROM users WHERE id = ?", (user_id,)).fetchone()
    return int(row["token_version"] or 0) if row else 0


def revoke_refresh_token(raw: str | None) -> None:
    """Revoke one refresh token. Missing or already-revoked tokens are ignored."""
    if not raw or len(raw) > 512:
        return
    with get_db() as conn:
        conn.execute(
            "UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ? AND revoked = 0",
            (_hash_refresh(raw),),
        )
        conn.commit()


def rotate_refresh_token(raw: str) -> tuple[str, str]:
    """Trade a valid refresh token for a new access token and a new refresh token.

    The new refresh token expires 90 days from this use, so someone who opens
    the app keeps their session. The previous refresh token stops working.
    Raises ValueError when the token is missing, revoked, or expired.
    """
    if not raw or len(raw) > 512:
        raise ValueError("invalid refresh token")
    now = datetime.now(timezone.utc)
    with get_db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT id, user_id, expires_at, revoked FROM refresh_tokens WHERE token_hash = ?",
            (_hash_refresh(raw),),
        ).fetchone()
        if not row or row["revoked"] or _as_utc(row["expires_at"]) <= now:
            conn.rollback()
            raise ValueError("invalid refresh token")
        user = conn.execute(
            "SELECT id, email, token_version FROM users WHERE id = ?",
            (row["user_id"],),
        ).fetchone()
        if not user:
            conn.rollback()
            raise ValueError("invalid refresh token")
        updated = conn.execute(
            "UPDATE refresh_tokens SET revoked = 1 WHERE id = ? AND revoked = 0",
            (row["id"],),
        )
        if updated.rowcount != 1:
            conn.rollback()
            raise ValueError("invalid refresh token")
        new_raw = issue_refresh_token(conn, int(user["id"]))
        access = create_token(int(user["id"]), user["email"], int(user["token_version"] or 0))
        conn.commit()
        return access, new_raw


def decode_token(token: str) -> dict:
    """
    Decode and verify a JWT token.
    - Algorithm PINNED to HS256 only
    - Rejects "alg: none" and any other algorithm
    - Validates expiration
    """
    try:
        payload = jwt.decode(
            token,
            get_jwt_secret(),
            algorithms=[JWT_ALGORITHM],  # ONLY allow HS256 — rejects "none"
            options={"require": ["exp", "sub", "email"]},
        )
        return payload
    except jwt.ExpiredSignatureError:
        raise ValueError("Token has expired")
    except jwt.InvalidAlgorithmError:
        raise ValueError("Invalid token algorithm — only HS256 is accepted")
    except jwt.InvalidTokenError:
        raise ValueError("Invalid token")
