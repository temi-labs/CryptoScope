from flask import Flask, jsonify, redirect, request, url_for

from app.database import db
from app.extensions import cache, login_manager, csrf, migrate
from app.routes.pages import pages
from app.routes.auth import auth
from app.routes.watchlist import watchlist_api


@login_manager.user_loader
def load_user(user_id):
    from app.models import User

    try:
        return db.session.get(User, int(user_id))
    except (TypeError, ValueError):
        return None


def create_app(test_config=None):
    app = Flask(
    __name__,
    template_folder="../templates",
    static_folder="../static"
    )

    app.config.from_object("config.Config")

    if test_config is not None:
        app.config.from_mapping(test_config)

    db.init_app(app)
    migrate.init_app(app, db)
    cache.init_app(app)
    login_manager.init_app(app)
    csrf.init_app(app)

    login_manager.login_view = "auth.login"
    login_manager.login_message = "Please log in to access this page."
    login_manager.login_message_category = "info"
    
    @login_manager.unauthorized_handler
    def handle_unauthorized():
        if request.path.startswith("/api/"):
            return jsonify({
                "error": "Authentication required. Please log in."
            }), 401

        return redirect(url_for("auth.login", next=request.full_path))

    from app.models import Coin

    #with app.app_context():
    #    db.create_all()
    @app.get("/healthz")
    def health_check():
        return jsonify({"status": "ok"}), 200

    app.register_blueprint(pages)
    app.register_blueprint(auth)
    app.register_blueprint(watchlist_api)

    return app
