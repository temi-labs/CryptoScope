from app.database import db
from app.models import Coin
from app.services.coingecko import get_all_coins

def sync_coin_discoveries():

    coins = get_all_coins()
    if not isinstance(coins, list) or not coins:
        raise ValueError("CoinGecko returned an empty or invalid coin list.")

    valid_coins = []

    for coin in coins:
        if not isinstance(coin, dict):
            continue

        if not all(
            isinstance(coin.get(field), str) and coin[field].strip()
            for field in ("id", "name", "symbol")
        ):
            continue

        if (
            len(coin["id"]) > 100
            or len(coin["name"]) > 150
            or len(coin["symbol"]) > 50
        ):
            continue

        valid_coins.append(coin)

    if not valid_coins:
        raise ValueError("CoinGecko returned no valid coin records.")

    coins = valid_coins

    existing_ids = {
        coin_id
        for (coin_id,) in db.session.query(Coin.coin_id).all()
    }

    # First sync: establish the baseline
    if not existing_ids:

        baseline_coins = [
            Coin(
                coin_id=coin["id"],
                name=coin["name"],
                symbol=coin["symbol"]
            )
            for coin in coins
        ]

        db.session.add_all(baseline_coins)
        db.session.commit()

        print(f"Initial baseline saved: {len(baseline_coins)} coins.")

        return 0

    # Find coins not previously recorded
    new_coins = [
        coin for coin in coins
        if coin["id"] not in existing_ids
    ]

    if new_coins:

        discovered_coins = [
            Coin(
                coin_id=coin["id"],
                name=coin["name"],
                symbol=coin["symbol"],
                is_new=True
            )
            for coin in new_coins
        ]

        db.session.add_all(discovered_coins)
        db.session.commit()

    return len(new_coins)

def get_recent_discoveries(limit=5):

    return Coin.query.filter_by(
        is_new=True
    ).order_by(
        Coin.first_seen.desc()
    ).limit(limit).all()