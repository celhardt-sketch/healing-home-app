"""Flyer promo codes: 60 days on monthly only, one trial per account.

No Stripe keys required. Run from backend/:

    DATA_DIR=/tmp/thha-promo-tests python test_promo.py
"""

import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import HTTPException

from app.database import get_db
from app.main import CheckoutRequest, check_promo, checkout, promo_signup_counts
from app.promo import PROMO_CHECKOUT_MESSAGE
from app.stripe_billing import (
    _LIVE_STRIPE_STATUSES,
    _handle_checkout_completed,
    build_checkout_params,
    confirm_checkout_session,
    create_checkout_session,
    get_user_subscription_status,
    reconcile_subscription_from_stripe,
)
from test_plans import PRICE_ANNUAL, PRICE_MONTH, PRICE_PRO, EnvCase, StripeObj, subscription_payload

NOTE = "Free for 2 months, then $9.99/month. Cancel anytime before then and you won't be charged."


class PromoCase(EnvCase):
    def setUp(self):
        super().setUp()
        self._promo_env = os.environ.get("PROMO_CODES")
        os.environ.pop("PROMO_CODES", None)

    def tearDown(self):
        if self._promo_env is None:
            os.environ.pop("PROMO_CODES", None)
        else:
            os.environ["PROMO_CODES"] = self._promo_env
        super().tearDown()

    def params(self, plan_id: str, promo: str | None = None, user: dict | None = None, prior: bool = False) -> dict:
        newbie = user if user is not None else {
            "subscription_status": "none",
            "trial_used": 0,
            "stripe_subscription_id": None,
        }
        return build_checkout_params(
            "Caregiver@Example.com",
            1,
            "https://app.example/dashboard?subscription=success",
            "https://app.example/access-gate?subscription=canceled",
            plan_id,
            newbie,
            prior,
            promo,
        )

    def promo_row(self, user_id: int = 1) -> str | None:
        with get_db() as conn:
            row = conn.execute("SELECT promo_code FROM users WHERE id = ?", (user_id,)).fetchone()
        return row["promo_code"] if row else None


