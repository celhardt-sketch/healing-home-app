"""Flyer promo codes. Checked on the server. No Stripe dashboard coupon is required.

A blank or missing PROMO_CODES keeps the built-in HEALINGHOME2 offer: 60 days
on the monthly plan only. When PROMO_CODES is set, it replaces that list.
Each code is CODE:DAYS:monthly or CODE:DAYS:monthly:YYYY-MM-DD. The date is
the last day the code works, in UTC. Separate codes with commas.
PROMO_CODES=off turns every code off. A value with no valid monthly code
keeps the built-in offer, so a typo cannot silently drop the flyer.
"""

import os
import re
from datetime import datetime, timezone

PROMO_CHECKOUT_MESSAGE = (
    "Free for 2 months, then $9.99/month. Cancel anytime before then and you won't be charged."
)
MISSING_MESSAGE = "We don't recognize that code. Check the letters and try again."
EXPIRED_MESSAGE = "That code has ended. You can still subscribe at the regular monthly price."
MONTHLY_ONLY_MESSAGE = "That code is only for the monthly plan."
ALREADY_USED_MESSAGE = (
    "This account has already used a free trial, so this code cannot start another one."
)

_CODE_RE = re.compile(r"^[A-Z0-9]{4,32}$")
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_DEFAULT_RAW = "HEALINGHOME2:60:monthly"


def normalize_promo_code(value: str | None) -> str | None:
    if value is None:
        return None
    code = str(value).strip().upper()
    if not _CODE_RE.match(code):
        return None
    return code


def promo_message(trial_days: int) -> str:
    if int(trial_days) == 60:
        return PROMO_CHECKOUT_MESSAGE
    return (
        f"Free for {int(trial_days)} days, then $9.99/month. "
        "Cancel anytime before then and you won't be charged."
    )


def _parse_catalog(raw: str) -> dict[str, dict]:
    catalog: dict[str, dict] = {}
    for part in raw.split(","):
        piece = part.strip()
        if not piece:
            continue
        fields = [item.strip() for item in piece.split(":")]
        if len(fields) not in (3, 4):
            continue
        code = normalize_promo_code(fields[0])
        if not code:
            continue
        try:
            days = int(fields[1])
        except ValueError:
            continue
        if days < 1 or days > 730:
            continue
        plans = {item.strip().lower() for item in fields[2].split("|") if item.strip()}
        # A promo trial is honored on the monthly price only.
        if "monthly" not in plans:
            continue
        expires = None
        if len(fields) == 4:
            if not _DATE_RE.match(fields[3]):
                continue
            try:
                expires = datetime.strptime(fields[3], "%Y-%m-%d").date()
            except ValueError:
                continue
        catalog[code] = {
            "code": code,
            "trial_days": days,
            "expires": expires,
            "message": promo_message(days),
        }
    return catalog


def promo_catalog() -> dict[str, dict]:
    raw = os.environ.get("PROMO_CODES")
    if raw is None or not raw.strip():
        return _parse_catalog(_DEFAULT_RAW)
    if raw.strip().lower() in {"off", "none"}:
        return {}
    parsed = _parse_catalog(raw)
    if not parsed:
        return _parse_catalog(_DEFAULT_RAW)
    return parsed


def lookup_promo(code: str | None) -> dict:
    """Describe a code. status is valid, missing, or expired."""
    normalized = normalize_promo_code(code)
    if not normalized:
        return {"status": "missing", "message": MISSING_MESSAGE}
    offer = promo_catalog().get(normalized)
    if not offer:
        return {"status": "missing", "message": MISSING_MESSAGE}
    if offer["expires"] is not None and datetime.now(timezone.utc).date() > offer["expires"]:
        return {"status": "expired", "message": EXPIRED_MESSAGE, "code": normalized}
    return {"status": "valid", "offer": offer}


def describe_promo(code: str | None) -> dict:
    """Paywall-facing result. Does not grant access."""
    found = lookup_promo(code)
    if found["status"] != "valid":
        return {"valid": False, "message": found["message"]}
    offer = found["offer"]
    return {
        "valid": True,
        "code": offer["code"],
        "plan": "monthly",
        "trial_days": offer["trial_days"],
        "message": offer["message"],
    }


def require_monthly_promo(code: str, plan_id: str) -> dict:
    """Return the monthly offer, or raise ValueError with a gentle message."""
    found = lookup_promo(code)
    if found["status"] != "valid":
        raise ValueError(found["message"])
    if plan_id != "monthly":
        raise ValueError(MONTHLY_ONLY_MESSAGE)
    return found["offer"]
