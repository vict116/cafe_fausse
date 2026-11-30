import logging
import os

import click
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.exceptions import HTTPException

db = SQLAlchemy()

DEFAULT_DB_URL = "postgresql+psycopg2://postgres:postgres@localhost:5432/cafe_fausse"


def create_app(config=None):
    load_dotenv()
    app = Flask(__name__)
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", DEFAULT_DB_URL)
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True}
    app.config["ADMIN_PASSWORD"] = os.getenv("ADMIN_PASSWORD")
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY") or "dev-only-secret-change-me"
    if not os.getenv("SECRET_KEY"):
        logging.getLogger(__name__).warning("SECRET_KEY is not set; using an insecure development key.")
    if config:
        app.config.update(config)

    db.init_app(app)
    origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
    CORS(app, resources={r"/api/*": {"origins": origins}})

    from . import models  # noqa: F401  (registers tables)
    from .routes import api
    from .routes_admin import admin

    app.register_blueprint(api, url_prefix="/api")
    app.register_blueprint(admin, url_prefix="/api/admin")
    register_error_handlers(app)
    register_cli(app)
    return app


def register_error_handlers(app):
    @app.errorhandler(HTTPException)
    def http_error(err):
        return jsonify(error=err.description), err.code

    @app.errorhandler(Exception)
    def unexpected_error(err):
        logging.getLogger(__name__).exception("Unhandled error")
        db.session.rollback()
        return jsonify(error="Something went wrong on our end. Please try again in a moment."), 500


def register_cli(app):
    @app.cli.command("init-db")
    def init_db():
        """Create tables, the double-booking guard, and the starting menu."""
        from .models import install_overlap_guard

        db.session.execute(db.text("CREATE EXTENSION IF NOT EXISTS btree_gist"))
        db.session.commit()
        db.create_all()
        install_overlap_guard()
        from .seed import seed_menu_if_empty

        seeded = seed_menu_if_empty()
        click.echo("Database ready." + (" Menu seeded." if seeded else ""))
