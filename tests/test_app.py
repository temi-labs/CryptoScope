
from sqlalchemy import inspect
from app.models import User
from app.models import Watchlist

import pytest
from sqlalchemy.exc import IntegrityError

from app import create_app
from app.database import db


def test_app_creation():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "WTF_CSRF_ENABLED": False
    })

    assert app is not None
    assert app.config["TESTING"] is True


def test_database_tables_created(app):
    table_names = inspect(db.engine).get_table_names()

    assert "users" in table_names
    assert "coins" in table_names
    assert "watchlists" in table_names

def test_user_password_hashing(app):
    with app.app_context():
        user = User(
            username="testuser",
            email="test@example.com"
        )

        user.set_password("TestPassword123")

        assert user.password_hash != "TestPassword123"
        assert user.check_password("TestPassword123") is True
        assert user.check_password("WrongPassword123") is False
        
def test_user_creation(app):
    with app.app_context():
        user = User(
            username="cryptouser",
            email="crypto@example.com"
        )

        user.set_password("SecurePassword123")

        db.session.add(user)
        db.session.commit()

        saved_user = db.session.get(User, user.id)

        assert saved_user is not None
        assert saved_user.username == "cryptouser"
        assert saved_user.email == "crypto@example.com"

def test_watchlist_creation(app):
    with app.app_context():
        user = User(
            username="watchuser",
            email="watch@example.com"
        )
        user.set_password("SecurePassword123")

        db.session.add(user)
        db.session.commit()

        watchlist_item = Watchlist(
            user_id=user.id,
            coin_id="bitcoin"
        )

        db.session.add(watchlist_item)
        db.session.commit()

        saved_item = db.session.get(Watchlist, watchlist_item.id)

        assert saved_item is not None
        assert saved_item.user_id == user.id
        assert saved_item.coin_id == "bitcoin"

def test_watchlist_unique_per_user(app):
    with app.app_context():
        user1 = User(
            username="userone",
            email="userone@example.com"
        )
        user1.set_password("Password123")

        user2 = User(
            username="usertwo",
            email="usertwo@example.com"
        )
        user2.set_password("Password123")

        db.session.add_all([user1, user2])
        db.session.commit()

        item1 = Watchlist(
            user_id=user1.id,
            coin_id="bitcoin"
        )

        item2 = Watchlist(
            user_id=user2.id,
            coin_id="bitcoin"
        )

        db.session.add_all([item1, item2])
        db.session.commit()

        assert item1.id is not None
        assert item2.id is not None

def test_watchlist_prevents_duplicate_coins(app):
    with app.app_context():
        user = User(
            username="duplicateuser",
            email="duplicate@example.com"
        )
        user.set_password("Password123")

        db.session.add(user)
        db.session.commit()

        first_item = Watchlist(
            user_id=user.id,
            coin_id="bitcoin"
        )

        db.session.add(first_item)
        db.session.commit()

        duplicate_item = Watchlist(
            user_id=user.id,
            coin_id="bitcoin"
        )

        db.session.add(duplicate_item)

        with pytest.raises(IntegrityError):
            db.session.commit()

        db.session.rollback()


