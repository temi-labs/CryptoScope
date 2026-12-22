
// MOBILE NAVIGATION

const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.getElementById("sidebar");
const menuBackdrop = document.getElementById("menu-backdrop");

function openMenu() {
    sidebar.classList.add("menu-open");
    menuToggle.classList.add("menu-active");
    menuBackdrop.classList.add("backdrop-visible");

    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close navigation menu");

    document.body.classList.add("menu-locked");
}

function closeMenu() {
    sidebar.classList.remove("menu-open");
    menuToggle.classList.remove("menu-active");
    menuBackdrop.classList.remove("backdrop-visible");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");

    document.body.classList.remove("menu-locked");
}

if (menuToggle && sidebar && menuBackdrop) {

    menuToggle.addEventListener("click", () => {
        const isOpen = sidebar.classList.contains("menu-open");

        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    menuBackdrop.addEventListener("click", closeMenu);

    sidebar.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeMenu();
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 700) {
            closeMenu();
        }
    });
}


// PAGE PRELOADER

window.addEventListener("load", () => {
    const preloader = document.getElementById("preloader");

    if (preloader) {
        preloader.classList.add("preloader-hidden");

        setTimeout(() => {
            preloader.remove();
        }, 500);
    }
});


// SUBTLE DESKTOP MOUSE SPOTLIGHT

const supportsMouse = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
).matches;

if (supportsMouse) {
    let mouseFrame;

    document.addEventListener("pointermove", event => {
        if (mouseFrame) return;

        mouseFrame = requestAnimationFrame(() => {
            document.documentElement.style.setProperty(
                "--mouse-x",
                `${event.clientX}px`
            );

            document.documentElement.style.setProperty(
                "--mouse-y",
                `${event.clientY}px`
            );

            mouseFrame = null;
        });
    });
}




// ======================================
// CRYPTOSCOPE - DARK MODE
// ======================================

const themeToggle = document.getElementById("theme-toggle");
const rootElement = document.documentElement;

function applyTheme(theme) {
    rootElement.setAttribute("data-theme", theme);

    if (themeToggle) {
        themeToggle.checked = theme === "dark";

        themeToggle.setAttribute(
            "aria-label",
            theme === "dark" ? "Disable dark mode" : "Enable dark mode"
        );
    }
}

// Load the saved theme
let savedTheme = "light";

try {
    savedTheme = localStorage.getItem("cryptoscope-theme") || "light";
} catch (error) {
    console.warn("Theme preference storage unavailable.");
}

applyTheme(savedTheme);


// Listen for switch changes
let themeTransitionTimer;

if (themeToggle) {
     themeToggle.addEventListener("change", () => {
        const selectedTheme = themeToggle.checked ? "dark" : "light";

        applyTheme(selectedTheme);

        try {
            localStorage.setItem("cryptoscope-theme", selectedTheme);
        } catch (error) {
            console.warn("Could not save theme preference.");
        }
    });
}


// ======================================
// CRYPTOSCOPE - ACCOUNT DROPDOWN
// ======================================

const accountMenuToggle = document.getElementById("account-menu-toggle");
const accountDropdown = document.getElementById("account-dropdown");

if (accountMenuToggle && accountDropdown) {

    function closeAccountDropdown() {
        accountDropdown.classList.remove("open");
        accountMenuToggle.setAttribute("aria-expanded", "false");
    }

    accountMenuToggle.addEventListener("click", event => {
        event.stopPropagation();

        const isOpen = accountDropdown.classList.contains("open");

        accountDropdown.classList.toggle("open", !isOpen);
        accountMenuToggle.setAttribute("aria-expanded", String(!isOpen));
    });

    // Close when clicking outside
    document.addEventListener("click", event => {
        if (!event.target.closest(".account-menu")) {
            closeAccountDropdown();
        }
    });

    // Close with Escape
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeAccountDropdown();
            accountMenuToggle.focus();
        }
    });
}
