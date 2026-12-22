
// ======================================
// CRYPTOSCOPE — COMPARE COINS
// Live market data powered by CoinGecko API
// ======================================

const compareCoins = (window.compareCoinsData || []).map(coin => ({
    id: coin.id,
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    image: coin.image,
    price: coin.current_price ?? 0,
    change: coin.price_change_percentage_24h ?? 0,
    marketCap: coin.market_cap ?? 0,
    volume: coin.total_volume ?? 0,
    color: "#16a36a"
}));
// ======================================
// DOM ELEMENTS
// ======================================

const coinOneTrigger = document.getElementById("coin-one-trigger");
const coinTwoTrigger = document.getElementById("coin-two-trigger");

const coinOneLabel = document.getElementById("coin-one-label");
const coinTwoLabel = document.getElementById("coin-two-label");

const coinOneMenu = document.getElementById("coin-one-menu");
const coinTwoMenu = document.getElementById("coin-two-menu");

const compareButton = document.getElementById("compare-button");

const compareCards = document.getElementById("compare-coin-cards");
const compareStatistics = document.getElementById("compare-statistics");

let selectedCoinOne = "BTC";
let selectedCoinTwo = "ETH";

// ======================================
// FORMATTING
// ======================================

function formatComparePrice(value) {
    return "$" + value.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4
    });
}

function formatCompareCompact(value) {
    return "$" + new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 2
    }).format(value);
}


// ======================================
// CUSTOM COIN DROPDOWNS
// ======================================

function populateCompareSelectors() {

    const createOptions = (selectedSymbol) => {
        return compareCoins.map(coin => `
            <button
                type="button"
                class="dropdown-option ${coin.symbol === selectedSymbol ? "active" : ""}"
                data-value="${coin.symbol}">

                <span class="dropdown-coin-identity">
                    <img src="${coin.image}" alt="${coin.name}" width="22" height="22" loading="lazy">
                    ${coin.name} (${coin.symbol})
                </span>

                <i data-lucide="check" class="dropdown-check"></i>
            </button>
        `).join("");
    };

    coinOneMenu.innerHTML = createOptions(selectedCoinOne);
    coinTwoMenu.innerHTML = createOptions(selectedCoinTwo);
}

populateCompareSelectors();



// OPEN AND CLOSE COIN DROPDOWNS

function closeCompareDropdowns() {
    [coinOneMenu, coinTwoMenu].forEach(menu => {
        menu.hidden = true;
    });

    [coinOneTrigger, coinTwoTrigger].forEach(trigger => {
        trigger.setAttribute("aria-expanded", "false");
    });

    document.querySelectorAll(".compare-dropdown").forEach(dropdown => {
        dropdown.classList.remove("open");
    });
}

function toggleCompareDropdown(trigger, menu) {
    const isOpen = !menu.hidden;

    closeCompareDropdowns();

    if (!isOpen) {
        menu.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        trigger.closest(".compare-dropdown").classList.add("open");
    }
}

coinOneTrigger.addEventListener("click", () => {
    toggleCompareDropdown(coinOneTrigger, coinOneMenu);
});

coinTwoTrigger.addEventListener("click", () => {
    toggleCompareDropdown(coinTwoTrigger, coinTwoMenu);
});

// CLOSE WHEN CLICKING OUTSIDE
document.addEventListener("click", event => {
    if (!event.target.closest(".compare-dropdown")) {
        closeCompareDropdowns();
    }
});



// HANDLE COIN SELECTION

function handleCoinSelection(menu, label, selection) {

    menu.addEventListener("click", event => {

        const option = event.target.closest(".dropdown-option");
        if (!option) return;

        selection(option.dataset.value);

        const coin = compareCoins.find(
            item => item.symbol === option.dataset.value
        );

        label.textContent = `${coin.name} (${coin.symbol})`;

        menu.querySelectorAll(".dropdown-option").forEach(item => {
            item.classList.remove("active");
        });

        option.classList.add("active");

        closeCompareDropdowns();
    });
}

handleCoinSelection(coinOneMenu, coinOneLabel, value => {
    selectedCoinOne = value;
});

handleCoinSelection(coinTwoMenu, coinTwoLabel, value => {
    selectedCoinTwo = value;
});


// ======================================
// COMPARISON CARDS
// ======================================

function renderCompareCards(coinOne, coinTwo) {

    const coins = [coinOne, coinTwo];

    compareCards.innerHTML = coins.map(coin => `
        <article class="panel compare-coin-card">

            <div class="compare-card-header">
                <div class="compare-coin-identity">
                    <div class="compare-coin-icon">
                        <img src="${coin.image}" alt="${coin.name}" loading="lazy">
                    </div>

                    <div>
                        <h3>${coin.name}</h3>
                        <span>${coin.symbol}</span>
                    </div>
                </div>
            </div>

            <p class="compare-price-label">Current Price</p>

            <h2 class="compare-price">
                ${formatComparePrice(coin.price)}
            </h2>

            <span class="${coin.change >= 0 ? "positive" : "negative"}">
                ${coin.change >= 0 ? "+" : ""}${coin.change.toFixed(2)}% (24h)
            </span>

        </article>
    `).join("");
}

// ======================================
// SIDE-BY-SIDE STATISTICS
// ======================================

