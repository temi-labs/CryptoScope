// ======================================
// CRYPTOSCOPE - WATCHLIST API
// Shared database communication
// ======================================

const csrfToken = document.querySelector(
    'meta[name="csrf-token"]'
)?.content;


// ======================================
// API REQUEST HELPER
// ======================================

async function watchlistRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        credentials: "same-origin",
        headers: {
            ...(options.headers || {}),
            ...(csrfToken ? { "X-CSRFToken": csrfToken } : {})
        }
    });

    // Redirect unauthenticated visitors to login
    if (response.redirected) {
        window.location.href = response.url;
        return null;
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Watchlist request failed.");
    }

    return data;
}


// ======================================
// GET SAVED COINS
// ======================================

async function getWatchlist() {
    const data = await watchlistRequest("/api/watchlist");

    return data ? data.watchlist.map(coin => coin.coin_id) : [];
}


// ======================================
// ADD A COIN
// ======================================

async function addToWatchlist(coinId) {
    return await watchlistRequest("/api/watchlist", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            coin_id: coinId
        })
    });
}


// ======================================
// REMOVE A COIN
// ======================================

async function removeFromWatchlist(coinId) {
    return await watchlistRequest(
        `/api/watchlist/${encodeURIComponent(coinId)}`,
        {
            method: "DELETE"
        }
    );
}


// ======================================
// SHARED PUBLIC INTERFACE
// ======================================

window.CryptoScopeWatchlist = {
    getWatchlist,
    addToWatchlist,
    removeFromWatchlist
};