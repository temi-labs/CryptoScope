
// ============================================
// CRYPTOSCOPE — MARKETS PAGE
// Live market data powered by CoinGecko API
// ============================================

const marketCoins = (window.marketCoinsData || []).map(coin => ({
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    image: coin.image,
    price: coin.current_price ?? 0,
    change: coin.price_change_percentage_24h ?? 0,
    marketCap: coin.market_cap ?? 0,
    volume: coin.total_volume ?? 0
}));

const globalData = window.marketGlobalData || {};

const marketCapElement = document.getElementById("market-total-market-cap");
const marketCapChangeElement = document.getElementById("market-cap-change");
const tradingVolumeElement = document.getElementById("market-trading-volume");

if (globalData.total_market_cap && marketCapElement) {
    marketCapElement.textContent =
        formatGlobalCompact(globalData.total_market_cap.usd ?? 0);
}

if (globalData.total_volume && tradingVolumeElement) {
    tradingVolumeElement.textContent =
        formatGlobalCompact(globalData.total_volume.usd ?? 0);
}

if (
    marketCapChangeElement &&
    globalData.market_cap_change_percentage_24h_usd != null
) {
    const change = globalData.market_cap_change_percentage_24h_usd;

    marketCapChangeElement.textContent =
        `${change >= 0 ? "↑ " : "↓ "}${Math.abs(change).toFixed(2)}% (24h)`;

    marketCapChangeElement.className =
        change >= 0 ? "positive" : "negative";
}

function formatGlobalCompact(value) {
    if (value >= 1e12) return "$" + (value / 1e12).toFixed(2) + "T";
    if (value >= 1e9) return "$" + (value / 1e9).toFixed(2) + "B";
    if (value >= 1e6) return "$" + (value / 1e6).toFixed(2) + "M";
    return "$" + value.toLocaleString("en-US");
}

const marketsBody = document.getElementById("markets-table-body");