function renderCompareStatistics(coinOne, coinTwo) {

    const statistics = [
        {
            label: "Current Price",
            valueOne: formatComparePrice(coinOne.price),
            valueTwo: formatComparePrice(coinTwo.price)
        },
        {
            label: "24h Price Change",
            valueOne: `${coinOne.change >= 0 ? "+" : ""}${coinOne.change.toFixed(2)}%`,
            valueTwo: `${coinTwo.change >= 0 ? "+" : ""}${coinTwo.change.toFixed(2)}%`,
            change: true
        },
        {
            label: "Market Capitalization",
            valueOne: formatCompareCompact(coinOne.marketCap),
            valueTwo: formatCompareCompact(coinTwo.marketCap)
        },
        {
            label: "24h Trading Volume",
            valueOne: formatCompareCompact(coinOne.volume),
            valueTwo: formatCompareCompact(coinTwo.volume)
        }
    ];

    compareStatistics.innerHTML = `
        <div class="compare-stat-header">
            <span>Metric</span>
            <span>${coinOne.symbol}</span>
            <span>${coinTwo.symbol}</span>
        </div>

        ${statistics.map(stat => `
            <div class="compare-stat-row">
                <span>${stat.label}</span>

                <strong class="${stat.change ? (coinOne.change >= 0 ? "positive" : "negative") : ""}">
                    ${stat.valueOne}
                </strong>

                <strong class="${stat.change ? (coinTwo.change >= 0 ? "positive" : "negative") : ""}">
                    ${stat.valueTwo}
                </strong>
            </div>
        `).join("")}
    `;
}

// ======================================
// RUN COMPARISON
// ======================================

function runComparison() {

    const coinOne = compareCoins.find(
        coin => coin.symbol === selectedCoinOne 
    );

    const coinTwo = compareCoins.find(
        coin => coin.symbol === selectedCoinTwo
    );

    if (!coinOne || !coinTwo) return;

    if (coinOne.symbol === coinTwo.symbol) {
        compareCards.innerHTML = `
            <div class="compare-empty-state">
                <strong>Select two different cryptocurrencies</strong>
                <span>You cannot compare a coin with itself.</span>
            </div>
        `;

        compareStatistics.innerHTML = "";
        return;
    }

    renderCompareCards(coinOne, coinTwo);
    renderCompareStatistics(coinOne, coinTwo);

    renderCompareChart(coinOne, coinTwo);
}

// ======================================
// EVENT LISTENERS
// ======================================

compareButton.addEventListener("click", runComparison);

// Show an initial comparison when the page loads
// runComparison();


// ======================================
// PERFORMANCE COMPARISON CHART
// Real CoinGecko historical data
// ======================================

let compareChart = null;
let compareChartRequest = 0;

async function renderCompareChart(coinOne, coinTwo) {

    const canvas = document.getElementById("compare-chart");

    if (!canvas) return;

    const requestId = ++compareChartRequest;

    try {

        const params = new URLSearchParams({
            coin_one: coinOne.id,
            coin_two: coinTwo.id,
            days: "7"
        });

        const response = await fetch(
            `/api/compare-market-chart?${params}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load comparison history.");
        }

        // Ignore outdated requests
        if (requestId !== compareChartRequest) return;

        const coinOnePrices = result.coin_one_prices;
        const coinTwoPrices = result.coin_two_prices;

        if (!coinOnePrices.length || !coinTwoPrices.length) {
            throw new Error("Historical price data is unavailable.");
        }

        // Convert prices into a performance index starting at 100
        const normalizePrices = (prices) => {

            const startingPrice = Number(prices[0][1]);

            if (!startingPrice) return [];

            return prices.map(([timestamp, price]) => ({
                timestamp,
                value: (Number(price) / startingPrice) * 100
            }));
        };

        const firstCoinHistory = normalizePrices(coinOnePrices);
        const secondCoinHistory = normalizePrices(coinTwoPrices);

        if (!firstCoinHistory.length || !secondCoinHistory.length) {
            throw new Error("Unable to calculate performance data.");
        }

        // Match the second coin's prices to the first coin's timestamps
        const secondCoinValues = firstCoinHistory.map(point => {

            const closestPoint = secondCoinHistory.reduce(
                (closest, current) => {

                    return Math.abs(current.timestamp - point.timestamp) <
                        Math.abs(closest.timestamp - point.timestamp)
                        ? current
                        : closest;

                }
            );

            return closestPoint.value;
        });

        const labels = firstCoinHistory.map(point =>
            new Date(point.timestamp).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "numeric"
            })
        );

        if (compareChart) {
            compareChart.destroy();
        }

        compareChart = new Chart(canvas, {
            type: "line",

            data: {
                labels,

                datasets: [
                    {
                        label: coinOne.name,
                        data: firstCoinHistory.map(point => point.value),
                        borderColor: "#16a36a",
                        backgroundColor: "#16a36a20",
                        borderWidth: 2,
                        tension: 0.4,
                        pointRadius: 0
                    },
                    {
                        label: coinTwo.name,
                        data: secondCoinValues,
                        borderColor: "#64748b",
                        backgroundColor: "#64748b20",
                        borderWidth: 2,
                        tension: 0.4,
                        pointRadius: 0
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "top"
                    },

                    tooltip: {
                        mode: "index",
                        intersect: false
                    }
                },

                interaction: {
                    mode: "index",
                    intersect: false
                },

                scales: {
                    y: {
                        title: {
                            display: true,
                            text: "Performance Index (Base = 100)"
                        }
                    }
                }
            }
        });

    } catch (error) {

        console.error("Compare chart error:", error);

    }
}


// Show initial comparison when the page loads
runComparison();