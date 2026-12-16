// ======================================
// CRYPTOSCOPE - TRENDING PAGE
// Live data from CoinGecko API
// ======================================

const trendingCoins = (window.trendingCoinsData || []).map(coin => ({
    id: coin.id,
    name: coin.name,
    symbol: coin.symbol,
    image: coin.image,
    price: coin.price,
    change24h: coin.change24h,
    change7d: coin.change7d,
    change30d: coin.change30d,
    rank: coin.rank,
    volume: coin.volume,
    marketCap: coin.marketCap
}));

const trendingBody = document.getElementById("trending-table-body");

if (trendingBody) {

    const search = document.getElementById("trending-search");
    // const sortSelect = document.getElementById("trending-sort");
    const sortWrapper = document.querySelector(".trending-sort-dropdown");
    const sortTrigger = document.getElementById("trending-sort-trigger");
    const sortLabel = document.getElementById("trending-sort-label");
    const sortMenu = document.getElementById("trending-sort-menu");
    const sortOptions = document.querySelectorAll(".trending-sort-option");


    const resultCount = document.getElementById("trending-result-count");
    const periodButtons = document.querySelectorAll(".period-button");

    let selectedPeriod = "24h";
    let sortBy = "rank";

    let savedCoinIds = new Set();

    function formatPrice(value) {
        return "$" + value.toLocaleString("en-US", {
            minimumFractionDigits: value < 1 ? 2 : 2,
            maximumFractionDigits: value < 1 ? 4 : 2
        });
    }

    function formatCompact(value) {
        if (value >= 1e12) return "$" + (value / 1e12).toFixed(2) + "T";
        if (value >= 1e9) return "$" + (value / 1e9).toFixed(2) + "B";
        if (value >= 1e6) return "$" + (value / 1e6).toFixed(2) + "M";
        return "$" + value.toLocaleString("en-US");
    }

    function getChange(coin) {
        if (selectedPeriod === "7d") return coin.change7d;
        if (selectedPeriod === "30d") return coin.change30d;
        return coin.change24h;
    }

    function getVisibleCoins() {
        const query = search.value.trim().toLowerCase();

        return trendingCoins
            .filter(coin =>
                coin.name.toLowerCase().includes(query) ||
                coin.symbol.toLowerCase().includes(query)
            )
            .sort((a, b) => {
                if (sortBy === "change") return getChange(b) - getChange(a);
                if (sortBy === "rank") return a.rank - b.rank;
                return b[sortBy] - a[sortBy];
            });
    }

    function renderTrending() {
        const coins = getVisibleCoins();
        

        if (!coins.length) {
            const hasApiError = window.trendingApiError;

            trendingBody.innerHTML = `
                <tr>
                    <td colspan="7" class="trending-empty">
                        <strong>
                            ${hasApiError
                            ? "Unable to load trending cryptocurrencies"
                            : trendingCoins.length
                                ? "No matching cryptocurrencies"
                                : "No trending data available"}
                        </strong>
                        <span>
                            ${hasApiError
                            ? "CoinGecko API: " + hasApiError
                            : trendingCoins.length
                                ? "Try searching for another coin."
                                : "Please try again later."}
                        </span>
                    </td>
                </tr>
            `;
        } else {
            trendingBody.innerHTML = coins.map((coin, index) => {
                const change = getChange(coin);
                // console.log(coin.name, selectedPeriod, change);
                const isSaved = savedCoinIds.has(coin.id);

                return `
                    <tr class="trending-data-row">
                        <td>
                            <span class="trending-rank">
                                ${String(coin.rank).padStart(2, "0")}
                            </span>
                        </td>

                        <td>
                            <div class="asset-cell">
                                <img
                                    src="${coin.image}"
                                    alt="${coin.name}"
                                    class="market-coin-image"
                                    loading="lazy"
                                >
                                <span>
                                    ${coin.name}
                                    <small>${coin.symbol}</small>
                                </span>
                            </div>
                        </td>

                        <td class="market-number">${formatPrice(coin.price)}</td>

                        <td class="${change >= 0 ? "positive" : "negative"} market-number">
                            ${change >= 0 ? "+" : ""}${change.toFixed(2)}%
                        </td>

                        <td>
                            <div class="trending-score">
                                <strong>${coin.rank}</strong>
                            </div>
                        </td>

                        <td class="market-number">${formatCompact(coin.volume)}</td>

                        <td>
                            <button
                                class="watchlist-toggle ${isSaved ? "saved" : ""}"
                                data-coin-id="${coin.id}"
                                aria-label="${isSaved ? "Remove from" : "Add to"} watchlist"
                                title="${isSaved ? "Remove from watchlist" : "Add to watchlist"}">
                                ${isSaved ? "★" : "☆"}
                            </button>
                        </td>
                    </tr>
                `;
            }).join("");
        }

        resultCount.textContent =
            `${coins.length} trending ${coins.length === 1 ? "asset" : "assets"} · ${selectedPeriod.toUpperCase()} view`;

        renderHighlights();
        renderMovers();
        renderMarketInsights();
    }
    function renderMarketInsights() {
        const title = document.getElementById("market-momentum-title");
        const description = document.getElementById("market-momentum-description");

        const totalElement = document.getElementById("trending-total");
        const gainersElement = document.getElementById("trending-gainers");
        const losersElement = document.getElementById("trending-losers");

        if (!trendingCoins.length) {
            title.textContent = "Market data unavailable";
            description.textContent =
                window.trendingApiError || "Please try again later.";

            totalElement.textContent = "--";
            gainersElement.textContent = "--";
            losersElement.textContent = "--";

            return;
        }

        const gainers = trendingCoins.filter(
            coin => getChange(coin) > 0
        );

        const losers = trendingCoins.filter(
            coin => getChange(coin) < 0
        );

        const strongestCoin = [...trendingCoins].sort(
            (a, b) => getChange(b) - getChange(a)
        )[0];

        totalElement.textContent = trendingCoins.length;
        gainersElement.textContent = gainers.length;
        losersElement.textContent = losers.length;

        let momentum = "balanced";

        if (gainers.length > losers.length) {
            momentum = "positive";
        } else if (losers.length > gainers.length) {
            momentum = "negative";
        }

        title.textContent =
            `Market momentum is ${momentum}`;

        const change = getChange(strongestCoin);

        description.textContent =
            `${strongestCoin.name} (${strongestCoin.symbol}) is currently leading with ${change >= 0 ? "+" : ""}${change.toFixed(2)}% over the selected ${selectedPeriod} period.`;
    }

    function renderHighlights() {
    if (!trendingCoins.length) return;

        const mostTrending = [...trendingCoins].sort(
            (a, b) => a.rank - b.rank
        )[0];

        const topGainer = [...trendingCoins].sort(
            (a, b) => getChange(b) - getChange(a)
        )[0];

        

        const mostWatched = trendingCoins
            .filter(coin => savedCoinIds.has(coin.id))
            .sort((a, b) => a.rank - b.rank)[0];

        document.getElementById("most-trending-name").textContent =
            mostTrending.name;

        document.getElementById("most-trending-symbol").textContent =
            mostTrending.symbol;

        document.getElementById("most-trending-score").textContent =
            "#" + mostTrending.rank;

        document.getElementById("top-gainer-name").textContent =
            topGainer.name;

        document.getElementById("top-gainer-symbol").textContent =
            topGainer.symbol;

        const gainerChange = document.getElementById("top-gainer-change");

        gainerChange.textContent =
            `${getChange(topGainer) >= 0 ? "+" : ""}${getChange(topGainer).toFixed(2)}%`;

        gainerChange.className =
            getChange(topGainer) >= 0 ? "positive" : "negative";

        document.getElementById("most-watched-name").textContent =
            mostWatched ? mostWatched.name : "No saved coins";

        document.getElementById("most-watched-symbol").textContent =
            mostWatched ? mostWatched.symbol : "--";

        document.getElementById("most-watched-count").textContent =
            mostWatched ? "In your watchlist" : "Add coins to your watchlist";
    }

    function renderMovers() {
        if (!trendingCoins.length) {
            document.getElementById("biggest-movers-list").innerHTML = `
                <div class="trending-empty">
                    <strong>No market movement data available</strong>
                    <span>Please try again later.</span>
                </div>
            `;
            return;
        }
        const movers = [...trendingCoins]
            .sort((a, b) => getChange(b) - getChange(a))
            .slice(0, 4);

        document.getElementById("biggest-movers-list").innerHTML =
            movers.map(coin => {
                const change = getChange(coin);

                return `
                    <div class="mover-item">
                        <div class="mover-coin">
                            <img
                                src="${coin.image}"
                                alt="${coin.name}"
                                class="market-coin-image"
                                loading="lazy"
                            >
                            <span>
                                <strong>${coin.name}</strong>
                                <small>${coin.symbol}</small>
                            </span>
                        </div>
                        <strong class="${change >= 0 ? "positive" : "negative"}">
                            ${change >= 0 ? "+" : ""}${change.toFixed(2)}%
                        </strong>
                    </div>
                `;
            }).join("");
    }

    // Search
    search.addEventListener("input", renderTrending);

   // Custom Sorting Dropdown
sortTrigger.addEventListener("click", () => {
    const isOpen = sortMenu.classList.toggle("show");
    sortTrigger.setAttribute("aria-expanded", isOpen);
});

sortOptions.forEach(option => {
    option.addEventListener("click", () => {
        sortBy = option.dataset.value;
        sortLabel.textContent = option.textContent.trim();

        sortOptions.forEach(item => {
            item.classList.remove("selected");
        });

        option.classList.add("selected");

        sortMenu.classList.remove("show");
        sortTrigger.setAttribute("aria-expanded", "false");

        renderTrending();
    });
});

    // Close dropdown when clicking outside
    document.addEventListener("click", event => {
        if (!sortWrapper.contains(event.target)) {
            sortMenu.classList.remove("show");
            sortTrigger.setAttribute("aria-expanded", "false");
        }
    });

    // Period buttons
    periodButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedPeriod = button.dataset.period;

            // console.log("Selected period:", selectedPeriod);
            // console.log("Solana change:", getChange(trendingCoins[0]));

            periodButtons.forEach(item => item.classList.remove("active"));
            button.classList.add("active");

            renderTrending();
        });
    });


// Watchlist actions
trendingBody.addEventListener("click", async event => {
    const button = event.target.closest(".watchlist-toggle");
    if (!button) return;

    const coinId = button.dataset.coinId;

    button.disabled = true;

    try {
        if (savedCoinIds.has(coinId)) {
            await window.CryptoScopeWatchlist.removeFromWatchlist(coinId);
            savedCoinIds.delete(coinId);
        } else {
            await window.CryptoScopeWatchlist.addToWatchlist(coinId);
            savedCoinIds.add(coinId);
        }

        renderTrending();

    } catch (error) {
        console.error("Could not update watchlist:", error);
    } finally {
        button.disabled = false;
    }
});

// Load saved coins from the database
async function initializeTrendingWatchlist() {
    try {
        const savedCoins = await window.CryptoScopeWatchlist.getWatchlist();
        savedCoinIds = new Set(savedCoins);
    } catch (error) {
        console.error("Could not load watchlist:", error);
    }

    renderTrending();
}

initializeTrendingWatchlist();

}
