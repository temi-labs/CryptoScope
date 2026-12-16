
// ======================================
// CRYPTOSCOPE - WATCHLIST PAGE
// Shared watchlist using database API
// ======================================

let savedCoinIds = new Set();

// Live coin information from CoinGecko API
const watchlistCoins = (window.watchlistCoinsData || []).map(coin => ({
    id: coin.id,
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    image: coin.image,
    price: coin.current_price ?? 0,
    change24h: coin.price_change_percentage_24h ?? 0,
    marketCap: coin.market_cap ?? 0,
    volume: coin.total_volume ?? 0
}));
// ======================================
// FORMATTERS
// ======================================

function formatPrice(price) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: price < 1 ? 4 : 2
    }).format(price);
}

function formatCompact(value) {
    return new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 2
    }).format(value);
}

// ======================================
// RENDER WATCHLIST
// ======================================

function renderWatchlist(searchTerm = "") {
    const tableBody = document.getElementById("watchlist-table-body");
    const emptyState = document.getElementById("watchlist-empty");
    const countElement = document.getElementById("watchlist-count");
    const totalElement = document.getElementById("watchlist-total");

    if (!tableBody || !emptyState) return;

    const savedCoins = [...savedCoinIds]
    .map(coinId => watchlistCoins.find(
        coin => coin.id === coinId
    ))
    .filter(Boolean);

    const filteredCoins = savedCoins.filter(coin =>
        coin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        coin.symbol.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Update saved coin count
    countElement.textContent = savedCoins.length;
    totalElement.textContent =
        `${savedCoins.length} ${savedCoins.length === 1 ? "asset" : "assets"}`;

    // Empty state
    if (savedCoins.length === 0) {
        tableBody.innerHTML = "";
        emptyState.hidden = false;

        updateWatchlistStats([]);
        return;
    }

    emptyState.hidden = true;

    // No search results
    if (filteredCoins.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="watchlist-no-results">
                    No saved coins match your search.
                </td>
            </tr>
        `;

        updateWatchlistStats(savedCoins);
        return;
    }

    tableBody.innerHTML = filteredCoins.map(coin => `
        <tr>
            <td>
                <div class="watchlist-coin">
                    <div class="watchlist-coin-icon">
                        <img src="${coin.image}" alt="${coin.name}" loading="lazy">
                    </div>

                    <div>
                        <strong>${coin.name}</strong>
                        <span>${coin.symbol}</span>
                    </div>
                </div>
            </td>

            <td class="watchlist-price">
                ${formatPrice(coin.price)}
            </td>

            <td>
                <span class="watchlist-change ${coin.change24h >= 0 ? "positive" : "negative"}">
                    ${coin.change24h > 0 ? "+" : ""}${coin.change24h.toFixed(2)}%
                </span>
            </td>

            <td>$${formatCompact(coin.marketCap)}</td>

            <td>$${formatCompact(coin.volume)}</td>

            <td>
                <button
                    class="watchlist-remove"
                    data-coin-id="${coin.id}"
                    aria-label="Remove ${coin.name} from watchlist"
                    title="Remove from watchlist">
                    <i data-lucide="star"></i>
                </button>
            </td>
        </tr>
    `).join("");

    updateWatchlistStats(savedCoins);

    if (window.lucide) {
        lucide.createIcons();
    }
}

// ======================================
// WATCHLIST STATISTICS
// ======================================

function updateWatchlistStats(coins) {
    const topPerformerElement =
        document.getElementById("watchlist-top-performer");

    const averageChangeElement =
        document.getElementById("watchlist-average-change");

    if (coins.length === 0) {
        topPerformerElement.textContent = "--";
        averageChangeElement.textContent = "--";
        return;
    }

    const topPerformer = [...coins].sort(
        (a, b) => b.change24h - a.change24h
    )[0];

    const averageChange = coins.reduce(
        (total, coin) => total + coin.change24h,
        0
    ) / coins.length;

    topPerformerElement.textContent = topPerformer.symbol;

    averageChangeElement.textContent =
        `${averageChange > 0 ? "+" : ""}${averageChange.toFixed(2)}%`;

    averageChangeElement.className =
        averageChange >= 0 ? "positive" : "negative";
}

// ======================================
// REMOVE SAVED COINS
// ======================================


// ======================================
// REMOVE SAVED COINS
// ======================================

document.getElementById("watchlist-table-body")
    ?.addEventListener("click", async function (event) {

        const removeButton = event.target.closest(".watchlist-remove");

        if (!removeButton) return;

        const coinId = removeButton.dataset.coinId;

        removeButton.disabled = true;

        try {
            await window.CryptoScopeWatchlist.removeFromWatchlist(coinId);

            savedCoinIds.delete(coinId);

            renderWatchlist(
                document.getElementById("watchlist-search").value
            );

        } catch (error) {
            console.error("Could not remove coin:", error);
            removeButton.disabled = false;
        }
    });


// ======================================
// SEARCH WATCHLIST
// ======================================

document.getElementById("watchlist-search")
    ?.addEventListener("input", function () {
        renderWatchlist(this.value.trim());
    });

// ======================================
// INITIAL RENDER
// ======================================

document.addEventListener("DOMContentLoaded", async function () {
    try {
        const savedCoins = await window.CryptoScopeWatchlist.getWatchlist();

        savedCoinIds = new Set(savedCoins);

    } catch (error) {
        console.error("Could not load watchlist:", error);
    }

    renderWatchlist();
});