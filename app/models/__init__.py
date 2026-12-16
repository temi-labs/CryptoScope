
from datetime import datetime, timezone

from app.database import db

from sqlalchemy import Boolean, UniqueConstraint
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash


class Coin(db.Model):
    __tablename__ = "coins"

    id = db.Column(db.Integer, primary_key=True)

    coin_id = db.Column(db.String(100), unique=True, nullable=False)

    name = db.Column(db.String(150), nullable=False)

    symbol = db.Column(db.String(30), nullable=False)

    first_seen = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
    
    is_new = db.Column(
        Boolean,
        default=False,
        nullable=False
    )
    
    
class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    username = db.Column(
        db.String(80),
        unique=True,
        nullable=False
    )

    email = db.Column(
        db.String(120),
        unique=True,
        nullable=False
    )

    password_hash = db.Column(
        db.String(256),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
        
class Watchlist(db.Model):
    __tablename__ = "watchlists"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "coin_id",
            name="unique_user_coin"
        ),
    )

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    coin_id = db.Column(
        db.String(100),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    user = db.relationship("User", backref="watchlist")