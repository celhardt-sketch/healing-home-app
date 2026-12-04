"""Co-caregiver sharing and private learning plans.

No Stripe keys required. Run from backend/:

    DATA_DIR=/tmp/thha-household python test_household.py
"""

import os
import tempfile
import unittest
from unittest.mock import patch

os.environ.setdefault("DATA_DIR", tempfile.mkdtemp(prefix="thha-household-"))
os.environ.setdefault("JWT_SECRET", "local-dev-secret")
os.environ.setdefault("ADMIN_SETUP_KEY", "local-admin-key")

from fastapi import HTTPException  # noqa: E402

from app.database import get_db, init_db  # noqa: E402
from app.household import (  # noqa: E402
    init_household_tables,
    init_learning_plans_table,
)
from app.main import (  # noqa: E402
    CheckoutRequest,
    GrowthMomentRequest,
    InviteRequest,
    InviteTokenRequest,
    JournalEntryRequest,
    LearningPlanRequest,
    RegulationPlanRequest,
    _init_growth_moments_table,
    _init_journal_table,
    _init_regulation_plans_table,
    cancel_membership,
    checkout,
    delete_growth_moment,
    delete_journal_entry,
    delete_regulation_plan,
    get_household,
    get_journal_entries,
    get_my_learning_plan,
    list_growth_moments,
    list_regulation_plans,
    post_accept_invite,
    post_household_invite,
    post_leave_household,
    put_my_learning_plan,
    save_growth_moment,
    save_journal_entry,
    save_regulation_plan,
    subscription_status,
    delete_household_member,
    delete_pending_invite,
)
from app.stripe_billing import get_user_subscription_status  # noqa: E402


def _no_stripe(user_id, email=None):
    return get_user_subscription_status(user_id)


