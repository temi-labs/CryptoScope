document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("category-search");
    const sortSelect = document.getElementById("category-sort");
    const tableBody = document.getElementById("categories-table-body");

    const categories = window.categoriesData || [];
    const categoriesGrid = document.getElementById("categories-grid");

    if (!searchInput || !sortSelect || !tableBody) return;

    const formatMarketCap = value => {
        if (value >= 1e12) {
            return `$${(value / 1e12).toFixed(2)}T`;
        }

        if (value >= 1e9) {
            return `$${(value / 1e9).toFixed(2)}B`;
        }

        if (value >= 1e6) {
            return `$${(value / 1e6).toFixed(2)}M`;
        }

        return `$${value.toLocaleString("en-US", {
            maximumFractionDigits: 2
        })}`;
    };

    const formatChange = value => {
        return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
    };

    function renderPopularCategories() {
        if (!categoriesGrid || !categories.length) return;

        const popularCategories = categories.slice(0, 6);

        categoriesGrid.innerHTML = popularCategories.map(category => {
            const change = category.market_cap_change_24h || 0;
            const marketCap = category.market_cap || 0;

            const description = category.content ||
                "Explore this cryptocurrency market sector.";

            const coinImages = (category.top_3_coins || [])
                .slice(0, 3)
                .map(image => `
                    <img src="${image}" alt="Top cryptocurrency"
                        width="22" height="22" loading="lazy">
                `)
                .join("");

            return `
                <article class="category-card">
                    <div class="category-card-top">
                        <div class="category-icon infrastructure">
                            <i data-lucide="layers"></i>
                        </div>

                        <span class="${change >= 0 ? "positive" : "negative"}">
                            ${formatChange(change)}
                        </span>
                    </div>

                    <h4>${category.name}</h4>

                    <p>${description}</p>

                    <div class="category-card-bottom">
                        <span>Market Cap</span>
                        <strong>${formatMarketCap(marketCap)}</strong>
                    </div>

                    <div class="category-card-coins">
                        ${coinImages}
                    </div>
                </article>
            `;
        }).join("");

        if (window.lucide) {
            lucide.createIcons();
        }
    }

    function renderCategorySummary() {
        const totalElement = document.getElementById("total-categories");
        const largestElement = document.getElementById("largest-category");
        const largestCapElement = document.getElementById("largest-category-cap");
        const topElement = document.getElementById("top-performing-category");
        const topChangeElement = document.getElementById("top-performing-change");

        if (!categories.length) {
            totalElement.textContent = "--";
            largestElement.textContent = "--";
            largestCapElement.textContent = "Market Cap: --";
            topElement.textContent = "--";
            topChangeElement.textContent = "24h change: --";
            return;
        }

        const largestCategory = [...categories].sort(
            (a, b) => (b.market_cap || 0) - (a.market_cap || 0)
        )[0];

        const topPerforming = [...categories].sort(
            (a, b) =>
                (b.market_cap_change_24h || 0) -
                (a.market_cap_change_24h || 0)
        )[0];

        totalElement.textContent = categories.length;

        largestElement.textContent = largestCategory.name;
        largestCapElement.textContent =
            `Market Cap: ${formatMarketCap(largestCategory.market_cap || 0)}`;

        topElement.textContent = topPerforming.name;

        const change = topPerforming.market_cap_change_24h || 0;

        topChangeElement.textContent =
            `${formatChange(change)} (24h)`;

        topChangeElement.className =
            change >= 0 ? "positive" : "negative";
    }

    function renderCategories() {
        tableBody.innerHTML = "";

        if (!categories.length) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="categories-empty">
                        ${window.categoriesApiError
                            ? "Unable to load cryptocurrency categories."
                            : "No category data available."}
                    </td>
                </tr>
            `;
            return;
        }

        categories.forEach(category => {
            const marketCap = category.market_cap || 0;
            const change = category.market_cap_change_24h || 0;

            const topCoin = category.top_3_coins_id?.[0] || "N/A";

            const row = document.createElement("tr");

            row.dataset.name = category.name;
            row.dataset.marketcap = marketCap;
            row.dataset.change = change;

            row.innerHTML = `
                <td><strong>${category.name}</strong></td>
                <td>${formatMarketCap(marketCap)}</td>
                <td class="${change >= 0 ? "positive" : "negative"}">
                    ${formatChange(change)}
                </td>
                <td>${topCoin}</td>
            `;

            tableBody.appendChild(row);
        });


        renderPopularCategories();
        renderCategorySummary();
        updateCategories();
        
    }

    function updateCategories() {
        const searchTerm = searchInput.value.trim().toLowerCase();
        const sortType = sortSelect.value;

        const rows = Array.from(tableBody.querySelectorAll("tr"));

        const filteredRows = rows.filter(row =>
            row.dataset.name.toLowerCase().includes(searchTerm)
        );

        filteredRows.sort((a, b) => {
            if (sortType === "name") {
                return a.dataset.name.localeCompare(b.dataset.name);
            }

            if (sortType === "change") {
                return Number(b.dataset.change) - Number(a.dataset.change);
            }

            return Number(b.dataset.marketcap) - Number(a.dataset.marketcap);
        });

        rows.forEach(row => {
            row.hidden = true;
        });

        filteredRows.slice(0, 15).forEach(row => {
            row.hidden = false;
            tableBody.appendChild(row);
        });
    }

    searchInput.addEventListener("input", updateCategories);
    sortSelect.addEventListener("change", updateCategories);

    renderCategories();
});