"""Co-caregiver households and private learning plans.

Schema changes are additive: new tables only. Existing single-caregiver rows
stay keyed by that user's id, and personal notes stay on the login that wrote them.

Child regulation plans are shared by resolving them to the household owner
(the paying account). The gratitude journal, growth moments, and learning plan
are never resolved that way.
"""

import hashlib
import json
import secrets
from datetime import datetime, timedelta, timezone

from .database import get_db

# One co-caregiver per paying account. Change this constant to raise the cap.
MAX_CO_CAREGIVERS = 1
INVITE_TTL_DAYS = 7
LEARNING_NOTE_MAX = 280
LEARNING_ITEM_MAX = 150

LEARNING_ITEM_TYPES = (
    "firstAidCards",
    "scripts",
    "regulationTools",
    "articles",
    "printables",
    "tryAgain",
    "regulateMe",
    "growthSequence",
)

_DEFAULT_ROUTES = {
    "firstAidCards": "/crisis",
    "scripts": "/scripts",
    "regulationTools": "/kids-regulation",
    "articles": "/learning",
    "printables": "/printables",
    "tryAgain": "/try-again",
    "regulateMe": "/regulate-me",
    "growthSequence": "/dashboard#growth-sequence",
}

_ACTIVE_INVITE = ("pending", "accepted")


class HouseholdError(Exception):
    def __init__(self, status: int, message: str):
        self.status = status
        self.message = message
        super().__init__(message)


def init_household_tables() -> None:
    """Create co-caregiver tables if they are missing. Safe to run on every boot."""
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS caregiver_invites (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                primary_user_id INTEGER NOT NULL,
                invite_email TEXT NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                expires_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                member_user_id INTEGER,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                accepted_at TEXT,
                FOREIGN KEY (primary_user_id) REFERENCES users(id),
                FOREIGN KEY (member_user_id) REFERENCES users(id)
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_caregiver_invites_primary
            ON caregiver_invites(primary_user_id, status)
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_caregiver_invites_member
            ON caregiver_invites(member_user_id, status)
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_caregiver_invites_token
            ON caregiver_invites(token_hash)
        """)
        conn.commit()


def init_learning_plans_table() -> None:
    """Create the private per-login learning plan table. Safe to run on every boot."""
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS learning_plans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL UNIQUE,
                plan_data TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_learning_plans_user
            ON learning_plans(user_id)
        """)
        conn.commit()


