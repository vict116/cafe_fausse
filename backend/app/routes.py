"""REST endpoints. All responses are JSON; errors look like {"error": "..."}."""
from datetime import datetime
from zoneinfo import ZoneInfo

from flask import Blueprint, jsonify, request
from sqlalchemy.exc import IntegrityError

from . import db
from .booking import SlotFullError, book_table
from .models import Customer, MenuCategory
from .validation import ValidationError, format_time, validate_newsletter, validate_reservation

api = Blueprint("api", __name__)

RESTAURANT_TZ = ZoneInfo("America/New_York")  # Washington, DC


def local_now() -> datetime:
    return datetime.now(RESTAURANT_TZ).replace(tzinfo=None)


@api.get("/health")
def health():
    return jsonify(status="ok")


@api.post("/reservations")
def create_reservation():
    try:
        data = validate_reservation(request.get_json(silent=True), local_now())
    except ValidationError as err:
        return jsonify(error=str(err)), 400

    try:
        reservation = book_table(**data)
    except SlotFullError:
        return jsonify(error="That time is fully booked. Please choose another time or date."), 409

    slot = reservation.time_slot
    when = f"{slot:%A, %B} {slot.day} at {format_time(slot.hour * 60 + slot.minute)}"
    return jsonify(
        message=f"You're booked for {when}, table {reservation.table_number}. We look forward to seeing you.",
        reservation={
            "id": reservation.id,
            "table_number": reservation.table_number,
            "time_slot": slot.strftime("%Y-%m-%dT%H:%M"),
        },
    ), 201


@api.post("/newsletter")
def subscribe_newsletter():
    try:
        email = validate_newsletter(request.get_json(silent=True))
    except ValidationError as err:
        return jsonify(error=str(err)), 400

    customer = db.session.execute(db.select(Customer).filter_by(email=email)).scalar_one_or_none()
    if customer and customer.newsletter_signup:
        return jsonify(message="You're already on the list."), 200

    if customer is None:
        customer = Customer(email=email)
        db.session.add(customer)
    customer.newsletter_signup = True
    try:
        db.session.commit()
    except IntegrityError:  # same email submitted twice at once
        db.session.rollback()
        return jsonify(message="You're already on the list."), 200
    return jsonify(message="Thanks for subscribing. You're on the list."), 201


@api.get("/menu")
def get_menu():
    categories = db.session.execute(
        db.select(MenuCategory).order_by(MenuCategory.position, MenuCategory.id)
    ).scalars().all()
    return jsonify(categories=[c.to_dict() for c in categories])
