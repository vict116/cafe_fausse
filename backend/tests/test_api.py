"""API tests against in-memory SQLite. (The Postgres-only overlap constraint is not installed here;
the application-level availability check is what these tests exercise.)"""
from datetime import datetime, timedelta

import pytest

from app import create_app, db
from app.models import Customer, Reservation
from app.seed import seed_menu_if_empty


@pytest.fixture()
def client():
    app = create_app({
        "SQLALCHEMY_DATABASE_URI": "sqlite://", "SECRET_KEY": "test", "ADMIN_PASSWORD": "pw",
        "LOGIN_FAIL_DELAY": 0, "TESTING": True,
    })
    with app.app_context():
        db.create_all()
        seed_menu_if_empty()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def future_friday():
    d = datetime.now() + timedelta(days=30)
    while d.weekday() != 4:
        d += timedelta(days=1)
    return d.replace(hour=0, minute=0, second=0, microsecond=0)


def book(client, time="19:00", email="ada@example.com"):
    return client.post("/api/reservations", json={
        "time_slot": f"{future_friday():%Y-%m-%d}T{time}", "guests": 2, "name": "Ada", "email": email,
    })


def auth(client):
    token = client.post("/api/admin/login", json={"password": "pw"}).get_json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_public_menu_is_seeded(client):
    cats = client.get("/api/menu").get_json()["categories"]
    assert [c["name"] for c in cats] == ["Starters", "Main Courses", "Desserts", "Beverages"]
    assert sum(len(c["items"]) for c in cats) == 11


def test_admin_requires_sign_in(client):
    assert client.get("/api/admin/reservations").status_code == 401
    assert client.get("/api/admin/reservations", headers={"Authorization": "Bearer nope"}).status_code == 401
    assert client.post("/api/admin/login", json={"password": "wrong"}).status_code == 401


def test_menu_management(client):
    h = auth(client)
    r = client.post("/api/admin/menu/categories", json={"name": "Specials"}, headers=h)
    cat_id = r.get_json()["category"]["id"]
    assert r.status_code == 201
    assert client.post("/api/admin/menu/categories", json={"name": "specials"}, headers=h).status_code == 409

    r = client.post("/api/admin/menu/items", headers=h,
                    json={"category_id": cat_id, "name": "Gnocchi", "description": "", "price": "16.50"})
    item_id = r.get_json()["item"]["id"]
    assert r.status_code == 201
    assert client.post("/api/admin/menu/items", headers=h,
                       json={"category_id": cat_id, "name": "Bad", "price": "0"}).status_code == 400

    r = client.patch(f"/api/admin/menu/items/{item_id}", headers=h,
                     json={"category_id": cat_id, "name": "Gnocchi", "description": "Potato", "price": 17})
    assert r.get_json()["item"]["price"] == 17.0

    assert client.delete(f"/api/admin/menu/categories/{cat_id}", headers=h).status_code == 409
    assert client.delete(f"/api/admin/menu/items/{item_id}", headers=h).status_code == 204
    assert client.delete(f"/api/admin/menu/categories/{cat_id}", headers=h).status_code == 204


def test_two_hour_window(client):
    start = future_friday().replace(hour=19)
    customer = Customer(email="seed@example.com")
    db.session.add(customer)
    db.session.flush()
    for table in range(1, 31):
        db.session.add(Reservation(customer_id=customer.id, time_slot=start, table_number=table, guests=2))
    db.session.commit()

    assert book(client, "19:00").status_code == 409   # same time
    assert book(client, "20:00").status_code == 409   # overlaps the 7 PM window
    assert book(client, "21:00").status_code == 201   # 7 PM booking has ended
    assert book(client, "17:00", email="b@example.com").status_code == 201  # ends exactly at 7 PM


def test_admin_lists_and_cancels_reservations(client):
    assert book(client).status_code == 201
    h = auth(client)
    day = f"{future_friday():%Y-%m-%d}"
    rows = client.get(f"/api/admin/reservations?date={day}", headers=h).get_json()["reservations"]
    assert len(rows) == 1 and rows[0]["customer"]["email"] == "ada@example.com"
    assert client.delete(f"/api/admin/reservations/{rows[0]['id']}", headers=h).status_code == 204
    assert client.get(f"/api/admin/reservations?date={day}", headers=h).get_json()["reservations"] == []


def test_newsletter(client):
    assert client.post("/api/newsletter", json={"email": "x@example.com"}).status_code == 201
    assert client.post("/api/newsletter", json={"email": "x@example.com"}).status_code == 200
    assert client.post("/api/newsletter", json={"email": "nope"}).status_code == 400
