"""Database models (FR-17) and the database-level guard against double bookings."""
from sqlalchemy import text

from . import db
from .validation import RESERVATION_HOURS, TOTAL_TABLES


class Customer(db.Model):
    __tablename__ = "customers"

    id = db.Column(db.Integer, primary_key=True)
    # Nullable: a newsletter signup only collects an email (name is filled in at first booking).
    name = db.Column(db.String(100))
    email = db.Column(db.String(254), nullable=False, unique=True)
    phone = db.Column(db.String(30))
    newsletter_signup = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())

    reservations = db.relationship("Reservation", back_populates="customer")


class Reservation(db.Model):
    __tablename__ = "reservations"

    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("customers.id"), nullable=False)
    # Start of the booking, as local restaurant time (no timezone). It holds the table for 2 hours.
    time_slot = db.Column(db.DateTime, nullable=False)
    table_number = db.Column(db.Integer, nullable=False)
    guests = db.Column(db.Integer, nullable=False)

    customer = db.relationship("Customer", back_populates="reservations")

    def to_dict(self):
        return {
            "id": self.id,
            "time_slot": self.time_slot.strftime("%Y-%m-%dT%H:%M"),
            "table_number": self.table_number,
            "guests": self.guests,
            "customer": {"name": self.customer.name, "email": self.customer.email, "phone": self.customer.phone},
        }

    __table_args__ = (
        db.CheckConstraint(f"table_number BETWEEN 1 AND {TOTAL_TABLES}", name="ck_reservations_table_number"),
        db.Index("ix_reservations_time_slot", "time_slot"),
    )


OVERLAP_CONSTRAINT = "ex_reservations_no_overlap"


def install_overlap_guard():
    """Make Postgres itself reject two overlapping bookings of the same table (NFR-5).

    A plain unique (time_slot, table_number) is not enough with 2-hour windows: a 6:00 PM and a
    7:00 PM booking of table 4 have different start times but overlap. An exclusion constraint
    compares the whole time ranges instead.
    """
    db.session.execute(text("CREATE EXTENSION IF NOT EXISTS btree_gist"))
    exists = db.session.execute(
        text("SELECT 1 FROM pg_constraint WHERE conname = :n"), {"n": OVERLAP_CONSTRAINT}
    ).first()
    if not exists:
        db.session.execute(text(
            f"ALTER TABLE reservations ADD CONSTRAINT {OVERLAP_CONSTRAINT} EXCLUDE USING gist ("
            f"table_number WITH =, "
            f"tsrange(time_slot, time_slot + interval '{RESERVATION_HOURS} hours') WITH &&)"
        ))
    db.session.commit()


class MenuCategory(db.Model):
    __tablename__ = "menu_categories"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(60), nullable=False, unique=True)
    position = db.Column(db.Integer, nullable=False, default=0)

    items = db.relationship("MenuItem", back_populates="category", order_by="MenuItem.position, MenuItem.id")

    def to_dict(self):
        return {"id": self.id, "name": self.name, "items": [i.to_dict() for i in self.items]}


class MenuItem(db.Model):
    __tablename__ = "menu_items"

    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.Integer, db.ForeignKey("menu_categories.id"), nullable=False)
    name = db.Column(db.String(80), nullable=False)
    description = db.Column(db.String(300), nullable=False, default="", server_default="")
    price = db.Column(db.Numeric(6, 2), nullable=False)
    position = db.Column(db.Integer, nullable=False, default=0)

    category = db.relationship("MenuCategory", back_populates="items")

    __table_args__ = (db.CheckConstraint("price > 0", name="ck_menu_items_price"),)

    def to_dict(self):
        return {
            "id": self.id,
            "category_id": self.category_id,
            "name": self.name,
            "description": self.description,
            "price": float(self.price),
        }
