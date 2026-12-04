"""Stay-signed-in sessions.

No Stripe keys required. Run from backend/:

    DATA_DIR=/tmp/thha-sessions JWT_SECRET=local-dev-secret python test_sessions.py
"""

import hashlib
import os
import sqlite3
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import BackgroundTasks, HTTPException

os.environ.setdefault("DATA_DIR", tempfile.mkdtemp(prefix="thha-sessions-"))
os.environ.setdefault("JWT_SECRET", "local-dev-secret-for-session-tests")
os.environ.setdefault("ADMIN_SETUP_KEY", "local-admin-key")

from app.auth import REFRESH_TOKEN_DAYS  # noqa: E402
from app.config import JWT_ALGORITHM, JWT_EXPIRY_HOURS, get_jwt_secret  # noqa: E402
from app.database import get_db, init_db  # noqa: E402
from app.main import (  # noqa: E402
    ChangePasswordRequest,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    _init_password_resets_table,
    admin_reset_password,
    change_password,
    get_current_user,
    login,
    logout,
    refresh_session,
    register,
    reset_password,
)

PASSWORD = "test-pass-1"
NEW_PASSWORD = "new-pass-99"


def _hours(token: str) -> float:
    claims = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
    return (int(claims["exp"]) - int(claims["iat"])) / 3600


def _user_id(token: str) -> int:
    claims = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
    return int(claims["sub"])


class SessionCase(unittest.TestCase):
    def setUp(self):
        self.data_dir = tempfile.mkdtemp(prefix="thha-sessions-")
        os.environ["DATA_DIR"] = self.data_dir
        os.environ["JWT_SECRET"] = "local-dev-secret-for-session-tests"
        init_db()
        _init_password_resets_table()

    def register(self, email: str = "caregiver@example.com") -> str:
        result = register(
            RegisterRequest(
                first_name="Ada",
                last_name="Care",
                email=email,
                password=PASSWORD,
            ),
            BackgroundTasks(),
        )
        return result.access_token

    def sign_in(self, email: str = "caregiver@example.com", remember: bool | None = None):
        if remember is None:
            return login(LoginRequest(email=email, password=PASSWORD))
        return login(LoginRequest(email=email, password=PASSWORD, remember=remember))


