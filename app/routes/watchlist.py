from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user

from app.database import db
from app.models import Watchlist


watchlist_api = Blueprint("watchlist_api", __name__)
@watchlist_api.route("/api/watchlist", methods=["GET"])
@login_required
def get_watchlist():
    saved_coins = Watchlist.query.filter_by(
        user_id=current_user.id
    ).order_by(Watchlist.created_at.desc()).all()

    return jsonify({
        "watchlist": [
            {
                "coin_id": coin.coin_id,
                "created_at": coin.created_at.isoformat()
            }
            for coin in saved_coins
        ]
    })

@watchlist_api.route("/api/watchlist", methods=["POST"])
@login_required
def add_to_watchlist():
    data = request.get_json(silent=True) or {}

    coin_id = data.get("coin_id")

    if not isinstance(coin_id, str) or not coin_id.strip():
        return jsonify({"error": "A valid coin ID is required."}), 400

    coin_id = coin_id.strip().lower()

    if len(coin_id) > 100:
        return jsonify({"error": "Coin ID is too long."}), 400

    existing_coin = Watchlist.query.filter_by(
        user_id=current_user.id,
        coin_id=coin_id
    ).first()

    if existing_coin:
        return jsonify({
            "message": "Coin is already in your watchlist.",
            "coin_id": coin_id
        }), 200

    saved_coin = Watchlist(
        user_id=current_user.id,
        coin_id=coin_id
    )

    db.session.add(saved_coin)
    db.session.commit()

    return jsonify({
        "message": "Coin added to your watchlist.",
        "coin_id": coin_id
    }), 201

@watchlist_api.route("/api/watchlist/<string:coin_id>", methods=["DELETE"])
@login_required
def remove_from_watchlist(coin_id):
    coin = Watchlist.query.filter_by(
        user_id=current_user.id,
        coin_id=coin_id
    ).first()

    if not coin:
        return jsonify({
            "error": "Coin not found in your watchlist."
        }), 404

    db.session.delete(coin)
    db.session.commit()

    return jsonify({
        "message": "Coin removed from your watchlist.",
        "coin_id": coin_id
    }), 200




































