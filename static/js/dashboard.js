
// ============================================
// CRYPTOSCOPE — DASHBOARD INTERACTIONS
// Temporary demo data. API integration comes later.
// ============================================

// Live cryptocurrency data from CoinGecko API

const dashboardCoins = (window.dashboardCoinsData || []).map(coin => ({
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    image: coin.image,
    price: coin.current_price ?? 0,
    change: coin.price_change_percentage_24h ?? 0
}));

// ============================================
// GLOBAL MARKET STATISTICS
// ============================================

function formatCompactValue(value) {
    return new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 2
    }).format(value);
}

function renderGlobalMarketStats() {
    const data = window.dashboardGlobalData;

    if (!data || !data.total_market_cap) return;

    const marketCap = data.total_market_cap.usd ?? 0;
    const marketCapChange = data.market_cap_change_percentage_24h_usd ?? null;
    const tradingVolume = data.total_volume.usd ?? 0;
    const btcDominance = data.market_cap_percentage.btc ?? 0;
    const activeCryptocurrencies = data.active_cryptocurrencies ?? 0;

    document.getElementById("dashboard-market-cap").textContent =
        "$" + formatCompactValue(marketCap);
    
    const marketCapChangeElement = document.getElementById(
        "dashboard-market-cap-change"
    );

    if (marketCapChangeElement && marketCapChange !== null) {
        const isPositive = marketCapChange >= 0;

        marketCapChangeElement.textContent =
            `${isPositive ? "↑ " : "↓ "}${Math.abs(marketCapChange).toFixed(2)}% (24h)`;

        marketCapChangeElement.className =
            isPositive ? "positive" : "negative";
    }    

    document.getElementById("dashboard-trading-volume").textContent =
        "$" + formatCompactValue(tradingVolume);

    document.getElementById("dashboard-btc-dominance").textContent =
        btcDominance.toFixed(2) + "%";

    document.getElementById("dashboard-active-cryptocurrencies").textContent =
        activeCryptocurrencies.toLocaleString("en-US");
}

// Render global statistics
renderGlobalMarketStats();

// ============================================
// REUSABLE DROPDOWN FUNCTIONALITY
// ============================================

function setupDropdown(dropdownId, triggerId, menuId, labelId, onSelect) {
    const dropdown = document.getElementById(dropdownId);
    const trigger = document.getElementById(triggerId);
    const menu = document.getElementById(menuId);
    const label = document.getElementById(labelId);

    if (!dropdown || !trigger || !menu || !label) return;

    function closeDropdown() {
        menu.hidden = true;
        dropdown.classList.remove("open");
        trigger.setAttribute("aria-expanded", "false");
    }

    trigger.addEventListener("click", () => {
        const isOpen = !menu.hidden;

        menu.hidden = isOpen;
        dropdown.classList.toggle("open", !isOpen);
        trigger.setAttribute("aria-expanded", String(!isOpen));
    });

    menu.addEventListener("click", event => {
        const option = event.target.closest(".dropdown-option");

        if (!option) return;

        const value = option.dataset.value;
        const selectedText = option.dataset.label || option.textContent.trim();

        label.textContent = selectedText;

        menu.querySelectorAll(".dropdown-option").forEach(item => {
            item.classList.remove("active");
        });

        option.classList.add("active");

        closeDropdown();

        if (onSelect) onSelect(value);
    });

    document.addEventListener("click", event => {
        if (!dropdown.contains(event.target)) {
            closeDropdown();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeDropdown();
        }
    });

    return { closeDropdown };
}


// ============================================
// BITCOIN PRICE CHART
// ============================================

let selectedChartRange = "7";



const chartCanvas = document.getElementById("marketChart");

let marketChart = null;