def test_user_registration(client, app):
    response = client.post("/register", data={
        "username": "newuser",
        "email": "newuser@example.com",
        "password": "SecurePassword123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/login")

    with app.app_context():
        user = User.query.filter_by(
            email="newuser@example.com"
        ).first()

        assert user is not None
        assert user.username == "newuser"
        assert user.check_password("SecurePassword123")

def test_registration_rejects_missing_fields(client):
    response = client.post("/register", data={
        "username": "",
        "email": "newuser@example.com",
        "password": "SecurePassword123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/register")

def test_registration_rejects_duplicate_email(client, app):
    with app.app_context():
        user = User(
            username="existinguser",
            email="existing@example.com"
        )
        user.set_password("SecurePassword123")

        db.session.add(user)
        db.session.commit()

    response = client.post("/register", data={
        "username": "anotheruser",
        "email": "existing@example.com",
        "password": "AnotherPassword123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/register")

    with app.app_context():
        users = User.query.filter_by(
            email="existing@example.com"
        ).count()

        assert users == 1

def test_registration_rejects_duplicate_username(client, app):
    existing_user = User(
        username="CryptoUser",
        email="crypto@example.com"
    )
    existing_user.set_password("password123")

    with app.app_context():
        db.session.add(existing_user)
        db.session.commit()

    response = client.post("/register", data={
        "username": "cryptouser",
        "email": "another@example.com",
        "password": "password123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/register")

    with app.app_context():
        user_count = User.query.filter(
            db.func.lower(User.username) == "cryptouser"
        ).count()

        assert user_count == 1

def test_registration_rejects_invalid_email(client):
    response = client.post("/register", data={
        "username": "invalidemailuser",
        "email": "not-an-email",
        "password": "password123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/register")

def test_registration_rejects_short_password(client):
    response = client.post("/register", data={
        "username": "shortpassuser",
        "email": "shortpass@example.com",
        "password": "12345"
    })

    assert response.status_code == 302
    assert response.location.endswith("/register")

def test_login_with_username(client, app):
    user = User(
        username="loginuser",
        email="login@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()

    response = client.post("/login", data={
        "identifier": "loginuser",
        "password": "password123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/")

def test_login_with_email(client, app):
    user = User(
        username="emailuser",
        email="emailuser@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()

    response = client.post("/login", data={
        "identifier": "emailuser@example.com",
        "password": "password123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/")

def test_login_with_case_insensitive_username(client, app):
    user = User(
        username="CryptoUser",
        email="case@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()

    response = client.post("/login", data={
        "identifier": "cryptouser",
        "password": "password123"
    })

    assert response.status_code == 302
    assert response.location.endswith("/")

def test_login_rejects_wrong_password(client, app):
    user = User(
        username="wrongpassuser",
        email="wrongpass@example.com"
    )
    user.set_password("correctpassword")

    with app.app_context():
        db.session.add(user)
        db.session.commit()

    response = client.post("/login", data={
        "identifier": "wrongpassuser",
        "password": "incorrectpassword"
    })

    assert response.status_code == 302
    assert response.location.endswith("/login")

def test_login_rejects_missing_fields(client):
    response = client.post("/login", data={
        "identifier": "",
        "password": ""
    })

    assert response.status_code == 302
    assert response.location.endswith("/login")

def test_user_logout(client, app):
    user = User(
        username="logoutuser",
        email="logout@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()
        user_id = user.id

    client.post("/login", data={
        "identifier": "logoutuser",
        "password": "password123"
    })

    response = client.post("/logout")

    assert response.status_code == 302
    assert response.location.endswith("/login")

    with client:
        client.get("/")

        from flask_login import current_user
        assert not current_user.is_authenticated

def test_unauthenticated_user_cannot_logout(client):
    response = client.post("/logout")

    assert response.status_code == 302
    assert "/login" in response.location

def test_get_watchlist(client, app):
    user = User(
        username="watchlistuser",
        email="watchlist@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()

        saved_coin = Watchlist(
            user_id=user.id,
            coin_id="bitcoin"
        )

        db.session.add(saved_coin)
        db.session.commit()

    client.post("/login", data={
        "identifier": "watchlistuser",
        "password": "password123"
    })

    response = client.get("/api/watchlist")

    assert response.status_code == 200

    data = response.get_json()

    assert len(data["watchlist"]) == 1
    assert data["watchlist"][0]["coin_id"] == "bitcoin"
    assert "created_at" in data["watchlist"][0]

def test_add_coin_to_watchlist(client, app):
    user = User(
        username="addcoinuser",
        email="addcoin@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()
        user_id = user.id

    client.post("/login", data={
        "identifier": "addcoinuser",
        "password": "password123"
    })

    response = client.post(
        "/api/watchlist",
        json={"coin_id": "ethereum"}
    )

    assert response.status_code == 201

    data = response.get_json()

    assert data["coin_id"] == "ethereum"
    assert data["message"] == "Coin added to your watchlist."

    with app.app_context():
        saved_coin = Watchlist.query.filter_by(
            user_id=user_id,
            coin_id="ethereum"
        ).first()

        assert saved_coin is not None


def test_add_duplicate_coin_to_watchlist(client, app):
    user = User(
        username="duplicateuser",
        email="duplicate@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()
        user_id = user.id

    client.post("/login", data={
        "identifier": "duplicateuser",
        "password": "password123"
    })

    first_response = client.post(
        "/api/watchlist",
        json={"coin_id": "bitcoin"}
    )

    second_response = client.post(
        "/api/watchlist",
        json={"coin_id": "bitcoin"}
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 200

    data = second_response.get_json()

    assert data["message"] == "Coin is already in your watchlist."

    with app.app_context():
        coin_count = Watchlist.query.filter_by(
            user_id=user_id,
            coin_id="bitcoin"
        ).count()

        assert coin_count == 1


def test_add_coin_rejects_invalid_coin_ids(client, app):
    user = User(
        username="invalidcoinuser",
        email="invalidcoin@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()

    client.post("/login", data={
        "identifier": "invalidcoinuser",
        "password": "password123"
    })

    invalid_coin_ids = [
        {},
        {"coin_id": ""},
        {"coin_id": "   "},
        {"coin_id": 123},
        {"coin_id": None},
        {"coin_id": "a" * 101}
    ]

    for payload in invalid_coin_ids:
        response = client.post(
            "/api/watchlist",
            json=payload
        )

        assert response.status_code == 400


def test_remove_coin_from_watchlist(client, app):
    user = User(
        username="removeuser",
        email="remove@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()
        user_id = user.id

        coin = Watchlist(
            user_id=user_id,
            coin_id="bitcoin"
        )
        db.session.add(coin)
        db.session.commit()

    client.post("/login", data={
        "identifier": "removeuser",
        "password": "password123"
    })

    response = client.delete("/api/watchlist/bitcoin")

    assert response.status_code == 200

    data = response.get_json()

    assert data["message"] == "Coin removed from your watchlist."
    assert data["coin_id"] == "bitcoin"

    with app.app_context():
        saved_coin = Watchlist.query.filter_by(
            user_id=user_id,
            coin_id="bitcoin"
        ).first()

        assert saved_coin is None


def test_remove_coin_not_in_watchlist(client, app):
    user = User(
        username="missingcoinuser",
        email="missingcoin@example.com"
    )
    user.set_password("password123")

    with app.app_context():
        db.session.add(user)
        db.session.commit()

    client.post("/login", data={
        "identifier": "missingcoinuser",
        "password": "password123"
    })

    response = client.delete("/api/watchlist/bitcoin")

    assert response.status_code == 404

    data = response.get_json()

    assert data["error"] == "Coin not found in your watchlist."


def test_watchlist_user_isolation(client, app):
    user_a = User(
        username="useralpha",
        email="alpha@example.com"
    )
    user_a.set_password("password123")

    user_b = User(
        username="userbeta",
        email="beta@example.com"
    )
    user_b.set_password("password123")

    with app.app_context():
        db.session.add_all([user_a, user_b])
        db.session.commit()

        user_a_id = user_a.id

        db.session.add(Watchlist(
            user_id=user_a_id,
            coin_id="bitcoin"
        ))
        db.session.commit()

    # Log in as User B
    client.post("/login", data={
        "identifier": "userbeta",
        "password": "password123"
    })

    # User B should not see User A's Bitcoin
    response = client.get("/api/watchlist")

    assert response.status_code == 200
    assert response.get_json()["watchlist"] == []

    # User B should not be able to delete User A's Bitcoin
    response = client.delete("/api/watchlist/bitcoin")

    assert response.status_code == 404

    # Confirm User A's Bitcoin still exists
    with app.app_context():
        saved_coin = Watchlist.query.filter_by(
            user_id=user_a_id,
            coin_id="bitcoin"
        ).first()

        assert saved_coin is not None