class RememberAndRenewTests(SessionCase):
    def test_remember_off_keeps_a_seven_day_access_token_and_no_refresh(self):
        self.register()
        result = self.sign_in(remember=False)
        self.assertIsNone(result.refresh_token)
        self.assertEqual(result.expires_in, JWT_EXPIRY_HOURS * 3600)
        self.assertAlmostEqual(_hours(result.access_token), JWT_EXPIRY_HOURS, delta=0.1)
        me = get_current_user(authorization=f"Bearer {result.access_token}")
        self.assertEqual(int(me["sub"]), _user_id(result.access_token))
        with get_db() as conn:
            count = conn.execute("SELECT COUNT(*) AS n FROM refresh_tokens").fetchone()["n"]
        self.assertEqual(count, 0)

    def test_login_without_remember_field_matches_today(self):
        self.register("plain@example.com")
        result = self.sign_in("plain@example.com")
        self.assertIsNone(result.refresh_token)
        self.assertAlmostEqual(_hours(result.access_token), 24 * 7, delta=0.1)

    def test_remember_on_issues_a_ninety_day_refresh_and_a_seven_day_access_token(self):
        self.register()
        result = self.sign_in(remember=True)
        self.assertTrue(result.refresh_token)
        self.assertAlmostEqual(_hours(result.access_token), JWT_EXPIRY_HOURS, delta=0.1)
        with get_db() as conn:
            row = conn.execute(
                "SELECT expires_at, revoked FROM refresh_tokens"
            ).fetchone()
        self.assertEqual(row["revoked"], 0)
        expires = datetime.fromisoformat(row["expires_at"])
        remaining = expires - datetime.now(timezone.utc)
        self.assertGreater(remaining, timedelta(days=REFRESH_TOKEN_DAYS - 1))
        self.assertLess(remaining, timedelta(days=REFRESH_TOKEN_DAYS + 1))

    def test_refresh_slides_the_session_and_retires_the_old_token(self):
        self.register()
        first = self.sign_in(remember=True)
        soon = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
        with get_db() as conn:
            conn.execute("UPDATE refresh_tokens SET expires_at = ?", (soon,))
            conn.commit()

        renewed = refresh_session(RefreshRequest(refresh_token=first.refresh_token))
        self.assertNotEqual(renewed.refresh_token, first.refresh_token)
        self.assertAlmostEqual(_hours(renewed.access_token), JWT_EXPIRY_HOURS, delta=0.1)
        get_current_user(authorization=f"Bearer {renewed.access_token}")

        with get_db() as conn:
            row = conn.execute(
                "SELECT expires_at FROM refresh_tokens WHERE revoked = 0"
            ).fetchone()
        remaining = datetime.fromisoformat(row["expires_at"]) - datetime.now(timezone.utc)
        self.assertGreater(remaining, timedelta(days=89))
        self.assertLess(remaining, timedelta(days=91))

        with self.assertRaises(HTTPException) as caught:
            refresh_session(RefreshRequest(refresh_token=first.refresh_token))
        self.assertEqual(caught.exception.status_code, 401)

        again = refresh_session(RefreshRequest(refresh_token=renewed.refresh_token))
        get_current_user(authorization=f"Bearer {again.access_token}")

    def test_expired_access_token_can_be_renewed_while_refresh_is_valid(self):
        access = self.register()
        user_id = _user_id(access)
        signed_in = self.sign_in(remember=True)
        now = datetime.now(timezone.utc)
        expired = jwt.encode(
            {
                "sub": str(user_id),
                "email": "caregiver@example.com",
                "tv": 0,
                "iat": now - timedelta(days=8),
                "exp": now - timedelta(minutes=5),
            },
            get_jwt_secret(),
            algorithm=JWT_ALGORITHM,
        )
        with self.assertRaises(HTTPException) as caught:
            get_current_user(authorization=f"Bearer {expired}")
        self.assertEqual(caught.exception.status_code, 401)

        renewed = refresh_session(RefreshRequest(refresh_token=signed_in.refresh_token))
        me = get_current_user(authorization=f"Bearer {renewed.access_token}")
        self.assertEqual(int(me["sub"]), user_id)

    def test_sign_out_revokes_the_refresh_token(self):
        self.register()
        signed_in = self.sign_in(remember=True)
        logout(LogoutRequest(refresh_token=signed_in.refresh_token))
        with self.assertRaises(HTTPException) as caught:
            refresh_session(RefreshRequest(refresh_token=signed_in.refresh_token))
        self.assertEqual(caught.exception.status_code, 401)


class PasswordResetEndsSessionsTests(SessionCase):
    def _reset_token(self, user_id: int) -> str:
        raw = "reset-token-for-tests"
        digest = hashlib.sha256(raw.encode("utf-8")).hexdigest()
        expires = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
        with get_db() as conn:
            conn.execute(
                "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
                (user_id, digest, expires),
            )
            conn.commit()
        return raw

    def test_password_reset_invalidates_old_access_and_refresh_tokens(self):
        access = self.register("reset@example.com")
        user_id = _user_id(access)
        signed_in = self.sign_in("reset@example.com", remember=True)
        reset_password(
            ResetPasswordRequest(token=self._reset_token(user_id), new_password=NEW_PASSWORD)
        )

        with self.assertRaises(HTTPException) as caught:
            get_current_user(authorization=f"Bearer {signed_in.access_token}")
        self.assertEqual(caught.exception.status_code, 401)
        with self.assertRaises(HTTPException):
            refresh_session(RefreshRequest(refresh_token=signed_in.refresh_token))

        again = login(LoginRequest(email="reset@example.com", password=NEW_PASSWORD, remember=True))
        me = get_current_user(authorization=f"Bearer {again.access_token}")
        self.assertEqual(int(me["tv"]), 1)

    def test_admin_reset_invalidates_old_tokens(self):
        access = self.register("admin-reset@example.com")
        signed_in = self.sign_in("admin-reset@example.com", remember=True)
        result = admin_reset_password(
            "admin-reset@example.com",
            {"sub": str(_user_id(access)), "email": "admin-reset@example.com"},
        )
        self.assertIn("temporary_password", result)

        with self.assertRaises(HTTPException) as caught:
            get_current_user(authorization=f"Bearer {signed_in.access_token}")
        self.assertEqual(caught.exception.status_code, 401)
        with self.assertRaises(HTTPException):
            refresh_session(RefreshRequest(refresh_token=signed_in.refresh_token))

        fresh = login(
            LoginRequest(
                email="admin-reset@example.com",
                password=result["temporary_password"],
                remember=False,
            )
        )
        get_current_user(authorization=f"Bearer {fresh.access_token}")

    def test_change_password_ends_other_sessions_and_keeps_this_device(self):
        access = self.register("change@example.com")
        user_id = _user_id(access)
        signed_in = self.sign_in("change@example.com", remember=True)
        updated = change_password(
            ChangePasswordRequest(
                current_password=PASSWORD,
                new_password=NEW_PASSWORD,
                refresh_token=signed_in.refresh_token,
            ),
            {"sub": str(user_id), "email": "change@example.com"},
        )
        with self.assertRaises(HTTPException):
            get_current_user(authorization=f"Bearer {signed_in.access_token}")
        with self.assertRaises(HTTPException):
            refresh_session(RefreshRequest(refresh_token=signed_in.refresh_token))
        get_current_user(authorization=f"Bearer {updated.access_token}")
        renewed = refresh_session(RefreshRequest(refresh_token=updated.refresh_token))
        get_current_user(authorization=f"Bearer {renewed.access_token}")