def hash_invite_token(token: str) -> str:
    """Store only a hash of the invite token."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def plan_owner_id(user_id: int) -> int:
    """User id that owns the shared child plans.

    A co-caregiver resolves to the paying account. Everyone else resolves to
    themselves, so existing single-caregiver plans stay unchanged.
    """
    with get_db() as conn:
        row = conn.execute(
            """SELECT primary_user_id FROM caregiver_invites
               WHERE member_user_id = ? AND status = 'accepted'""",
            (user_id,),
        ).fetchone()
    if not row:
        return user_id
    return int(row["primary_user_id"])


def is_co_caregiver(user_id: int) -> bool:
    return plan_owner_id(user_id) != user_id


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(moment: datetime) -> str:
    return moment.astimezone(timezone.utc).isoformat()


def _parse_time(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def _clean_email(email: str) -> str:
    cleaned = (email or "").strip().lower()
    if "@" not in cleaned or cleaned.startswith("@") or cleaned.endswith("@") or " " in cleaned:
        raise HouseholdError(400, "Enter a valid email address.")
    return cleaned


def _person(conn, user_id: int, role: str) -> dict:
    row = conn.execute(
        "SELECT name, email FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()
    return {
        "name": row["name"] if row else "",
        "email": row["email"] if row else "",
        "role": role,
    }


def _accepted_row(conn, user_id: int):
    return conn.execute(
        """SELECT id, primary_user_id, member_user_id, invite_email
           FROM caregiver_invites
           WHERE member_user_id = ? AND status = 'accepted'""",
        (user_id,),
    ).fetchone()


def _active_count(conn, primary_user_id: int) -> int:
    row = conn.execute(
        """SELECT COUNT(*) AS n FROM caregiver_invites
           WHERE primary_user_id = ? AND status IN ('pending', 'accepted')""",
        (primary_user_id,),
    ).fetchone()
    return int(row["n"]) if row else 0


def _expire_if_needed(conn, row) -> str:
    if row["status"] != "pending":
        return row["status"]
    if _parse_time(row["expires_at"]) >= _now():
        return "pending"
    conn.execute(
        "UPDATE caregiver_invites SET status = 'expired' WHERE id = ? AND status = 'pending'",
        (row["id"],),
    )
    return "expired"


def household_summary(user_id: int) -> dict:
    """Who is in this login's household. No journals, plans, or invite tokens."""
    with get_db() as conn:
        membership = _accepted_row(conn, user_id)
        if membership:
            owner_id = int(membership["primary_user_id"])
            people = [
                _person(conn, owner_id, "owner"),
                _person(conn, user_id, "co_caregiver"),
            ]
            return {
                "role": "co_caregiver",
                "people": people,
                "pending_invite": None,
                "can_invite": False,
                "max_co_caregivers": MAX_CO_CAREGIVERS,
            }

        pending = conn.execute(
            """SELECT id, invite_email, expires_at, status FROM caregiver_invites
               WHERE primary_user_id = ? AND status = 'pending'
               ORDER BY id DESC LIMIT 1""",
            (user_id,),
        ).fetchone()
        pending_payload = None
        if pending:
            status = _expire_if_needed(conn, pending)
            conn.commit()
            if status == "pending":
                pending_payload = {
                    "email": pending["invite_email"],
                    "expires_at": pending["expires_at"],
                }

        accepted = conn.execute(
            """SELECT member_user_id FROM caregiver_invites
               WHERE primary_user_id = ? AND status = 'accepted'""",
            (user_id,),
        ).fetchone()
        people = [_person(conn, user_id, "owner")]
        if accepted and accepted["member_user_id"]:
            people.append(_person(conn, int(accepted["member_user_id"]), "co_caregiver"))

        can_invite = pending_payload is None and accepted is None
        return {
            "role": "owner",
            "people": people,
            "pending_invite": pending_payload,
            "can_invite": can_invite,
            "max_co_caregivers": MAX_CO_CAREGIVERS,
        }


def create_invite(user_id: int, email: str, inviter_name: str) -> dict:
    """Create a single-use invite. Returns the raw token once. The database stores a hash."""
    if is_co_caregiver(user_id):
        raise HouseholdError(403, "Only the account holder can invite a co-caregiver.")

    invite_email = _clean_email(email)
    with get_db() as conn:
        owner = conn.execute("SELECT email FROM users WHERE id = ?", (user_id,)).fetchone()
        if not owner:
            raise HouseholdError(404, "Account not found.")
        if invite_email == (owner["email"] or "").strip().lower():
            raise HouseholdError(400, "Use your co-caregiver's email, not your own.")

        pending_rows = conn.execute(
            """SELECT id, expires_at, status FROM caregiver_invites
               WHERE primary_user_id = ? AND status = 'pending'""",
            (user_id,),
        ).fetchall()
        for row in pending_rows:
            _expire_if_needed(conn, row)

        if _active_count(conn, user_id) >= MAX_CO_CAREGIVERS:
            raise HouseholdError(
                400,
                "This household already has a co-caregiver or a pending invite. "
                "Remove them or revoke the invite before sending another. "
                f"The limit is {MAX_CO_CAREGIVERS}.",
            )

        token = secrets.token_urlsafe(32)
        expires_at = _iso(_now() + timedelta(days=INVITE_TTL_DAYS))
        conn.execute(
            """INSERT INTO caregiver_invites
               (primary_user_id, invite_email, token_hash, expires_at, status)
               VALUES (?, ?, ?, ?, 'pending')""",
            (user_id, invite_email, hash_invite_token(token), expires_at),
        )
        conn.commit()

    return {
        "message": "Invite ready",
        "token": token,
        "invite_path": f"/invite/{token}",
        "expires_at": expires_at,
        "invite_email": invite_email,
        "inviter_name": inviter_name,
    }


def _invite_by_token(conn, token: str):
    token = (token or "").strip()
    if not token:
        return None
    return conn.execute(
        """SELECT id, primary_user_id, invite_email, expires_at, status, member_user_id
           FROM caregiver_invites WHERE token_hash = ?""",
        (hash_invite_token(token),),
    ).fetchone()