class HouseholdCase(unittest.TestCase):
    def setUp(self):
        self.data_dir = tempfile.mkdtemp(prefix="thha-household-")
        os.environ["DATA_DIR"] = self.data_dir
        os.environ["JWT_SECRET"] = "local-dev-secret"
        os.environ.pop("RESEND_API_KEY", None)
        init_db()
        _init_journal_table()
        _init_regulation_plans_table()
        _init_growth_moments_table()
        init_household_tables()
        init_learning_plans_table()
        self.stripe_patch = patch("app.main.reconcile_subscription_from_stripe", side_effect=_no_stripe)
        self.remember_patch = patch("app.main.remember_plan_from_stripe", side_effect=_no_stripe)
        self.stripe_patch.start()
        self.remember_patch.start()

    def tearDown(self):
        self.stripe_patch.stop()
        self.remember_patch.stop()

    def add_user(self, email: str, name: str, status: str = "none", stripe_customer_id: str | None = None) -> int:
        first, _, last = name.partition(" ")
        with get_db() as conn:
            cur = conn.execute(
                """INSERT INTO users
                   (name, first_name, last_name, email, password_hash, salt, subscription_status, stripe_customer_id)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (name, first or name, last or "Caregiver", email, "hash", "salt", status, stripe_customer_id),
            )
            conn.commit()
            return int(cur.lastrowid)

    def caller(self, user_id: int, email: str) -> dict:
        return {"sub": str(user_id), "email": email}

    def save_child(self, caller: dict, child_name: str, note: str) -> None:
        save_regulation_plan(
            RegulationPlanRequest(child_name=child_name, plan_data={"whatHelps": [note], "saved_items": {}}),
            caller,
        )

    def child_names(self, caller: dict) -> list[str]:
        return [row["child_name"] for row in list_regulation_plans(caller)]

    def plan_chip(self, caller: dict, child_name: str) -> list[str]:
        for row in list_regulation_plans(caller):
            if row["child_name"] == child_name:
                return row["plan_data"].get("whatHelps", [])
        return []


class SharingAndPrivacyTests(HouseholdCase):
    def test_single_user_plans_stay_on_their_own_account(self):
        solo = self.add_user("solo@example.com", "Solo Parent", status="active")
        other = self.add_user("other@example.com", "Other Parent", status="active")
        solo_caller = self.caller(solo, "solo@example.com")
        other_caller = self.caller(other, "other@example.com")
        self.save_child(solo_caller, "Sam", "Quiet space")

        self.assertEqual(self.child_names(solo_caller), ["Sam"])
        self.assertEqual(self.child_names(other_caller), [])
        summary = get_household(solo_caller)
        self.assertEqual(summary["role"], "owner")
        self.assertTrue(summary["can_invite"])
        self.assertEqual(summary["max_co_caregivers"], 1)
        self.assertIsNone(summary["pending_invite"])
        status = subscription_status(solo_caller)
        self.assertTrue(status["has_access"])
        self.assertEqual(status["household_role"], "owner")
        self.assertTrue(status["can_manage_billing"])

    def test_linked_caregivers_share_child_plans_and_not_private_notes(self):
        primary = self.add_user("primary@example.com", "Alex Owner", status="active", stripe_customer_id="cus_secret")
        partner = self.add_user("partner@example.com", "Blake Partner")
        bystander = self.add_user("bystander@example.com", "Casey Alone", status="active")
        primary_caller = self.caller(primary, "primary@example.com")
        partner_caller = self.caller(partner, "partner@example.com")
        bystander_caller = self.caller(bystander, "bystander@example.com")

        self.save_child(primary_caller, "Sam", "Deep pressure")
        self.save_child(bystander_caller, "Riley", "Humor")
        save_journal_entry(
            JournalEntryRequest(entry_date="2026-12-01", entry_type="morning", entries={"grateful": "Alex private morning"}),
            primary_caller,
        )
        save_journal_entry(
            JournalEntryRequest(entry_date="2026-12-01", entry_type="evening", entries={"grateful": "Blake private evening"}),
            partner_caller,
        )
        alex_moment = save_growth_moment(
            GrowthMomentRequest(moment_date="2026-12-01", title="Alex private moment", description="only Alex"),
            primary_caller,
        )
        save_growth_moment(
            GrowthMomentRequest(moment_date="2026-12-02", title="Blake private moment", description="only Blake"),
            partner_caller,
        )
        put_my_learning_plan(
            LearningPlanRequest(items=[{
                "type": "articles",
                "id": "alex-article",
                "title": "Alex private article",
                "route": "/learning/calm/alex",
                "note": "Alex only note",
            }]),
            primary_caller,
        )

        created = post_household_invite(InviteRequest(email="partner@example.com"), primary_caller)
        self.assertFalse(created["email_sent"])
        self.assertTrue(created["invite_path"].startswith("/invite/"))
        token = created["token"]
        summary = get_household(primary_caller)
        self.assertNotIn(token, str(summary))
        self.assertEqual(summary["pending_invite"]["email"], "partner@example.com")
        self.assertNotIn("Alex private", str(summary))

        post_accept_invite(InviteTokenRequest(token=token), partner_caller)

        self.assertEqual(self.child_names(partner_caller), ["Sam"])
        self.assertEqual(self.child_names(bystander_caller), ["Riley"])
        self.save_child(partner_caller, "Sam", "Reduced words")
        self.save_child(partner_caller, "Jordan", "Movement")
        self.assertEqual(self.plan_chip(primary_caller, "Sam"), ["Reduced words"])
        self.assertIn("Jordan", self.child_names(primary_caller))
        self.assertNotIn("Riley", self.child_names(primary_caller))
        self.assertNotIn("Sam", self.child_names(bystander_caller))

        alex_journal = get_journal_entries(primary_caller)
        blake_journal = get_journal_entries(partner_caller)
        self.assertEqual(alex_journal[0]["entries"]["grateful"], "Alex private morning")
        self.assertEqual(blake_journal[0]["entries"]["grateful"], "Blake private evening")
        self.assertNotIn("Blake private", str(alex_journal))
        self.assertNotIn("Alex private morning", str(blake_journal))

        with self.assertRaises(HTTPException) as missing:
            delete_journal_entry(blake_journal[0]["id"], primary_caller)
        self.assertEqual(missing.exception.status_code, 404)
        self.assertEqual(
            get_journal_entries(partner_caller)[0]["entries"]["grateful"],
            "Blake private evening",
        )
        with self.assertRaises(HTTPException) as missing_moment:
            delete_growth_moment(alex_moment["id"], partner_caller)
        self.assertEqual(missing_moment.exception.status_code, 404)
        alex_titles = [row["title"] for row in list_growth_moments(primary_caller)]
        blake_titles = [row["title"] for row in list_growth_moments(partner_caller)]
        self.assertEqual(alex_titles, ["Alex private moment"])
        self.assertEqual(blake_titles, ["Blake private moment"])

        self.assertEqual(get_my_learning_plan(partner_caller)["items"], [])
        self.assertEqual(get_my_learning_plan(primary_caller)["items"][0]["note"], "Alex only note")
        put_my_learning_plan(
            LearningPlanRequest(items=[{
                "type": "scripts",
                "id": "blake-script",
                "title": "Blake private script",
                "route": "/scripts",
                "note": "Blake only note",
            }]),
            partner_caller,
        )
        self.assertEqual(get_my_learning_plan(primary_caller)["items"][0]["title"], "Alex private article")
        self.assertEqual(get_my_learning_plan(partner_caller)["items"][0]["note"], "Blake only note")

        partner_status = subscription_status(partner_caller)
        self.assertTrue(partner_status["has_access"])
        self.assertEqual(partner_status["household_role"], "co_caregiver")
        self.assertFalse(partner_status["can_manage_billing"])
        self.assertTrue(partner_status["access_via_household"])
        self.assertNotIn("stripe_customer_id", partner_status)
        self.assertNotIn("cus_secret", str(partner_status))

        with self.assertRaises(HTTPException) as billing:
            cancel_membership(partner_caller)
        self.assertEqual(billing.exception.status_code, 403)
        self.assertEqual(get_user_subscription_status(primary)["status"], "active")
        with self.assertRaises(HTTPException) as checkout_blocked:
            checkout(
                CheckoutRequest(
                    success_url="https://example.com/ok",
                    cancel_url="https://example.com/cancel",
                ),
                partner_caller,
            )
        self.assertEqual(checkout_blocked.exception.status_code, 403)

        people = get_household(primary_caller)["people"]
        self.assertEqual([person["role"] for person in people], ["owner", "co_caregiver"])
        self.assertEqual(people[1]["email"], "partner@example.com")

    def test_removal_and_leaving_revoke_shared_access_immediately(self):
        primary = self.add_user("primary2@example.com", "Alex Owner", status="active")
        partner = self.add_user("partner2@example.com", "Blake Partner")
        primary_caller = self.caller(primary, "primary2@example.com")
        partner_caller = self.caller(partner, "partner2@example.com")
        self.save_child(primary_caller, "Sam", "Quiet space")
        created = post_household_invite(InviteRequest(email="partner2@example.com"), primary_caller)
        post_accept_invite(InviteTokenRequest(token=created["token"]), partner_caller)
        put_my_learning_plan(
            LearningPlanRequest(items=[{
                "type": "printables",
                "id": "chart",
                "title": "Blake chart",
                "route": "/printables",
                "note": "keep this",
            }]),
            partner_caller,
        )

        delete_household_member(primary_caller)
        self.assertEqual(self.child_names(partner_caller), [])
        self.assertEqual(self.child_names(primary_caller), ["Sam"])
        self.assertFalse(subscription_status(partner_caller)["has_access"])
        self.assertEqual(subscription_status(partner_caller)["household_role"], "owner")
        self.assertTrue(subscription_status(primary_caller)["has_access"])
        self.assertEqual(get_my_learning_plan(partner_caller)["items"][0]["note"], "keep this")

        created_again = post_household_invite(InviteRequest(email="partner2@example.com"), primary_caller)
        post_accept_invite(InviteTokenRequest(token=created_again["token"]), partner_caller)
        self.assertTrue(subscription_status(partner_caller)["has_access"])
        self.assertEqual(self.child_names(partner_caller), ["Sam"])
        post_leave_household(partner_caller)
        self.assertFalse(subscription_status(partner_caller)["has_access"])
        self.assertEqual(self.child_names(partner_caller), [])
        self.assertEqual(self.child_names(primary_caller), ["Sam"])

    def test_invite_is_single_use_expiring_and_capped_at_one(self):
        primary = self.add_user("primary3@example.com", "Alex Owner", status="active")
        partner = self.add_user("partner3@example.com", "Blake Partner")
        stranger = self.add_user("stranger3@example.com", "Casey Stranger")
        primary_caller = self.caller(primary, "primary3@example.com")
        partner_caller = self.caller(partner, "partner3@example.com")
        stranger_caller = self.caller(stranger, "stranger3@example.com")

        with self.assertRaises(HTTPException) as own_email:
            post_household_invite(InviteRequest(email="primary3@example.com"), primary_caller)
        self.assertEqual(own_email.exception.status_code, 400)

        created = post_household_invite(InviteRequest(email="partner3@example.com"), primary_caller)
        with self.assertRaises(HTTPException) as capped:
            post_household_invite(InviteRequest(email="stranger3@example.com"), primary_caller)
        self.assertEqual(capped.exception.status_code, 400)

        with self.assertRaises(HTTPException) as mismatch:
            post_accept_invite(InviteTokenRequest(token=created["token"]), stranger_caller)
        self.assertEqual(mismatch.exception.status_code, 400)
        post_accept_invite(InviteTokenRequest(token=created["token"]), partner_caller)
        with self.assertRaises(HTTPException) as reused:
            post_accept_invite(InviteTokenRequest(token=created["token"]), partner_caller)
        self.assertEqual(reused.exception.status_code, 400)

        with self.assertRaises(HTTPException) as partner_cannot_invite:
            post_household_invite(InviteRequest(email="stranger3@example.com"), partner_caller)
        self.assertEqual(partner_cannot_invite.exception.status_code, 403)

        delete_household_member(primary_caller)
        pending = post_household_invite(InviteRequest(email="partner3@example.com"), primary_caller)
        delete_pending_invite(primary_caller)
        with self.assertRaises(HTTPException) as revoked:
            post_accept_invite(InviteTokenRequest(token=pending["token"]), partner_caller)
        self.assertEqual(revoked.exception.status_code, 400)
        self.assertIsNone(get_household(primary_caller)["pending_invite"])
        self.assertTrue(get_household(primary_caller)["can_invite"])

        expiring = post_household_invite(InviteRequest(email="partner3@example.com"), primary_caller)
        with get_db() as conn:
            conn.execute(
                "UPDATE caregiver_invites SET expires_at = ? WHERE status = 'pending'",
                ("2000-01-01T00:00:00+00:00",),
            )
            conn.commit()
        with self.assertRaises(HTTPException) as expired:
            post_accept_invite(InviteTokenRequest(token=expiring["token"]), partner_caller)
        self.assertIn("expired", expired.exception.detail.lower())
        self.assertTrue(get_household(primary_caller)["can_invite"])

    def test_co_caregiver_cannot_delete_the_other_persons_child_by_guessing_only_their_own_old_rows(self):
        primary = self.add_user("primary4@example.com", "Alex Owner", status="active")
        partner = self.add_user("partner4@example.com", "Blake Partner", status="active")
        primary_caller = self.caller(primary, "primary4@example.com")
        partner_caller = self.caller(partner, "partner4@example.com")
        self.save_child(partner_caller, "Blake child", "Humor")
        partner_plan_id = list_regulation_plans(partner_caller)[0]["id"]
        created = post_household_invite(InviteRequest(email="partner4@example.com"), primary_caller)
        post_accept_invite(InviteTokenRequest(token=created["token"]), partner_caller)
        self.save_child(primary_caller, "Sam", "Quiet space")
        shared_id = next(row["id"] for row in list_regulation_plans(primary_caller) if row["child_name"] == "Sam")

        delete_regulation_plan(shared_id, partner_caller)
        self.assertNotIn("Sam", self.child_names(primary_caller))
        delete_household_member(primary_caller)
        self.assertEqual(self.child_names(partner_caller), ["Blake child"])
        self.assertEqual(list_regulation_plans(partner_caller)[0]["id"], partner_plan_id)

    def test_new_tables_do_not_change_existing_user_columns_or_plans(self):
        solo = self.add_user("solo5@example.com", "Solo Parent", status="active")
        caller = self.caller(solo, "solo5@example.com")
        self.save_child(caller, "Sam", "Quiet space")
        with get_db() as conn:
            before = [row[1] for row in conn.execute("PRAGMA table_info(users)")]
        init_db()
        init_household_tables()
        init_learning_plans_table()
        with get_db() as conn:
            after = [row[1] for row in conn.execute("PRAGMA table_info(users)")]
            child = conn.execute("SELECT child_name FROM regulation_plans").fetchone()
            tables = {row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        self.assertEqual(before, after)
        self.assertEqual(child["child_name"], "Sam")
        self.assertIn("caregiver_invites", tables)
        self.assertIn("learning_plans", tables)
        self.assertEqual(self.child_names(caller), ["Sam"])


if __name__ == "__main__":
    unittest.main()