if (chartCanvas && window.Chart) {
    const ctx = chartCanvas.getContext("2d");

    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, "rgba(22, 163, 74, 0.20)");
    gradient.addColorStop(1, "rgba(22, 163, 74, 0)");

    marketChart = new Chart(ctx, {
        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: "Bitcoin Price",
                data: [],

                borderColor: "#16a34a",
                backgroundColor: gradient,

                borderWidth: 2.5,
                fill: true,
                tension: 0.35,

                pointRadius: 0,
                pointHoverRadius: 5,
                pointHoverBackgroundColor: "#16a34a",
                pointHoverBorderColor: "#ffffff",
                pointHoverBorderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    backgroundColor: "#172b22",
                    padding: 12,
                    displayColors: false,

                    callbacks: {
                        label: context => {
                            return "$" + context.parsed.y.toLocaleString(
                                "en-US",
                                {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2
                                }
                            );
                        }
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },

                    ticks: {
                        maxTicksLimit: 7,
                        color: "#89958d"
                    },

                    border: {
                        display: false
                    }
                },

                y: {
                    grid: {
                        color: "rgba(148, 163, 184, 0.12)"
                    },

                    ticks: {
                        color: "#89958d",

                        callback: value => {
                            return "$" + (value / 1000).toFixed(0) + "k";
                        }
                    },

                    border: {
                        display: false
                    }
                }
            }
        }
    });
}