def preview_invite(token: str) -> dict:
    """Public lookup for the accept page. Does not include the token or billing data."""
    with get_db() as conn:
        row = _invite_by_token(conn, token)
        if not row:
            return {"state": "invalid"}
        status = _expire_if_needed(conn, row)
        conn.commit()
        if status != "pending":
            return {"state": status if status in ("expired", "revoked", "accepted") else "invalid"}
        inviter = conn.execute(
            "SELECT name FROM users WHERE id = ?",
            (row["primary_user_id"],),
        ).fetchone()
        return {
            "state": "pending",
            "inviter_name": inviter["name"] if inviter else "A caregiver",
            "invite_email": row["invite_email"],
            "expires_at": row["expires_at"],
        }


def accept_invite(user_id: int, email: str, token: str) -> dict:
    """Link this login to the inviting household. The invite then cannot be reused."""
    signed_in_email = (email or "").strip().lower()
    with get_db() as conn:
        if _accepted_row(conn, user_id):
            raise HouseholdError(
                400,
                "This login is already a co-caregiver in a household. Leave that household first.",
            )
        if _active_count(conn, user_id) > 0:
            raise HouseholdError(
                400,
                "This account already has its own co-caregiver or a pending invite. "
                "Remove them or revoke the invite before joining another household.",
            )

        row = _invite_by_token(conn, token)
        if not row:
            raise HouseholdError(400, "This invite link is invalid or has already been used.")
        if int(row["primary_user_id"]) == user_id:
            raise HouseholdError(400, "You cannot accept your own invite.")

        status = _expire_if_needed(conn, row)
        if status == "expired":
            conn.commit()
            raise HouseholdError(400, "This invite link has expired. Ask the account holder to send a new one.")
        if status == "revoked":
            raise HouseholdError(400, "This invite was revoked. Ask the account holder to send a new one.")
        if status != "pending":
            raise HouseholdError(400, "This invite link is invalid or has already been used.")
        if signed_in_email != (row["invite_email"] or "").strip().lower():
            raise HouseholdError(
                400,
                "This invite was sent to a different email. Sign in with that email to accept it.",
            )

        updated = conn.execute(
            """UPDATE caregiver_invites
               SET status = 'accepted', member_user_id = ?, accepted_at = ?
               WHERE id = ? AND status = 'pending'""",
            (user_id, _iso(_now()), row["id"]),
        )
        conn.commit()
        if updated.rowcount == 0:
            raise HouseholdError(400, "This invite link is invalid or has already been used.")

    return {"message": "You are now linked to this household."}


def revoke_pending_invite(user_id: int) -> dict:
    if is_co_caregiver(user_id):
        raise HouseholdError(403, "Only the account holder can revoke an invite.")
    with get_db() as conn:
        result = conn.execute(
            """UPDATE caregiver_invites SET status = 'revoked'
               WHERE primary_user_id = ? AND status = 'pending'""",
            (user_id,),
        )
        conn.commit()
    if result.rowcount == 0:
        raise HouseholdError(404, "There is no pending invite to revoke.")
    return {"message": "Invite revoked."}


def remove_co_caregiver(user_id: int) -> dict:
    """The account holder ends sharing. Access through the household stops immediately."""
    if is_co_caregiver(user_id):
        raise HouseholdError(403, "Only the account holder can remove a co-caregiver.")
    with get_db() as conn:
        result = conn.execute(
            """UPDATE caregiver_invites SET status = 'removed'
               WHERE primary_user_id = ? AND status = 'accepted'""",
            (user_id,),
        )
        conn.commit()
    if result.rowcount == 0:
        raise HouseholdError(404, "There is no co-caregiver to remove.")
    return {"message": "Co-caregiver removed. Their access to the shared child plans has ended."}


def leave_household(user_id: int) -> dict:
    with get_db() as conn:
        result = conn.execute(
            """UPDATE caregiver_invites SET status = 'left'
               WHERE member_user_id = ? AND status = 'accepted'""",
            (user_id,),
        )
        conn.commit()
    if result.rowcount == 0:
        raise HouseholdError(404, "You are not a co-caregiver in a household.")
    return {"message": "You left the household. Shared child plans are no longer on this login."}


def delete_household_rows_for_user(conn, user_id: int) -> None:
    """Remove invite rows that point at a deleted account. Call before deleting the user."""
    conn.execute(
        "DELETE FROM caregiver_invites WHERE primary_user_id = ? OR member_user_id = ?",
        (user_id, user_id),
    )
    conn.execute("DELETE FROM learning_plans WHERE user_id = ?", (user_id,))