if (marketsBody) {


    const searchInput = document.getElementById("markets-search");
    // const filterSelect = document.getElementById("market-filter");
    const filterDropdown = document.getElementById("market-filter-dropdown");
    const filterTrigger = document.getElementById("market-filter-trigger");

    const filterMenu = document.getElementById("market-filter-menu");
    const filterLabel = document.getElementById("market-filter-label");
    const filterOptions = document.querySelectorAll(".dropdown-option");
    
    const resultsLabel = document.getElementById("market-results");
    const assetCount = document.getElementById("asset-count");

    const previousButton = document.getElementById("previous-page");
    const nextButton = document.getElementById("next-page");
    const pageIndicator = document.getElementById("page-indicator");

    const rowsPerPage = 6;

    let currentPage = 1;
    let sortField = "marketCap";
    let sortDirection = "desc";
    let selectedFilter = "all";

    assetCount.textContent = marketCoins.length;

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

    function getFilteredCoins() {
        const searchTerm = searchInput.value.trim().toLowerCase();
        // const filter = filterSelect.value;
        const filter = selectedFilter;

        let filtered = marketCoins.filter(coin => {
            const matchesSearch =
                coin.name.toLowerCase().includes(searchTerm) ||
                coin.symbol.toLowerCase().includes(searchTerm);

            const matchesFilter =
                filter === "all" ||
                (filter === "gainers" && coin.change > 0) ||
                (filter === "losers" && coin.change < 0);

            return matchesSearch && matchesFilter;
        });

        filtered.sort((a, b) => {
            const first = a[sortField];
            const second = b[sortField];

            return sortDirection === "asc"
                ? first - second
                : second - first;
        });

        return filtered;
    }

    function renderMarkets() {
        const filteredCoins = getFilteredCoins();
        const totalPages = Math.max(1, Math.ceil(filteredCoins.length / rowsPerPage));

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const start = (currentPage - 1) * rowsPerPage;
        const visibleCoins = filteredCoins.slice(start, start + rowsPerPage);

        if (visibleCoins.length === 0) {
            marketsBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-market">
                        <strong>No cryptocurrencies found</strong>
                        <span>Try another search or filter.</span>
                    </td>
                </tr>
            `;
        } else {
            marketsBody.innerHTML = visibleCoins.map((coin, index) => `
                <tr class="market-data-row">
                    <td>${start + index + 1}</td>

                    <td>
                        <div class="asset-cell">
                            <img
                                src="${coin.image}"
                                alt="${coin.name}"
                                class="market-coin-image"
                            >

                            <span>
                                ${coin.name}
                                <small>${coin.symbol}</small>
                            </span>
                        </div>
                    </td>

                    <td class="market-number">${formatPrice(coin.price)}</td>

                    <td class="${coin.change >= 0 ? "positive" : "negative"} market-number">
                        ${coin.change >= 0 ? "+" : ""}${coin.change.toFixed(2)}%
                    </td>

                    <td class="market-number">${formatCompact(coin.marketCap)}</td>

                    <td class="market-number">${formatCompact(coin.volume)}</td>
                </tr>
            `).join("");
        }

                
        // Keep table height consistent across pages
        if (visibleCoins.length > 0 && visibleCoins.length < rowsPerPage) {
            const missingRows = rowsPerPage - visibleCoins.length;

            marketsBody.insertAdjacentHTML(
                "beforeend",
                Array.from({ length: missingRows }, () => `
                    <tr class="market-spacer-row">
                        <td colspan="6"></td>
                    </tr>
                `).join("")
            );
        }

        const firstResult = filteredCoins.length ? start + 1 : 0;
        const lastResult = Math.min(start + rowsPerPage, filteredCoins.length);

        resultsLabel.textContent =
            `Showing ${firstResult}–${lastResult} of ${filteredCoins.length} assets`;

        pageIndicator.textContent = `Page ${currentPage} of ${totalPages}`;

        previousButton.disabled = currentPage === 1;
        nextButton.disabled = currentPage === totalPages;
    }

    searchInput.addEventListener("input", () => {
        currentPage = 1;
        renderMarkets();
    });


    // CUSTOM MARKET FILTER DROPDOWN

    filterTrigger.addEventListener("click", () => {
        const isOpen = !filterMenu.hidden;

        filterMenu.hidden = isOpen;
        filterDropdown.classList.toggle("open", !isOpen);

        filterTrigger.setAttribute("aria-expanded", String(!isOpen));
    });


    // Handle dropdown selections
    filterOptions.forEach(option => {
        option.addEventListener("click", () => {

            selectedFilter = option.dataset.value;

            filterLabel.textContent =
                option.querySelector("span").textContent;

            // Update selected styling
            filterOptions.forEach(item => {
                item.classList.remove("active");
            });

            option.classList.add("active");

            // Close dropdown
            filterMenu.hidden = true;
            filterDropdown.classList.remove("open");
            filterTrigger.setAttribute("aria-expanded", "false");

            // Reset pagination and update market
            currentPage = 1;
            renderMarkets();
        });
    });


    // Close when clicking outside
    document.addEventListener("click", event => {
        if (!filterDropdown.contains(event.target)) {
            filterMenu.hidden = true;
            filterDropdown.classList.remove("open");
            filterTrigger.setAttribute("aria-expanded", "false");
        }
    });


    // Close with Escape key
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            filterMenu.hidden = true;
            filterDropdown.classList.remove("open");
            filterTrigger.setAttribute("aria-expanded", "false");
            // filterTrigger.setAttribute("aria-expanded", "false");we only need one to handle it
        }
    });

    document.querySelectorAll(".sort-button").forEach(button => {
        button.addEventListener("click", () => {
            const selectedField = button.dataset.sort;

            if (sortField === selectedField) {
                sortDirection = sortDirection === "asc" ? "desc" : "asc";
            } else {
                sortField = selectedField;
                sortDirection = "desc";
            }

            currentPage = 1;
            renderMarkets();
        });
    });

    previousButton.addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage--;
            renderMarkets();
        }
    });

    nextButton.addEventListener("click", () => {
        const totalPages = Math.ceil(getFilteredCoins().length / rowsPerPage);

        if (currentPage < totalPages) {
            currentPage++;
            renderMarkets();
        }
    });

    // Render the market data after the skeleton preview.
    renderMarkets();
}
