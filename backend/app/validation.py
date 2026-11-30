"""Booking rules and input validation. Pure Python (no Flask), so it is easy to test."""
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation

# Rules from the SRS, plus assumptions we agreed on (marked below).
TOTAL_TABLES = 30                    # FR-8 - Integrate with the back-end to assign a random table (from a total of 30) when a slot is available.
RESERVATION_HOURS = 2                # decided: fixed 2-hour window per reservation
SLOT_MINUTES = 30                    # assumption: start times every 30 minutes
LAST_SEATING_BEFORE_CLOSE_MIN = 60   # assumption: last start time is 1 hour before close
MAX_GUESTS = 12                      # assumption

# Python weekday(): Monday = 0 ... Sunday = 6. Values are (open hour, close hour), 24h clock (FR-2).
OPEN_HOURS = {**{d: (17, 23) for d in range(6)}, 6: (17, 21)}

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class ValidationError(ValueError):
    """Message is safe to show to the customer."""


def format_time(minutes_since_midnight: int) -> str:
    h, m = divmod(minutes_since_midnight, 60)
    return f"{(h + 11) % 12 + 1}:{m:02d} {'PM' if h >= 12 else 'AM'}"


def validate_email(value) -> str:
    email = value.strip().lower() if isinstance(value, str) else ""
    if not email or len(email) > 254 or not EMAIL_RE.match(email):
        raise ValidationError("Enter a valid email address, like name@example.com.")
    return email


def parse_time_slot(value) -> datetime:
    if not isinstance(value, str):
        raise ValidationError("Choose a date and time for your reservation.")
    try:
        return datetime.strptime(value, "%Y-%m-%dT%H:%M")
    except ValueError:
        raise ValidationError("The date and time must look like 2026-12-05T19:00.") from None


def check_time_slot(slot: datetime, now: datetime) -> None:
    """`slot` and `now` are naive datetimes in the restaurant's local time."""
    if slot <= now:
        raise ValidationError("Choose a time in the future.")
    if slot.minute % SLOT_MINUTES:
        raise ValidationError(f"Reservations start every {SLOT_MINUTES} minutes, for example 7:00 or 7:30.")
    opening, closing = OPEN_HOURS[slot.weekday()]
    minute_of_day = slot.hour * 60 + slot.minute
    last = closing * 60 - LAST_SEATING_BEFORE_CLOSE_MIN
    if not opening * 60 <= minute_of_day <= last:
        raise ValidationError(
            f"We take reservations from {format_time(opening * 60)} to {format_time(last)} on that day."
        )

# FR-7: Validate that the selected time slot is available and valid
def validate_reservation(payload, now: datetime) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Send the reservation details as JSON.")

    slot = parse_time_slot(payload.get("time_slot"))
    check_time_slot(slot, now)

    guests = payload.get("guests")
    if isinstance(guests, bool) or not isinstance(guests, (int, str)) or not str(guests).strip().isdigit():
        raise ValidationError("Enter the number of guests.")
    guests = int(guests)
    if not 1 <= guests <= MAX_GUESTS:
        raise ValidationError(f"Reservations are for 1 to {MAX_GUESTS} guests. For larger parties, please call us.")

    name = payload.get("name")
    name = name.strip() if isinstance(name, str) else ""
    if not name or len(name) > 100:
        raise ValidationError("Enter your name.")

    email = validate_email(payload.get("email"))

    phone = payload.get("phone")
    if phone in (None, ""):
        phone = None
    else:
        phone = str(phone).strip()
        if len(phone) > 30 or not 7 <= len(re.sub(r"\D", "", phone)) <= 15:
            raise ValidationError("Enter a valid phone number or leave it blank.")

    return {"slot": slot, "guests": guests, "name": name, "email": email, "phone": phone}


def validate_newsletter(payload) -> str:
    if not isinstance(payload, dict):
        raise ValidationError("Send the email address as JSON.")
    return validate_email(payload.get("email"))


# ---- Admin: menu management ----

def validate_category_name(payload) -> str:
    name = payload.get("name") if isinstance(payload, dict) else None
    name = name.strip() if isinstance(name, str) else ""
    if not name or len(name) > 60:
        raise ValidationError("Enter a category name (up to 60 characters).")
    return name


def validate_menu_item(payload) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Send the menu item as JSON.")

    category_id = payload.get("category_id")
    if isinstance(category_id, bool) or not isinstance(category_id, int):
        raise ValidationError("Choose a category.")

    name = payload.get("name")
    name = name.strip() if isinstance(name, str) else ""
    if not name or len(name) > 80:
        raise ValidationError("Enter an item name (up to 80 characters).")

    description = payload.get("description") or ""
    description = description.strip() if isinstance(description, str) else None
    if description is None or len(description) > 300:
        raise ValidationError("The description can be up to 300 characters.")

    raw = payload.get("price")
    bad_price = ValidationError("Enter a price like 12.50.")
    if isinstance(raw, bool) or raw in (None, ""):
        raise bad_price
    try:
        price = Decimal(str(raw).strip().lstrip("$"))
    except InvalidOperation:
        raise bad_price from None
    if not price.is_finite() or not Decimal("0") < price <= Decimal("9999.99") or price != price.quantize(Decimal("0.01")):
        raise bad_price

    return {"category_id": category_id, "name": name, "description": description, "price": price}
