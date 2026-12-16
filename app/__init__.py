
from flask import Flask

from app.database import db
from app.extensions import cache, login_manager, csrf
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


def create_app():
    app = Flask(
    __name__,
    template_folder="../templates",
    static_folder="../static"
    )

    app.config.from_object("config.Config")

    db.init_app(app)
    cache.init_app(app)
    login_manager.init_app(app)
    csrf.init_app(app)

    login_manager.login_view = "auth.login"
    login_manager.login_message = "Please log in to access this page."
    login_manager.login_message_category = "info"

    from app.models import Coin

    with app.app_context():
        db.create_all()

    app.register_blueprint(pages)
    app.register_blueprint(auth)
    app.register_blueprint(watchlist_api)

    return app
