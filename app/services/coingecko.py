import json
import requests
from flask import current_app, g
from app.extensions import cache

def get_cache_timeout(endpoint):

    if endpoint == "search/trending":
        return 300

    if endpoint == "coins/categories":
        return 1800

    if endpoint == "global":
        return 120

    if endpoint.endswith("/market_chart"):
        return 900

    if endpoint == "coins/list":
        return 86400

    return 120


def get_coingecko_data(endpoint, params=None):
    """
    Send a request to the CoinGecko Demo API.
    """

    api_key = current_app.config.get("COINGECKO_API_KEY")
    base_url = current_app.config.get("COINGECKO_BASE_URL")

    if not api_key:
        raise ValueError("CoinGecko API key is missing.")

    url = f"{base_url}/{endpoint.lstrip('/')}"
    
    cache_key = f"coingecko:{endpoint}:{json.dumps(params or {}, sort_keys=True)}"

    cached_data = cache.get(cache_key)

    if cached_data is not None:
        return cached_data

    stale_cache_key = f"{cache_key}:stale"
    stale_data = cache.get(stale_cache_key)
    
    headers = {
        "x-cg-demo-api-key": api_key
    }

    try:
        response = requests.get(
            url,
            headers=headers,
            params=params,
            timeout=15
        )

        response.raise_for_status()

        data = response.json()
        cache.set(
            cache_key,
            data,
            timeout=get_cache_timeout(endpoint)
        )
        
        cache.set(
            stale_cache_key,
            data,
            timeout=604800
        )
        
        return data
    
    except requests.exceptions.Timeout:
        if stale_data is not None:
            current_app.logger.warning(
                "CoinGecko request timed out. Using stale cached data for %s.",
                endpoint
            )
            g.coingecko_stale_data = True
            return stale_data

        raise RuntimeError("CoinGecko API request timed out.")

    except requests.exceptions.HTTPError as error:
        if stale_data is not None:
            current_app.logger.warning(
                "CoinGecko returned an HTTP error. Using stale cached data for %s.",
                endpoint
            )
            g.coingecko_stale_data = True
            return stale_data

        raise RuntimeError(
            f"CoinGecko API returned an HTTP error: {error}"
        )

    except requests.exceptions.RequestException as error:
        if stale_data is not None:
            current_app.logger.warning(
                "Unable to connect to CoinGecko. Using stale cached data for %s.",
                endpoint
            )
            g.coingecko_stale_data = True
            return stale_data

        raise RuntimeError(
            f"Unable to connect to CoinGecko: {error}"
        )
        
def get_market_coins(page=1, per_page=20, currency="usd"):

    return get_coingecko_data(
        "coins/markets",
        params={
            "vs_currency": currency,
            "order": "market_cap_desc",
            "per_page": per_page,
            "page": page,
            "sparkline": "false",
            "price_change_percentage": "24h"
        }
    )       
    
def get_coin_market_chart(coin_id="bitcoin", currency="usd", days=7):

    return get_coingecko_data(
        f"coins/{coin_id}/market_chart",
        params={
            "vs_currency": currency,
            "days": days
        }
    )    

def get_trending_coins():

    return get_coingecko_data("search/trending")

def get_trending_market_data(coin_ids, currency="usd"):

    if not coin_ids:
        return []

    return get_coingecko_data(
        "coins/markets",
        params={
            "vs_currency": currency,
            "ids": ",".join(coin_ids),
            "order": "market_cap_desc",
            "per_page": len(coin_ids),
            "page": 1,
            "sparkline": "false",
            "price_change_percentage": "24h,7d,30d"
        }
    ) 


def get_coin_categories():

    return get_coingecko_data(
        "coins/categories",
        params={
            "order": "market_cap_desc"
        }
    )    

def get_global_market_data():
    return get_coingecko_data("global") 


def get_all_coins():

    return get_coingecko_data(
        "coins/list",
        params={
            "include_platform": "false"
        }
    )
