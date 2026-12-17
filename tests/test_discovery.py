
from app.database import db
from app.models import Coin
from app.services import discovery
import pytest


def test_initial_coin_baseline(app, monkeypatch):
    mock_coins = [
        {
            "id": "bitcoin",
            "name": "Bitcoin",
            "symbol": "btc"
        },
        {
            "id": "ethereum",
            "name": "Ethereum",
            "symbol": "eth"
        }
    ]

    monkeypatch.setattr(
        discovery,
        "get_all_coins",
        lambda: mock_coins
    )

    with app.app_context():
        result = discovery.sync_coin_discoveries()

        assert result == 0

        saved_coins = Coin.query.order_by(Coin.coin_id).all()

        assert len(saved_coins) == 2
        assert saved_coins[0].coin_id == "bitcoin"
        assert saved_coins[1].coin_id == "ethereum"

        assert all(coin.is_new is False for coin in saved_coins)



def test_new_coin_discovery(app, monkeypatch):
    mock_coins = [
        {
            "id": "bitcoin",
            "name": "Bitcoin",
            "symbol": "btc"
        },
        {
            "id": "ethereum",
            "name": "Ethereum",
            "symbol": "eth"
        },
        {
            "id": "solana",
            "name": "Solana",
            "symbol": "sol"
        }
    ]

    monkeypatch.setattr(
        discovery,
        "get_all_coins",
        lambda: mock_coins
    )

    with app.app_context():
        db.session.add_all([
            Coin(
                coin_id="bitcoin",
                name="Bitcoin",
                symbol="btc"
            ),
            Coin(
                coin_id="ethereum",
                name="Ethereum",
                symbol="eth"
            )
        ])
        db.session.commit()

        result = discovery.sync_coin_discoveries()

        assert result == 1

        solana = Coin.query.filter_by(
            coin_id="solana"
        ).first()

        assert solana is not None
        assert solana.name == "Solana"
        assert solana.is_new is True


def test_discovery_does_not_create_duplicates(app, monkeypatch):
    mock_coins = [
        {
            "id": "bitcoin",
            "name": "Bitcoin",
            "symbol": "btc"
        },
        {
            "id": "ethereum",
            "name": "Ethereum",
            "symbol": "eth"
        }
    ]

    monkeypatch.setattr(
        discovery,
        "get_all_coins",
        lambda: mock_coins
    )

    with app.app_context():
        db.session.add(Coin(
            coin_id="bitcoin",
            name="Bitcoin",
            symbol="btc"
        ))
        db.session.commit()

        first_result = discovery.sync_coin_discoveries()
        second_result = discovery.sync_coin_discoveries()

        assert first_result == 1
        assert second_result == 0

        assert Coin.query.filter_by(
            coin_id="ethereum"
        ).count() == 1



def test_discovery_rejects_empty_api_response(app, monkeypatch):
    monkeypatch.setattr(
        discovery,
        "get_all_coins",
        lambda: []
    )

    with app.app_context():
        with pytest.raises(
            ValueError,
            match="CoinGecko returned an empty or invalid coin list."
        ):
            discovery.sync_coin_discoveries()



def test_discovery_rejects_invalid_api_response(app, monkeypatch):
    monkeypatch.setattr(
        discovery,
        "get_all_coins",
        lambda: {"error": "API unavailable"}
    )

    with app.app_context():
        with pytest.raises(
            ValueError,
            match="CoinGecko returned an empty or invalid coin list."
        ):
            discovery.sync_coin_discoveries()


def test_discovery_skips_malformed_coin_records(app, monkeypatch):
    mock_coins = [
        {
            "id": "bitcoin",
            "name": "Bitcoin",
            "symbol": "btc"
        },
        {
            "id": "",
            "name": "Invalid Coin",
            "symbol": "bad"
        },
        {
            "id": "ethereum",
            "name": "Ethereum"
        },
        "not a dictionary",
        {
            "id": "x" * 101,
            "name": "Too Long",
            "symbol": "long"
        }
    ]

    monkeypatch.setattr(
        discovery,
        "get_all_coins",
        lambda: mock_coins
    )

    with app.app_context():
        result = discovery.sync_coin_discoveries()

        assert result == 0

        saved_coins = Coin.query.all()

        assert len(saved_coins) == 1
        assert saved_coins[0].coin_id == "bitcoin"
        assert saved_coins[0].is_new is False


def test_get_recent_discoveries_respects_limit(app):
    with app.app_context():
        coins = [
            Coin(
                coin_id=f"coin-{i}",
                name=f"Coin {i}",
                symbol=f"c{i}",
                is_new=True
            )
            for i in range(5)
        ]

        db.session.add_all(coins)
        db.session.commit()

        recent_coins = discovery.get_recent_discoveries(limit=3)

        assert len(recent_coins) == 3
        assert all(coin.is_new is True for coin in recent_coins)