class ExistingLoginTests(SessionCase):
    def test_old_seven_day_token_without_version_still_works(self):
        access = self.register("legacy@example.com")
        user_id = _user_id(access)
        now = datetime.now(timezone.utc)
        legacy = jwt.encode(
            {
                "sub": str(user_id),
                "email": "legacy@example.com",
                "iat": now,
                "exp": now + timedelta(hours=JWT_EXPIRY_HOURS),
            },
            get_jwt_secret(),
            algorithm=JWT_ALGORITHM,
        )
        claims = jwt.decode(legacy, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        self.assertNotIn("tv", claims)
        self.assertAlmostEqual((claims["exp"] - claims["iat"]) / 3600, JWT_EXPIRY_HOURS, delta=0.1)
        me = get_current_user(authorization=f"Bearer {legacy}")
        self.assertEqual(int(me["sub"]), user_id)

    def test_old_token_stops_working_after_a_password_reset(self):
        access = self.register("legacy-reset@example.com")
        user_id = _user_id(access)
        now = datetime.now(timezone.utc)
        legacy = jwt.encode(
            {
                "sub": str(user_id),
                "email": "legacy-reset@example.com",
                "iat": now,
                "exp": now + timedelta(days=7),
            },
            get_jwt_secret(),
            algorithm=JWT_ALGORITHM,
        )
        reset_password(
            ResetPasswordRequest(token=self._reset_link(user_id), new_password=NEW_PASSWORD)
        )
        with self.assertRaises(HTTPException) as caught:
            get_current_user(authorization=f"Bearer {legacy}")
        self.assertEqual(caught.exception.status_code, 401)

    def _reset_link(self, user_id: int) -> str:
        raw = "legacy-reset-token"
        digest = hashlib.sha256(raw.encode("utf-8")).hexdigest()
        expires = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
        with get_db() as conn:
            conn.execute(
                "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
                (user_id, digest, expires),
            )
            conn.commit()
        return raw

    def test_existing_database_gains_token_version_without_dropping_rows(self):
        old_dir = tempfile.mkdtemp(prefix="thha-old-db-")
        os.environ["DATA_DIR"] = old_dir
        path = os.path.join(old_dir, "healing_home.db")
        conn = sqlite3.connect(path)
        conn.execute(
            """CREATE TABLE users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                stripe_customer_id TEXT,
                stripe_subscription_id TEXT,
                subscription_status TEXT DEFAULT 'none',
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            )"""
        )
        conn.execute(
            "INSERT INTO users (name, email, password_hash, salt) VALUES (?, ?, ?, ?)",
            ("Existing Caregiver", "existing@example.com", "hash", "salt"),
        )
        conn.commit()
        conn.close()

        init_db()
        with get_db() as db:
            cols = {row[1] for row in db.execute("PRAGMA table_info(users)")}
            self.assertIn("token_version", cols)
            row = db.execute(
                "SELECT name, token_version FROM users WHERE email = ?",
                ("existing@example.com",),
            ).fetchone()
            self.assertEqual(row["name"], "Existing Caregiver")
            self.assertEqual(row["token_version"], 0)
            db.execute("SELECT id FROM refresh_tokens").fetchall()


if __name__ == "__main__":
    unittest.main()