def _safe_route(route: str, item_type: str) -> str:
    fallback = _DEFAULT_ROUTES.get(item_type, "/dashboard")
    if not isinstance(route, str):
        return fallback
    if not route.startswith("/") or route.startswith("//") or "://" in route or "\\" in route:
        return fallback
    return route[:300]


def _clean_learning_item(raw: dict) -> dict:
    if not isinstance(raw, dict):
        raise HouseholdError(400, "Each saved item needs a title.")
    item_type = raw.get("type")
    if item_type not in LEARNING_ITEM_TYPES:
        raise HouseholdError(400, "That item type cannot be saved to a learning plan.")
    title = raw.get("title")
    if not isinstance(title, str) or not title.strip():
        raise HouseholdError(400, "Each saved item needs a title.")
    title = title.strip()[:200]
    item_id = raw.get("id")
    if not isinstance(item_id, str) or not item_id.strip():
        item_id = title
    item_id = item_id.strip()[:200]
    note = raw.get("note") or ""
    if not isinstance(note, str):
        note = ""
    note = note.strip()
    if len(note) > LEARNING_NOTE_MAX:
        raise HouseholdError(400, f"Notes can be up to {LEARNING_NOTE_MAX} characters.")
    return {
        "type": item_type,
        "id": item_id,
        "title": title,
        "route": _safe_route(raw.get("route") or "", item_type),
        "note": note,
    }


def get_learning_plan(user_id: int) -> dict:
    """Private to this login. Never the household owner's plan."""
    with get_db() as conn:
        row = conn.execute(
            "SELECT plan_data FROM learning_plans WHERE user_id = ?",
            (user_id,),
        ).fetchone()
    if not row:
        return {"items": []}
    try:
        payload = json.loads(row["plan_data"])
    except json.JSONDecodeError:
        return {"items": []}
    items = payload.get("items") if isinstance(payload, dict) else []
    if not isinstance(items, list):
        return {"items": []}
    clean = []
    for raw in items:
        if isinstance(raw, dict):
            try:
                clean.append(_clean_learning_item(raw))
            except HouseholdError:
                continue
    return {"items": clean}


def save_learning_plan(user_id: int, items: list) -> dict:
    if not isinstance(items, list):
        raise HouseholdError(400, "Send a list of items.")
    if len(items) > LEARNING_ITEM_MAX:
        raise HouseholdError(400, f"A learning plan can hold up to {LEARNING_ITEM_MAX} items.")
    cleaned = []
    seen = set()
    for raw in items:
        item = _clean_learning_item(raw if isinstance(raw, dict) else {})
        key = (item["type"], item["id"])
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(item)
    payload = json.dumps({"items": cleaned})
    with get_db() as conn:
        conn.execute(
            """INSERT INTO learning_plans (user_id, plan_data)
               VALUES (?, ?)
               ON CONFLICT(user_id) DO UPDATE SET
                 plan_data = excluded.plan_data,
                 updated_at = datetime('now')""",
            (user_id, payload),
        )
        conn.commit()
    return {"items": cleaned}


def overlay_household_access(user_id: int, own_status: dict, lookup_primary) -> dict:
    """Give a co-caregiver the account holder's access, without their billing ids."""
    if not is_co_caregiver(user_id):
        status = dict(own_status)
        status["household_role"] = "owner"
        status["can_manage_billing"] = True
        status["access_via_household"] = False
        return status

    primary_status = lookup_primary(plan_owner_id(user_id)) or {}
    inherited = bool(primary_status.get("has_access"))
    own_access = bool(own_status.get("has_access"))
    return {
        "status": "active" if inherited else own_status.get("status", "none"),
        "has_access": inherited or own_access,
        "is_admin": bool(own_status.get("is_admin")),
        "cancel_at_period_end": False,
        "ends_at": None,
        "plan": primary_status.get("plan") if inherited else own_status.get("plan"),
        "plan_label": primary_status.get("plan_label") if inherited else own_status.get("plan_label"),
        "trial_ends_at": None,
        "trial_used": bool(own_status.get("trial_used")),
        "household_role": "co_caregiver",
        "can_manage_billing": False,
        "access_via_household": inherited and not own_access,
    }
