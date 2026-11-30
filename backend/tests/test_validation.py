from datetime import datetime

import pytest

from app.validation import ValidationError, validate_reservation

NOW = datetime(2026, 11, 25, 12, 0)  # a Wednesday


def payload(**over):
    base = {"time_slot": "2026-12-04T19:00", "guests": 2, "name": "Ada", "email": "Ada@Example.com", "phone": None}
    return {**base, **over}


def test_valid_reservation_is_cleaned():
    data = validate_reservation(payload(), NOW)
    assert data["email"] == "ada@example.com"
    assert data["slot"] == datetime(2026, 12, 4, 19, 0)


@pytest.mark.parametrize("slot", [
    "2026-11-24T19:00",   # past
    "2026-12-04T19:15",   # not on a 30-minute mark
    "2026-12-04T16:30",   # before opening
    "2026-12-04T22:30",   # after last seating (Fri closes 11 PM)
    "2026-12-06T20:30",   # Sunday last seating is 8:00 PM
    "next friday",        # bad format
])
def test_invalid_slots(slot):
    with pytest.raises(ValidationError):
        validate_reservation(payload(time_slot=slot), NOW)


def test_sunday_last_seating_ok():
    assert validate_reservation(payload(time_slot="2026-12-06T20:00"), NOW)


@pytest.mark.parametrize("field,value", [
    ("guests", 0), ("guests", 13), ("guests", True), ("name", "  "),
    ("email", "not-an-email"), ("phone", "12"),
])
def test_invalid_fields(field, value):
    with pytest.raises(ValidationError):
        validate_reservation(payload(**{field: value}), NOW)


# ---- menu validation ----
from decimal import Decimal

from app.validation import validate_category_name, validate_menu_item


def item(**over):
    return {**{"category_id": 1, "name": "Gnocchi", "description": "Potato dumplings", "price": "16.50"}, **over}


def test_menu_item_valid():
    data = validate_menu_item(item(price=16.5))
    assert data["price"] == Decimal("16.5") and data["name"] == "Gnocchi"


@pytest.mark.parametrize("over", [
    {"price": 0}, {"price": -1}, {"price": "abc"}, {"price": "1.234"}, {"price": 10000}, {"price": None},
    {"name": " "}, {"name": "x" * 81}, {"category_id": "1"}, {"category_id": None}, {"description": "x" * 301},
])
def test_menu_item_invalid(over):
    with pytest.raises(ValidationError):
        validate_menu_item(item(**over))


def test_category_name():
    assert validate_category_name({"name": "  Specials "}) == "Specials"
    with pytest.raises(ValidationError):
        validate_category_name({"name": ""})
