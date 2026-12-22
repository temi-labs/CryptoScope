
from flask import Blueprint, render_template, jsonify, request, g, Response, url_for
from flask_login import login_required

pages = Blueprint("pages", __name__)


@pages.route("/")
def dashboard():
    g.coingecko_stale_data = False
    from app.services.coingecko import (
        get_market_coins,
        get_trending_coins,
        get_trending_market_data,
        get_global_market_data,
        get_coin_categories
    )
    
    from app.services.discovery import get_recent_discoveries

    # Fetch the main dashboard market data
    try:
        dashboard_coins = get_market_coins(per_page=100)
        api_error = None

    except (RuntimeError, ValueError) as error:
        dashboard_coins = []
        api_error = str(error)
        
    # Fetch global cryptocurrency market statistics
    try:
        global_data = get_global_market_data().get("data", {})
        global_api_error = None

    except (RuntimeError, ValueError) as error:
        global_data = {}
        global_api_error = str(error)    
    
    # Fetch cryptocurrency market categories
    try:
        dashboard_categories = get_coin_categories()
        categories_api_error = None

    except (RuntimeError, ValueError) as error:
        dashboard_categories = []
        categories_api_error = str(error)    

    # Fetch CoinGecko's actual trending coins
    try:
        trending_data = get_trending_coins()

        trending_items = [
            coin["item"]
            for coin in trending_data.get("coins", [])
        ]

        coin_ids = [
            coin["id"]
            for coin in trending_items
        ]

        market_data = get_trending_market_data(coin_ids)

        market_lookup = {
            coin["id"]: coin
            for coin in market_data
        }

        dashboard_trending = []

        for rank, item in enumerate(trending_items, start=1):
            market = market_lookup.get(item["id"])

            if not market:
                continue

            dashboard_trending.append({
                "id": item["id"],
                "name": item["name"],
                "symbol": item["symbol"].upper(),
                "image": item.get("large") or item.get("small"),
                "price": market.get("current_price") or 0,
                "change": market.get("price_change_percentage_24h") or 0,
                "rank": rank
            })

        trending_api_error = None

    except (RuntimeError, ValueError, KeyError) as error:
        dashboard_trending = []
        trending_api_error = str(error)
        
    # Fetch recently discovered coins
    recent_coins = get_recent_discoveries(limit=5) 
    
    recent_coins_data = [
        {
            "id": coin.coin_id,
            "name": coin.name,
            "symbol": coin.symbol.upper()
        }
        for coin in recent_coins
    ]  

    return render_template(
        "dashboard.html",
        dashboard_coins=dashboard_coins,
        api_error=api_error,
        using_stale_data=g.coingecko_stale_data,
        dashboard_trending=dashboard_trending,
        trending_api_error=trending_api_error,
        global_data=global_data,
        global_api_error=global_api_error,
        dashboard_categories=dashboard_categories,
        categories_api_error=categories_api_error,
        recent_coins=recent_coins,
        recent_coins_data=recent_coins_data
    )
    
    

@pages.route("/api/bitcoin-market-chart")
def bitcoin_market_chart():
    from app.services.coingecko import get_coin_market_chart

    days = request.args.get("days", "7")

    if days not in ["1", "7", "14", "30"]:
        return jsonify({"error": "Invalid chart range."}), 400

    try:
        chart_data = get_coin_market_chart(
            coin_id="bitcoin",
            days=days
        )

        return jsonify({
            "prices": chart_data.get("prices", [])
        })

    except (RuntimeError, ValueError) as error:
        return jsonify({"error": str(error)}), 502


@pages.route("/api/compare-market-chart")
def compare_market_chart():
    from app.services.coingecko import get_coin_market_chart

    coin_one = request.args.get("coin_one", "")
    coin_two = request.args.get("coin_two", "")
    days = request.args.get("days", "7")

    # Validate the requested coin IDs
    valid_coin_ids = all(
        coin_id
        and coin_id.isascii()
        and coin_id.replace("-", "").isalnum()
        for coin_id in [coin_one, coin_two]
    )

    if not valid_coin_ids:
        return jsonify({"error": "Invalid coin IDs."}), 400

    if coin_one == coin_two:
        return jsonify({"error": "Select two different coins."}), 400

    if days not in ["1", "7", "14", "30"]:
        return jsonify({"error": "Invalid chart range."}), 400

    try:
        coin_one_data = get_coin_market_chart(
            coin_id=coin_one,
            days=days
        )

        coin_two_data = get_coin_market_chart(
            coin_id=coin_two,
            days=days
        )

        return jsonify({
            "coin_one_prices": coin_one_data.get("prices", []),
            "coin_two_prices": coin_two_data.get("prices", [])
        })

    except (RuntimeError, ValueError) as error:
        return jsonify({"error": str(error)}), 502
    