class PromoCheckoutTests(PromoCase):
    def test_default_message_matches_the_flyer_wording(self):
        self.assertEqual(PROMO_CHECKOUT_MESSAGE, NOTE)
        self.assertNotIn("\u2014", NOTE)

    def test_valid_code_gives_60_day_monthly_trial_and_keeps_the_card(self):
        for code in ("HEALINGHOME2", "healinghome2", "  HealingHome2  "):
            params = self.params("monthly", code)
            self.assertEqual(params["line_items"], [{"price": PRICE_MONTH, "quantity": 1}])
            self.assertEqual(params["allowed_payment_method_types"], ["card"])
            self.assertNotIn("payment_method_types", params)
            self.assertEqual(params["payment_method_collection"], "always")
            self.assertEqual(params["subscription_data"]["trial_period_days"], 60)
            self.assertEqual(
                params["subscription_data"]["trial_settings"]["end_behavior"]["missing_payment_method"],
                "cancel",
            )
            self.assertEqual(params["metadata"]["promo_code"], "HEALINGHOME2")
            self.assertEqual(params["subscription_data"]["metadata"]["promo_code"], "HEALINGHOME2")
            self.assertEqual(params["custom_text"]["submit"]["message"], NOTE)

    def test_no_code_checkout_stays_unchanged(self):
        params = self.params("monthly")
        self.assertNotIn("trial_period_days", params["subscription_data"])
        self.assertNotIn("payment_method_collection", params)
        self.assertNotIn("custom_text", params)
        self.assertNotIn("promo_code", params["metadata"])

        os.environ["STRIPE_PRICE_ID_ANNUAL"] = PRICE_ANNUAL
        family = self.params("annual")
        self.assertEqual(family["subscription_data"]["trial_period_days"], 7)
        self.assertNotIn("promo_code", family["metadata"])
        self.assertNotIn("custom_text", family)

    def test_invalid_code_is_rejected_before_stripe(self):
        with self.assertRaises(ValueError) as caught:
            self.params("monthly", "NOTACODE")
        self.assertIn("don't recognize", str(caught.exception).lower())

        user_id = self.insert_user()
        with patch("app.stripe_billing.email_has_any_subscription", return_value=False), patch(
            "app.stripe_billing.stripe.checkout.Session.create"
        ) as create:
            with self.assertRaises(ValueError):
                create_checkout_session(
                    "caregiver@example.com",
                    user_id,
                    "https://ok",
                    "https://cancel",
                    plan_id="monthly",
                    promo_code="notacode",
                )
        create.assert_not_called()

    def test_annual_and_professional_are_not_made_free(self):
        os.environ["STRIPE_PRICE_ID_ANNUAL"] = PRICE_ANNUAL
        os.environ["STRIPE_PRICE_ID_PRO"] = PRICE_PRO
        for plan_id in ("annual", "pro"):
            with self.assertRaises(ValueError) as caught:
                self.params(plan_id, "HEALINGHOME2")
            self.assertIn("monthly", str(caught.exception).lower())

        user_id = self.insert_user()
        with patch("app.stripe_billing.email_has_any_subscription", return_value=False), patch(
            "app.stripe_billing.stripe.checkout.Session.create"
        ) as create:
            with self.assertRaises(ValueError):
                create_checkout_session(
                    "caregiver@example.com",
                    user_id,
                    "https://ok",
                    "https://cancel",
                    plan_id="annual",
                    promo_code="HEALINGHOME2",
                )
        create.assert_not_called()

        plain = self.params("annual")
        self.assertEqual(plain["subscription_data"]["trial_period_days"], 7)
        self.assertEqual(plain["line_items"], [{"price": PRICE_ANNUAL, "quantity": 1}])

    def test_one_trial_per_account_and_per_stripe_customer(self):
        blocked = [
            {"subscription_status": "none", "trial_used": 1, "stripe_subscription_id": None},
            {"subscription_status": "canceled", "trial_used": 0, "stripe_subscription_id": None},
            {"subscription_status": "active", "trial_used": 0, "stripe_subscription_id": "sub_old"},
            {"subscription_status": "none", "trial_used": 0, "stripe_subscription_id": "sub_old"},
            {"subscription_status": "trialing", "trial_used": 0, "stripe_subscription_id": None},
        ]
        for user in blocked:
            with self.assertRaises(ValueError) as caught:
                self.params("monthly", "HEALINGHOME2", user=user)
            self.assertIn("already used", str(caught.exception).lower())
        with self.assertRaises(ValueError):
            self.params("monthly", "HEALINGHOME2", prior=True)

        user_id = self.insert_user(trial_used=1, subscription_status="canceled")
        with patch("app.stripe_billing.email_has_any_subscription", return_value=False), patch(
            "app.stripe_billing.stripe.checkout.Session.create"
        ) as create:
            with self.assertRaises(ValueError):
                create_checkout_session(
                    "caregiver@example.com",
                    user_id,
                    "https://ok",
                    "https://cancel",
                    plan_id="monthly",
                    promo_code="HEALINGHOME2",
                )
        create.assert_not_called()

        fresh = self.insert_user(email="returning@example.com")
        with patch("app.stripe_billing.email_has_any_subscription", return_value=True), patch(
            "app.stripe_billing.stripe.checkout.Session.create"
        ) as create:
            with self.assertRaises(ValueError):
                create_checkout_session(
                    "returning@example.com",
                    fresh,
                    "https://ok",
                    "https://cancel",
                    plan_id="Monthly",
                    promo_code="healinghome2",
                )
        create.assert_not_called()

    def test_create_session_sends_60_days_for_a_first_timer(self):
        user_id = self.insert_user()
        with patch("app.stripe_billing.email_has_any_subscription", return_value=False), patch(
            "app.stripe_billing.stripe.checkout.Session.create",
            return_value=SimpleNamespace(url="https://checkout.test/promo"),
        ) as create:
            url = create_checkout_session(
                "caregiver@example.com",
                user_id,
                "https://ok",
                "https://cancel",
                plan_id="Monthly",
                promo_code="healinghome2",
            )
        self.assertEqual(url, "https://checkout.test/promo")
        sent = create.call_args.kwargs
        self.assertEqual(sent["line_items"], [{"price": PRICE_MONTH, "quantity": 1}])
        self.assertEqual(sent["subscription_data"]["trial_period_days"], 60)
        self.assertEqual(sent["payment_method_collection"], "always")
        self.assertEqual(sent["custom_text"]["submit"]["message"], NOTE)

    def test_checkout_route_rejects_a_bad_code_and_starts_a_good_one(self):
        user_id = self.insert_user()
        caller = {"sub": str(user_id), "email": "caregiver@example.com"}
        with patch("app.main.reconcile_subscription_from_stripe", return_value={"has_access": False}), patch(
            "app.stripe_billing.email_has_any_subscription", return_value=False
        ), patch("app.stripe_billing.stripe.checkout.Session.create") as create:
            with self.assertRaises(HTTPException) as caught:
                checkout(
                    CheckoutRequest(
                        success_url="https://ok",
                        cancel_url="https://cancel",
                        plan="monthly",
                        promo_code="NOPE",
                    ),
                    caller,
                )
        self.assertEqual(caught.exception.status_code, 400)
        create.assert_not_called()

        with patch("app.main.reconcile_subscription_from_stripe", return_value={"has_access": False}), patch(
            "app.stripe_billing.email_has_any_subscription", return_value=False
        ), patch(
            "app.stripe_billing.stripe.checkout.Session.create",
            return_value=SimpleNamespace(url="https://checkout.test/promo"),
        ) as create:
            result = checkout(
                CheckoutRequest(
                    success_url="https://ok",
                    cancel_url="https://cancel",
                    plan="monthly",
                    promo_code="HEALINGHOME2",
                ),
                caller,
            )
        self.assertEqual(result["checkout_url"], "https://checkout.test/promo")
        self.assertEqual(create.call_args.kwargs["subscription_data"]["trial_period_days"], 60)

    def test_public_check_and_config_changes(self):
        valid = check_promo("healinghome2", None)
        self.assertTrue(valid["valid"])
        self.assertEqual(valid["plan"], "monthly")
        self.assertEqual(valid["trial_days"], 60)
        self.assertEqual(valid["message"], NOTE)

        invalid = check_promo("nope", None)
        self.assertFalse(invalid["valid"])
        self.assertIn("don't recognize", invalid["message"].lower())

        os.environ["PROMO_CODES"] = "HEALINGHOME2:60:monthly:2020-01-01"
        expired = check_promo("HEALINGHOME2", None)
        self.assertFalse(expired["valid"])
        self.assertIn("ended", expired["message"].lower())
        with self.assertRaises(ValueError):
            self.params("monthly", "HEALINGHOME2")

        os.environ["PROMO_CODES"] = "WELCOME30:30:monthly"
        self.assertFalse(check_promo("HEALINGHOME2", None)["valid"])
        added = check_promo("welcome30", None)
        self.assertTrue(added["valid"])
        self.assertEqual(added["trial_days"], 30)
        self.assertNotEqual(added["message"], NOTE)
        self.assertEqual(self.params("monthly", "welcome30")["subscription_data"]["trial_period_days"], 30)

        os.environ["PROMO_CODES"] = "off"
        self.assertFalse(check_promo("HEALINGHOME2", None)["valid"])

        os.environ["PROMO_CODES"] = "not a code"
        self.assertTrue(check_promo("HEALINGHOME2", None)["valid"])

        os.environ["PROMO_CODES"] = ""
        self.assertTrue(check_promo("HEALINGHOME2", None)["valid"])

    def test_used_account_and_co_caregiver_cannot_preview_the_offer(self):
        user_id = self.insert_user(trial_used=1, subscription_status="canceled")
        blocked = check_promo("HEALINGHOME2", {"sub": str(user_id)})
        self.assertFalse(blocked["valid"])
        self.assertIn("already used", blocked["message"].lower())

        owner = self.insert_user(email="owner@example.com")
        partner = self.insert_user(email="partner@example.com")
        with get_db() as conn:
            conn.execute(
                """INSERT INTO caregiver_invites
                   (primary_user_id, invite_email, token_hash, expires_at, status, member_user_id)
                   VALUES (?, ?, ?, ?, 'accepted', ?)""",
                (owner, "partner@example.com", "hash-promo", "2099-01-01T00:00:00+00:00", partner),
            )
            conn.commit()
        preview = check_promo("HEALINGHOME2", {"sub": str(partner)})
        self.assertFalse(preview["valid"])
        self.assertIn("account holder", preview["message"].lower())

    def test_trialing_counts_as_access_and_records_the_code(self):
        self.assertIn("trialing", _LIVE_STRIPE_STATUSES)
        user_id = self.insert_user()
        payload = subscription_payload(PRICE_MONTH, status="trialing", trial_end=1893456000)
        payload["metadata"] = {"user_id": str(user_id), "plan": "monthly", "promo_code": "HEALINGHOME2"}
        _handle_checkout_completed({
            "customer_email": "caregiver@example.com",
            "customer": "cus_1",
            "metadata": {"user_id": str(user_id), "promo_code": "HEALINGHOME2"},
            "subscription": payload,
        })
        status = get_user_subscription_status(user_id)
        self.assertEqual(status["status"], "trialing")
        self.assertTrue(status["has_access"])
        self.assertEqual(status["plan"], "monthly")
        self.assertTrue(status["trial_used"])
        self.assertEqual(self.promo_row(user_id), "HEALINGHOME2")

        # A later subscription update without the code must not erase the signup.
        follow = subscription_payload(PRICE_MONTH, status="trialing", trial_end=1893456000)
        follow["metadata"] = {"user_id": str(user_id)}
        from app.stripe_billing import _handle_subscription_upsert
        _handle_subscription_upsert(follow)
        self.assertEqual(get_user_subscription_status(user_id)["status"], "trialing")
        self.assertTrue(get_user_subscription_status(user_id)["has_access"])
        self.assertEqual(self.promo_row(user_id), "HEALINGHOME2")

        counts = promo_signup_counts({"sub": "1"})
        self.assertEqual(counts["counts"], [{"code": "HEALINGHOME2", "signups": 1}])

    def test_confirm_and_self_heal_treat_trialing_as_access(self):
        user_id = self.insert_user()
        payload = subscription_payload(PRICE_MONTH, status="trialing", trial_end=1893456000)
        payload["metadata"] = {"user_id": "1", "promo_code": "HEALINGHOME2"}
        session = {
            "id": "cs_promo",
            "status": "complete",
            "payment_status": "no_payment_required",
            "customer": "cus_1",
            "customer_email": "caregiver@example.com",
            "metadata": {"user_id": "1", "promo_code": "HEALINGHOME2"},
            "subscription": payload,
        }
        with patch(
            "app.stripe_billing.stripe.checkout.Session.retrieve",
            return_value=StripeObj(session),
        ):
            status = confirm_checkout_session("cs_promo", user_id, "caregiver@example.com")
        self.assertEqual(status["status"], "trialing")
        self.assertTrue(status["has_access"])
        self.assertEqual(self.promo_row(user_id), "HEALINGHOME2")

        other = self.insert_user(email="heal@example.com")
        healed = subscription_payload(PRICE_MONTH, status="trialing", trial_end=1893456000, sub_id="sub_heal")
        healed["metadata"] = {"user_id": str(other), "promo_code": "HEALINGHOME2"}
        with patch(
            "app.stripe_billing.find_live_subscription_for_email",
            return_value=("cus_heal", healed),
        ):
            status = reconcile_subscription_from_stripe(other, "heal@example.com")
        self.assertEqual(status["status"], "trialing")
        self.assertTrue(status["has_access"])
        self.assertEqual(self.promo_row(other), "HEALINGHOME2")


if __name__ == "__main__":
    unittest.main()
