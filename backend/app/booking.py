"""Reservation logic (FR-8, FR-18): find a free table for the slot and book it."""
import random
from datetime import timedelta

from sqlalchemy.exc import IntegrityError

from . import db
from .models import Customer, Reservation
from .validation import RESERVATION_HOURS, TOTAL_TABLES

WINDOW = timedelta(hours=RESERVATION_HOURS)


class SlotFullError(Exception):
    """No table is free for the requested time."""


def free_tables(slot):
    """Table numbers with no booking overlapping [slot, slot + 2h).

    An existing booking starting at `e` overlaps when e < slot + 2h and e + 2h > slot,
    i.e. when e lies strictly between slot - 2h and slot + 2h.
    """
    taken = db.session.execute(
        db.select(Reservation.table_number).where(
            Reservation.time_slot > slot - WINDOW,
            Reservation.time_slot < slot + WINDOW,
        )
    ).scalars().all()
    return sorted(set(range(1, TOTAL_TABLES + 1)) - set(taken))


def upsert_customer(name, email, phone):
    customer = db.session.execute(db.select(Customer).filter_by(email=email)).scalar_one_or_none()
    if customer is None:
        customer = Customer(name=name, email=email, phone=phone)
        db.session.add(customer)
    else:
        customer.name = name
        if phone:
            customer.phone = phone
    return customer


def book_table(*, slot, guests, name, email, phone, attempts=3):
    """Insert the customer (if new) and a reservation on a random free table.

    Two requests can pick the same table at the same moment; the database's exclusion constraint
    rejects the loser, which then re-reads availability and tries another table.
    """
    for _ in range(attempts):
        tables = free_tables(slot)
        if not tables:
            raise SlotFullError
        try:
            customer = upsert_customer(name, email, phone)
            db.session.flush()
            reservation = Reservation(
                customer_id=customer.id,
                time_slot=slot,
                table_number=random.choice(tables),
                guests=guests,
            )
            db.session.add(reservation)
            db.session.commit()
            return reservation
        except IntegrityError:
            db.session.rollback()
    raise SlotFullError