@pages.route("/markets")
def markets():
    from app.services.coingecko import (
        get_market_coins,
        get_global_market_data
    )

    try:
        market_coins = get_market_coins(per_page=100)
        api_error = None

    except (RuntimeError, ValueError) as error:
        market_coins = []
        api_error = str(error)

    try:
        global_data = get_global_market_data().get("data", {})
        global_api_error = None

    except (RuntimeError, ValueError) as error:
        global_data = {}
        global_api_error = str(error)

    return render_template(
        "markets.html",
        market_coins=market_coins,
        api_error=api_error,
        global_data=global_data,
        global_api_error=global_api_error
    )


@pages.route("/trending")
def trending():
    from app.services.coingecko import (
        get_trending_coins,
        get_trending_market_data
    )

    try:
        trending_data = get_trending_coins()

        trending_items = [
            coin["item"]
            for coin in trending_data.get("coins", [])
        ]

        coin_ids = [
            coin["id"]
            for coin in trending_items
        ]

        market_data = get_trending_market_data(coin_ids)

        market_lookup = {
            coin["id"]: coin
            for coin in market_data
        }

        trending_coins = []

        for rank, item in enumerate(trending_items, start=1):
            market = market_lookup.get(item["id"])

            if not market:
                continue

            trending_coins.append({
                "id": item["id"],
                "name": item["name"],
                "symbol": item["symbol"].upper(),
                "image": item.get("large") or item.get("small"),
                "price": market.get("current_price") or 0,
                "change24h": market.get("price_change_percentage_24h") or 0,
                "change7d": market.get("price_change_percentage_7d_in_currency") or 0,
                "change30d": market.get("price_change_percentage_30d_in_currency") or 0,
                "rank": rank,
                "volume": market.get("total_volume") or 0,
                "marketCap": market.get("market_cap") or 0
            })

        api_error = None

    except (RuntimeError, ValueError) as error:
        trending_coins = []
        api_error = str(error)

    return render_template(
        "trending.html",
        trending_coins=trending_coins,
        api_error=api_error
    )


@pages.route("/compare")
def compare():
    from app.services.coingecko import get_market_coins

    try:
        compare_coins = get_market_coins(per_page=100)
        api_error = None

    except (RuntimeError, ValueError) as error:
        compare_coins = []
        api_error = str(error)

    return render_template(
        "compare.html",
        compare_coins=compare_coins,
        api_error=api_error
    )


@pages.route("/categories")
def categories():
    from app.services.coingecko import get_coin_categories

    try:
        categories_data = get_coin_categories()
        api_error = None

    except (RuntimeError, ValueError) as error:
        categories_data = []
        api_error = str(error)

    return render_template(
        "categories.html",
        categories_data=categories_data,
        api_error=api_error
    )



@pages.route("/watchlist")
@login_required
def watchlist():
    from app.services.coingecko import get_trending_market_data
    from app.models import Watchlist
    from flask_login import current_user

    try:
        saved_coins = Watchlist.query.filter_by(
        user_id=current_user.id
        ).order_by(Watchlist.created_at.desc()).all()

        coin_ids = [coin.coin_id for coin in saved_coins]

        watchlist_coins = get_trending_market_data(coin_ids)

        api_error = None

    except (RuntimeError, ValueError) as error:
        watchlist_coins = []
        api_error = str(error)

    return render_template(
        "watchlist.html",
        watchlist_coins=watchlist_coins,
        api_error=api_error
    )

@pages.route("/robots.txt")
def robots_txt():
    content = f"""User-agent: *
Allow: /
Disallow: /watchlist
Disallow: /login
Disallow: /register

Sitemap: {url_for('pages.sitemap_xml', _external=True)}
"""
    return Response(content, mimetype="text/plain")


@pages.route("/sitemap.xml")
def sitemap_xml():
    public_pages = [
        "pages.dashboard",
        "pages.markets",
        "pages.trending",
        "pages.compare",
        "pages.categories",
    ]

    urls = "".join(
        f"<url><loc>{url_for(endpoint, _external=True)}</loc></url>"
        for endpoint in public_pages
    )

    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f"{urls}</urlset>"
    )

    return Response(xml, mimetype="application/xml")