"""Admin endpoints: reservation oversight and menu management. Everything but /login needs a token."""
import time
from datetime import datetime, timedelta

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import func

from . import db
from .auth import issue_token, password_matches, require_admin
from .models import Customer, MenuCategory, MenuItem, Reservation
from .routes import local_now
from .validation import ValidationError, validate_category_name, validate_menu_item

admin = Blueprint("admin", __name__)


def error(message, status):
    return jsonify(error=message), status


@admin.post("/login")
def login():
    if not current_app.config.get("ADMIN_PASSWORD"):
        return error("Admin sign-in isn't set up. Set ADMIN_PASSWORD on the server.", 503)
    payload = request.get_json(silent=True) or {}
    if not password_matches(payload.get("password")):
        time.sleep(current_app.config.get("LOGIN_FAIL_DELAY", 1.0))  # slows down guessing
        return error("That password isn't right.", 401)
    return jsonify(token=issue_token())


# ---------------- Reservations ----------------

@admin.get("/reservations")
@require_admin
def list_reservations():
    stmt = (
        db.select(Reservation)
        .join(Customer)
        .order_by(Reservation.time_slot, Reservation.table_number)
        .limit(500)
    )
    date_str = request.args.get("date")
    if date_str:
        try:
            day = datetime.strptime(date_str, "%Y-%m-%d")
        except ValueError:
            return error("The date must look like 2026-12-04.", 400)
        stmt = stmt.where(Reservation.time_slot >= day, Reservation.time_slot < day + timedelta(days=1))
    else:  # default: everything from the start of today onward
        today = local_now().replace(hour=0, minute=0, second=0, microsecond=0)
        stmt = stmt.where(Reservation.time_slot >= today)
    rows = db.session.execute(stmt).scalars().all()
    return jsonify(reservations=[r.to_dict() for r in rows])


@admin.delete("/reservations/<int:reservation_id>")
@require_admin
def cancel_reservation(reservation_id):
    reservation = db.session.get(Reservation, reservation_id)
    if reservation is None:
        return error("That reservation no longer exists.", 404)
    db.session.delete(reservation)  # frees the table for that window
    db.session.commit()
    return "", 204


# ---------------- Menu ----------------

def _name_taken(name, exclude_id=None):
    stmt = db.select(MenuCategory.id).where(func.lower(MenuCategory.name) == name.lower())
    if exclude_id is not None:
        stmt = stmt.where(MenuCategory.id != exclude_id)
    return db.session.execute(stmt).first() is not None


def _next_position(model, *where):
    return (db.session.scalar(db.select(func.coalesce(func.max(model.position), 0)).where(*where)) or 0) + 1


@admin.post("/menu/categories")
@require_admin
def create_category():
    try:
        name = validate_category_name(request.get_json(silent=True))
    except ValidationError as err:
        return error(str(err), 400)
    if _name_taken(name):
        return error("A category with that name already exists.", 409)
    category = MenuCategory(name=name, position=_next_position(MenuCategory))
    db.session.add(category)
    db.session.commit()
    return jsonify(category=category.to_dict()), 201


@admin.patch("/menu/categories/<int:category_id>")
@require_admin
def rename_category(category_id):
    category = db.session.get(MenuCategory, category_id)
    if category is None:
        return error("That category no longer exists.", 404)
    try:
        name = validate_category_name(request.get_json(silent=True))
    except ValidationError as err:
        return error(str(err), 400)
    if _name_taken(name, exclude_id=category_id):
        return error("A category with that name already exists.", 409)
    category.name = name
    db.session.commit()
    return jsonify(category=category.to_dict())


@admin.delete("/menu/categories/<int:category_id>")
@require_admin
def delete_category(category_id):
    category = db.session.get(MenuCategory, category_id)
    if category is None:
        return error("That category no longer exists.", 404)
    if category.items:
        return error("Remove or move this category's items first.", 409)
    db.session.delete(category)
    db.session.commit()
    return "", 204


@admin.post("/menu/items")
@require_admin
def create_item():
    try:
        data = validate_menu_item(request.get_json(silent=True))
    except ValidationError as err:
        return error(str(err), 400)
    if db.session.get(MenuCategory, data["category_id"]) is None:
        return error("Choose a valid category.", 400)
    item = MenuItem(**data, position=_next_position(MenuItem, MenuItem.category_id == data["category_id"]))
    db.session.add(item)
    db.session.commit()
    return jsonify(item=item.to_dict()), 201


@admin.patch("/menu/items/<int:item_id>")
@require_admin
def update_item(item_id):
    item = db.session.get(MenuItem, item_id)
    if item is None:
        return error("That item no longer exists.", 404)
    try:
        data = validate_menu_item(request.get_json(silent=True))
    except ValidationError as err:
        return error(str(err), 400)
    if db.session.get(MenuCategory, data["category_id"]) is None:
        return error("Choose a valid category.", 400)
    if data["category_id"] != item.category_id:  # moved: put it at the end of the new category
        item.position = _next_position(MenuItem, MenuItem.category_id == data["category_id"])
    item.category_id = data["category_id"]
    item.name = data["name"]
    item.description = data["description"]
    item.price = data["price"]
    db.session.commit()
    return jsonify(item=item.to_dict())


@admin.delete("/menu/items/<int:item_id>")
@require_admin
def delete_item(item_id):
    item = db.session.get(MenuItem, item_id)
    if item is None:
        return error("That item no longer exists.", 404)
    db.session.delete(item)
    db.session.commit()
    return "", 204