// Update the chart whenever the selected range changes

    
async function updateMarketChart(days) {
    if (!marketChart) return;

    try {
        const response = await fetch(
            `/api/bitcoin-market-chart?days=${days}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Unable to load Bitcoin market data."
            );
        }

        const prices = result.prices || [];

        // Update Bitcoin price summary
        if (prices.length > 0) {
            const currentPrice = prices[prices.length - 1][1];
            const startingPrice = prices[0][1];

            const priceChange =
                ((currentPrice - startingPrice) / startingPrice) * 100;

            const priceElement = document.getElementById(
                "bitcoin-current-price"
            );

            const changeElement = document.getElementById(
                "bitcoin-price-change"
            );

            if (priceElement) {
                priceElement.textContent = currentPrice.toLocaleString(
                    "en-US",
                    {
                        style: "currency",
                        currency: "USD",
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                );
            }

            if (changeElement) {
                changeElement.textContent =
                    `${priceChange >= 0 ? "+" : ""}${priceChange.toFixed(2)}% over selected period`;

                changeElement.className =
                    priceChange >= 0 ? "positive" : "negative";
            }
        }

        marketChart.data.labels = prices.map(([timestamp]) => {
            const date = new Date(timestamp);

            return Number(days) === 1
                ? date.toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit"
                })
                : date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric"
                });
        });

        marketChart.data.datasets[0].data =
            prices.map(([, price]) => price);

        marketChart.update();

    } catch (error) {
        console.error("Bitcoin chart error:", error);
    }
}



// Chart range dropdown
setupDropdown(
    "chart-range-dropdown",
    "chart-range-trigger",
    "chart-range-menu",
    "chart-range-label",
    value => {
        selectedChartRange = value;
        updateMarketChart(selectedChartRange);
    }
);

// Load the default 7-day Bitcoin chart
updateMarketChart(selectedChartRange);


// ============================================
// COIN COMPARISON
// ============================================

let selectedCoinOne = "BTC";
let selectedCoinTwo = "ETH";

function formatDashboardPrice(price) {
    return "$" + price.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4
    });
}

function renderComparison() {
    const result = document.getElementById("comparison-result");

    if (!result) return;

    const coinOne = dashboardCoins.find(
        coin => coin.symbol === selectedCoinOne
    );

    const coinTwo = dashboardCoins.find(
        coin => coin.symbol === selectedCoinTwo
    );

    if (!coinOne || !coinTwo) return;

    if (coinOne.symbol === coinTwo.symbol) {
        result.textContent = "Please select two different cryptocurrencies.";
        return;
    }

    result.innerHTML = `
        <div class="comparison-item">
            <strong>${coinOne.name} (${coinOne.symbol})</strong>
            <span>${formatDashboardPrice(coinOne.price)}</span>
        </div>

        <div class="comparison-item">
            <strong>${coinTwo.name} (${coinTwo.symbol})</strong>
            <span>${formatDashboardPrice(coinTwo.price)}</span>
        </div>
    `;
}

function updateCoinDropdown(menuId, selectedSymbol) {
    const menu = document.getElementById(menuId);
    if (!menu) return;

    menu.querySelectorAll(".dropdown-option").forEach(option => {
        const isSelected = option.dataset.value === selectedSymbol;

        option.classList.toggle("active", isSelected);

        const existingCheck = option.querySelector(".dropdown-check");

        if (isSelected && !existingCheck) {
            const check = document.createElement("i");
            check.setAttribute("data-lucide", "check");
            check.className = "dropdown-check";
            option.appendChild(check);
        } else if (!isSelected && existingCheck) {
            existingCheck.remove();
        }
    });

    if (window.lucide) {
        window.lucide.createIcons({ root: menu });
    }
}

function populateCoinDropdown(menuId, selectedSymbol) {
    const menu = document.getElementById(menuId);

    if (!menu) return;

    menu.innerHTML = dashboardCoins.map(coin => `
        <button
            type="button"
            class="dropdown-option"
            data-value="${coin.symbol}"
            data-label="${coin.name} (${coin.symbol})"
        >
            <span>${coin.name} (${coin.symbol})</span>
        </button>
    `).join("");

    updateCoinDropdown(menuId, selectedSymbol);
}

// Populate both dropdowns only once
populateCoinDropdown("coin-one-menu", selectedCoinOne);
populateCoinDropdown("coin-two-menu", selectedCoinTwo);

// Register the first dropdown only once
setupDropdown(
    "coin-one-dropdown",
    "coin-one-trigger",
    "coin-one-menu",
    "coin-one-label",
    value => {
        selectedCoinOne = value;

        updateCoinDropdown("coin-one-menu", selectedCoinOne);
        renderComparison();
    }
);

// Register the second dropdown only once
setupDropdown(
    "coin-two-dropdown",
    "coin-two-trigger",
    "coin-two-menu",
    "coin-two-label",
    value => {
        selectedCoinTwo = value;

        updateCoinDropdown("coin-two-menu", selectedCoinTwo);
        renderComparison();
    }
);

// Set initial labels
const initialCoinOne = dashboardCoins.find(
    coin => coin.symbol === selectedCoinOne
);

const initialCoinTwo = dashboardCoins.find(
    coin => coin.symbol === selectedCoinTwo
);

document.getElementById("coin-one-label").textContent =
    `${initialCoinOne.name} (${initialCoinOne.symbol})`;

document.getElementById("coin-two-label").textContent =
    `${initialCoinTwo.name} (${initialCoinTwo.symbol})`;

renderComparison();


 // ============================================
 // TRENDING COINS
 // ============================================


// ============================================
// TRENDING COINS
// ============================================

let savedCoinIds = new Set();

function formatTrendingPrice(price) {
    return "$" + price.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4
    });
}

async function renderTrendingCoins() {
    const trendingList = document.getElementById("trending-list");

    if (!trendingList) return;

    // Actual trending coins ranked by CoinGecko
    const trendingCoins = (window.dashboardTrendingData || []).slice(0, 5);

    trendingList.innerHTML = trendingCoins.map(coin => {
        const isSaved = savedCoinIds.has(coin.id);
        const changeClass = coin.change >= 0 ? "positive" : "negative";

        return `
            <div class="coin-row">
                <div class="coin-info">
                    <div class="coin-logo">
                        <img
                            src="${coin.image}"
                            alt="${coin.name}"
                            loading="lazy"
                        >
                    </div>

                    <div>
                        <div class="coin-name">${coin.name}</div>
                        <div class="coin-symbol">${coin.symbol}</div>
                    </div>
                </div>

                <div class="coin-price">
                    ${formatTrendingPrice(coin.price)}
                </div>

                <div class="coin-change ${changeClass}">
                    ${coin.change >= 0 ? "+" : ""}${coin.change.toFixed(2)}%
                </div>

                <button
                    type="button"
                    class="watchlist-toggle ${isSaved ? "active" : ""}"
                    data-coin-id="${coin.id}"
                    aria-label="${isSaved ? "Remove from" : "Add to"} watchlist"
                    title="${isSaved ? "Remove from watchlist" : "Add to watchlist"}"
                >
                    <i data-lucide="star"></i>
                </button>
            </div>
        `;
    }).join("");

    if (window.lucide) {
        window.lucide.createIcons({ root: trendingList });
    }
}

// Handle watchlist button clicks
document.getElementById("trending-list")?.addEventListener("click", async event => {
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

        await renderTrendingCoins();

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

    renderTrendingCoins();
}

initializeTrendingWatchlist();


// ============================================
// TOP GAINERS & LOSERS
// ============================================

function renderGainersAndLosers() {
    const gainersList = document.getElementById("gainers-list");
    const losersList = document.getElementById("losers-list");

    if (!gainersList || !losersList) return;

    const validCoins = dashboardCoins.filter(
        coin => Number.isFinite(coin.change)
    );

    const gainers = [...validCoins]
        .filter(coin => coin.change > 0)
        .sort((a, b) => b.change - a.change)
        .slice(0, 5);

    const losers = [...validCoins]
        .filter(coin => coin.change < 0)
        .sort((a, b) => a.change - b.change)
        .slice(0, 5);

    function createCoinRow(coin) {
        const changeClass = coin.change >= 0 ? "positive" : "negative";

        return `
            <div class="coin-row">
                <div class="coin-info">
                    <div class="coin-logo">
                        <img
                            src="${coin.image}"
                            alt="${coin.name}"
                            loading="lazy"
                        >
                    </div>

                    <div>
                        <div class="coin-name">${coin.name}</div>
                        <div class="coin-symbol">${coin.symbol}</div>
                    </div>
                </div>

                <div class="coin-price">
                    ${formatTrendingPrice(coin.price)}
                </div>

                <div class="coin-change ${changeClass}">
                    ${coin.change >= 0 ? "+" : ""}${coin.change.toFixed(2)}%
                </div>
            </div>
        `;
    }

    gainersList.innerHTML = gainers.length
        ? gainers.map(createCoinRow).join("")
        : "<p>No gainers available.</p>";

    losersList.innerHTML = losers.length
        ? losers.map(createCoinRow).join("")
        : "<p>No losers available.</p>";
}

// Render market movement
renderGainersAndLosers();

// ============================================
// MARKET CATEGORIES
// ============================================

function renderDashboardCategories() {
    const categoriesList = document.getElementById("categories-list");

    if (!categoriesList) return;

    const categories = window.dashboardCategoriesData || [];

    if (!categories.length) {
        categoriesList.innerHTML = `
            <p class="empty-state">
                ${window.dashboardCategoriesError
                    ? "Unable to load market categories."
                    : "No market categories available."}
            </p>
        `;
        return;
    }

    const popularCategories = categories.slice(0, 6);

    categoriesList.innerHTML = popularCategories.map(category => {
        const change = category.market_cap_change_24h || 0;

        return `
            <div class="category-tag">
                <span>${category.name}</span>
                <span class="${change >= 0 ? "positive" : "negative"}">
                    ${change >= 0 ? "+" : ""}${change.toFixed(2)}%
                </span>
            </div>
        `;
    }).join("");
}

renderDashboardCategories();

// ============================================
// RECENTLY ADDED COINS
// ============================================

function renderRecentlyAdded() {
    const recentList = document.getElementById("recent-list");

    if (!recentList) return;

    const recentCoins = window.dashboardRecentCoinsData || [];

    if (!recentCoins.length) {
        recentList.innerHTML = `
            <p class="empty-state">
                No new coin discoveries yet.
            </p>
        `;
        return;
    }

    recentList.innerHTML = recentCoins.map(coin => `
        <div class="coin-row">
            <div class="coin-info">
                <div>
                    <div class="coin-name">${coin.name}</div>
                    <div class="coin-symbol">${coin.symbol}</div>
                </div>
            </div>
        </div>
    `).join("");
}

renderRecentlyAdded();