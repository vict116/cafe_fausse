"""Initial menu content from SRS FR-5. Only inserted when the menu tables are empty."""
from . import db
from .models import MenuCategory, MenuItem

SEED_MENU = [
    ("Starters", [
        ("Bruschetta", "Fresh tomatoes, basil, olive oil, and toasted baguette slices", "8.50"),
        ("Caesar Salad", "Crisp romaine with homemade Caesar dressing", "9.00"),
    ]),
    ("Main Courses", [
        ("Grilled Salmon", "Served with lemon butter sauce and seasonal vegetables", "22.00"),
        ("Ribeye Steak", "12 oz prime cut with garlic mashed potatoes", "28.00"),
        ("Vegetable Risotto", "Creamy Arborio rice with wild mushrooms", "18.00"),
    ]),
    ("Desserts", [
        ("Tiramisu", "Classic Italian dessert with mascarpone", "7.50"),
        ("Cheesecake", "Creamy cheesecake with berry compote", "7.00"),
    ]),
    ("Beverages", [
        ("Red Wine (Glass)", "A selection of Italian reds", "10.00"),
        ("White Wine (Glass)", "Crisp and refreshing", "9.00"),
        ("Craft Beer", "Local artisan brews", "6.00"),
        ("Espresso", "Strong and aromatic", "3.00"),
    ]),
]


def seed_menu_if_empty() -> bool:
    if db.session.execute(db.select(MenuCategory.id).limit(1)).first():
        return False
    for c_pos, (cat_name, items) in enumerate(SEED_MENU, start=1):
        category = MenuCategory(name=cat_name, position=c_pos)
        category.items = [
            MenuItem(name=n, description=d, price=p, position=i) for i, (n, d, p) in enumerate(items, start=1)
        ]
        db.session.add(category)
    db.session.commit()
    return True
