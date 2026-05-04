import { isLoggedIn, getUser, isAdmin, logout, apiRequest, escapeHtml } from "./api.js";
import { getCurrentLang, getLanguageInfo, getSupportedLanguages, setLanguage, t, translatePage } from "./i18n.js";
import { getCurrentRegion, getRegions, getRegionInfo, normalizeSearch, setRegion } from "./regions.js";

function renderLanguageOptions() {
  const currentLang = getCurrentLang();
  return getSupportedLanguages().map(l => `
    <button class="lang-option ${l.code === currentLang ? 'active' : ''}"
            data-lang-code="${escapeHtml(l.code)}"
            data-lang-search="${escapeHtml(`${l.code} ${l.name}`)}"
            onclick="switchLanguage('${escapeHtml(l.code)}')">
      <span class="lang-option-flag">${escapeHtml(l.flag)}</span>
      <span class="lang-option-name">${escapeHtml(l.name)}</span>
      <span class="lang-option-code">${escapeHtml(l.code.toUpperCase())}</span>
    </button>
  `).join("");
}

export function renderNav(activePage = "") {
  const user = getUser();
  const loggedIn = isLoggedIn();
  const inPagesDir = window.location.pathname.includes("/pages/");
  const inIlanDir = window.location.pathname.startsWith("/ilan/");
  const rootPrefix = (inPagesDir || inIlanDir) ? "../" : "./";
  const pagesPrefix = (inPagesDir || inIlanDir) ? (inIlanDir ? "../pages/" : "./") : "./pages/";

  const currentLang = getCurrentLang();
  const currentLangInfo = getLanguageInfo(currentLang);

  const currentRegion = getCurrentRegion();
  const regions = getRegions();
  const regionInfo = getRegionInfo(currentRegion);
  const userFirstName = escapeHtml(user?.name?.split(" ")[0] || "Profil");

  const links = [
    { href: `${rootPrefix}index.html`, label: t("home"), key: "home" },
    { href: `${pagesPrefix}listings.html?category=property`, label: t("property"), key: "property" },
    { href: `${pagesPrefix}listings.html?category=vehicle`, label: t("vehicle"), key: "vehicle" }
  ];

  const navLinks = links.map((link) =>
    `<li><a href="${link.href}" class="${activePage === link.key ? "active" : ""}" data-i18n="${link.key}">${link.label}</a></li>`
  ).join("");

  // Language switcher
  const langSwitcher = `
    <div class="lang-switcher">
      <button class="lang-switcher-btn" onclick="toggleLangDropdown()">
        <span class="lang-current-flag">${escapeHtml(currentLangInfo.flag)}</span>
        <span class="lang-current-code">${escapeHtml(currentLangInfo.code.toUpperCase())}</span>
        <span>▾</span>
      </button>
      <div class="lang-dropdown hidden" id="langDropdown">
        <input class="lang-search" id="langSearch" type="search" placeholder="Dil ara..." oninput="filterLangOptions(this.value)" onclick="event.stopPropagation()"/>
        <div class="lang-options-scroll">
          ${renderLanguageOptions()}
        </div>
      </div>
    </div>
  `;

  // Region selector
  const regionSelector = `
    <div class="region-selector">
      <button class="region-selector-btn" onclick="toggleRegionDropdown()">
        <span>${escapeHtml(regionInfo.flag)}</span>
        <span>${escapeHtml(regionInfo.code)}</span>
        <span>▾</span>
      </button>
      <div class="region-dropdown hidden" id="regionDropdown">
        <input class="region-search" id="regionSearch" type="search" placeholder="Ulke ara..." oninput="filterRegionOptions(this.value)" onclick="event.stopPropagation()"/>
        <div class="region-options-scroll">
        ${regions.map(r => `
          <button class="region-option ${r.code === currentRegion ? 'active' : ''}" 
                  data-region-search="${escapeHtml(`${r.code} ${r.name} ${r.currency}`)}"
                  onclick="selectRegion('${r.code}')">
            <span>${escapeHtml(r.flag)}</span>
            <span>${escapeHtml(r.name)}</span>
            <span style="color:var(--text3);font-size:12px">${escapeHtml(r.code)}</span>
          </button>
        `).join("")}
        </div>
      </div>
    </div>
  `;

  // Messages link with badge
  const msgLink = loggedIn ? `
    <a href="${pagesPrefix}messages.html" class="nav-msg-link">
      💬 <span id="navMsgBadge"></span>
    </a>
  ` : "";

  const authArea = loggedIn
    ? `<div class="nav-auth-area">
      <div class="nav-user" onclick="toggleUserMenu()">
        <span>${userFirstName}</span>
        <span>▾</span>
      </div>
      <div id="userMenu" class="user-menu hidden">
        <a href="${pagesPrefix}profile.html" data-i18n="profile">${t("profile")}</a>
        <a href="${pagesPrefix}my-listings.html" data-i18n="my_listings">${t("my_listings")}</a>
        <a href="${pagesPrefix}favorites.html" data-i18n="favorites">${t("favorites")}</a>
        <a href="${pagesPrefix}messages.html" data-i18n="messages">${t("messages")}</a>
        ${isAdmin() ? `<a href="${pagesPrefix}admin.html" data-i18n="admin_panel">${t("admin_panel")}</a>` : ""}
        <div class="user-menu-divider"></div>
        <a href="#" onclick="handleLogout(event)" data-i18n="logout">${t("logout")}</a>
      </div>
    </div>`
    : `<div class="nav-auth-area">
        <a href="${pagesPrefix}login.html" class="btn btn-secondary btn-sm" data-i18n="login">${t("login")}</a>
        <a href="${pagesPrefix}register.html" class="btn btn-primary btn-sm" data-i18n="register">${t("register")}</a>
      </div>`;

  const mobileAuthLinks = loggedIn
    ? `
      <a href="${pagesPrefix}profile.html" data-i18n="profile">${t("profile")}</a>
      <a href="${pagesPrefix}my-listings.html" data-i18n="my_listings">${t("my_listings")}</a>
      <a href="${pagesPrefix}favorites.html" data-i18n="favorites">${t("favorites")}</a>
      <a href="${pagesPrefix}messages.html" data-i18n="messages">${t("messages")}</a>
      ${isAdmin() ? `<a href="${pagesPrefix}admin.html" data-i18n="admin_panel">${t("admin_panel")}</a>` : ""}
      <a href="#" onclick="handleLogout(event)" data-i18n="logout">${t("logout")}</a>
    `
    : `
      <a href="${pagesPrefix}login.html" data-i18n="login">${t("login")}</a>
      <a href="${pagesPrefix}register.html" data-i18n="register">${t("register")}</a>
    `;

  const mobileMenuLinks = links.map((link) =>
    `<a href="${link.href}" class="${activePage === link.key ? "active" : ""}" data-i18n="${link.key}">${link.label}</a>`
  ).join("");

  return `
    <header class="site-header">
      <div class="container nav-inner">
        <a href="${rootPrefix}index.html" class="logo notranslate" translate="no">ilan<span>Up</span></a>
        <nav>
          <ul class="nav-links">${navLinks}</ul>
        </nav>
        <div class="nav-actions" style="position:relative">
          ${regionSelector}
          ${langSwitcher}
          ${msgLink}
          ${authArea}
          <a href="${loggedIn ? `${pagesPrefix}add-listing.html` : `${pagesPrefix}login.html`}" class="btn btn-primary btn-sm" data-i18n="add_listing">${t("add_listing")}</a>
        </div>
        <button class="mobile-menu-btn" type="button" onclick="toggleMobileMenu()" aria-label="Menu">
          <span></span><span></span><span></span>
        </button>
        <div class="mobile-menu hidden" id="mobileMenu">
          <div class="mobile-menu-section">
            ${mobileMenuLinks}
          </div>
          <div class="mobile-menu-section">
            ${mobileAuthLinks}
            <a href="${loggedIn ? `${pagesPrefix}add-listing.html` : `${pagesPrefix}login.html`}" class="mobile-menu-primary" data-i18n="add_listing">${t("add_listing")}</a>
          </div>
        </div>
      </div>
    </header>

    <!-- MOBILE BOTTOM NAV -->
    <nav class="mobile-bottom-nav">
      <a href="${rootPrefix}index.html" class="bottom-nav-item ${activePage === 'home' ? 'active' : ''}">
        <span class="bottom-nav-icon">🏠</span>
        <span class="bottom-nav-label" data-i18n="home">${t("home")}</span>
      </a>
      <a href="${pagesPrefix}listings.html" class="bottom-nav-item ${['property', 'vehicle'].includes(activePage) ? 'active' : ''}">
        <span class="bottom-nav-icon">🔍</span>
        <span class="bottom-nav-label" data-i18n="search">Arama</span>
      </a>
      <a href="${loggedIn ? `${pagesPrefix}add-listing.html` : `${pagesPrefix}login.html`}" class="bottom-nav-item add-btn-item">
        <div class="bottom-nav-add-btn">➕</div>
      </a>
      <a href="${loggedIn ? `${pagesPrefix}messages.html` : `${pagesPrefix}login.html`}" class="bottom-nav-item ${activePage === 'messages' ? 'active' : ''}">
        <span class="bottom-nav-icon">💬<span id="navMsgBadgeBottom" class="bottom-msg-badge hidden"></span></span>
        <span class="bottom-nav-label" data-i18n="messages">${t("messages")}</span>
      </a>
      <a href="${loggedIn ? `${pagesPrefix}profile.html` : `${pagesPrefix}login.html`}" class="bottom-nav-item ${activePage === 'profile' ? 'active' : ''}">
        <span class="bottom-nav-icon">👤</span>
        <span class="bottom-nav-label" data-i18n="profile">${t("profile")}</span>
      </a>
    </nav>

    <style>
      .user-menu {
        position:absolute;
        top:calc(100% + 8px);
        right:80px;
        background:var(--bg2);
        border:1px solid var(--border2);
        border-radius:14px;
        padding:8px;
        min-width:200px;
        z-index:200;
        box-shadow:var(--shadow);
      }
      .user-menu a {
        display:flex;
        align-items:center;
        gap:10px;
        padding:10px 14px;
        border-radius:10px;
        font-size:14px;
        color:var(--text2);
        transition:all .15s;
      }
      .user-menu a:hover { background:var(--bg3); color:var(--text); }
      .user-menu-divider { height:1px; background:var(--border); margin:6px 0; }
      .hidden { display:none!important; }

      .mobile-bottom-nav { display: none; }
      @media (max-width: 768px) {
        .mobile-bottom-nav {
          display: flex;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: rgba(15, 17, 23, 0.95);
          backdrop-filter: blur(10px);
          border-top: 1px solid var(--border);
          z-index: 999;
          justify-content: space-around;
          align-items: center;
          padding: 8px 10px;
          height: 64px;
          padding-bottom: env(safe-area-inset-bottom, 8px);
        }
        body { padding-bottom: 70px; } /* Create space for bottom nav */
        
        .bottom-nav-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: var(--text3);
          text-decoration: none;
          font-family: 'DM Sans', sans-serif;
          min-width: 60px;
          transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .bottom-nav-item:active { transform: scale(0.92); }
        .bottom-nav-item.active { color: var(--accent); }
        .bottom-nav-icon { 
          font-size: 22px; 
          position: relative; 
          padding: 4px 16px;
          border-radius: 14px;
          transition: all 0.3s ease;
          margin-bottom: 2px;
        }
        .bottom-nav-item.active .bottom-nav-icon {
          background: rgba(0, 232, 122, 0.15);
        }
        .bottom-nav-label { font-size: 10px; font-weight: 600; }
        
        .add-btn-item { transform: translateY(-16px); }
        .bottom-nav-add-btn {
          width: 48px;
          height: 48px;
          background: var(--accent);
          color: #020f06;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          box-shadow: 0 4px 16px rgba(0,232,122,.3);
          border: 4px solid var(--bg);
        }
        .bottom-msg-badge {
          position: absolute;
          top: -4px;
          right: -8px;
          width: 14px;
          height: 14px;
          background: var(--red);
          border-radius: 50%;
          border: 2px solid var(--bg2);
        }
        .bottom-msg-badge:not(:empty) { display: block !important; }
      }
    </style>
  `;
}

// Load unread message count
async function loadUnreadBadge() {
  if (!isLoggedIn()) return;
  try {
    const { count } = await apiRequest("/messages/unread-count");
    const badge = document.getElementById("navMsgBadge");
    const badgeBottom = document.getElementById("navMsgBadgeBottom");
    if (badge) {
      badge.innerHTML = count > 0 ? `<span class="nav-badge">${count}</span>` : "";
    }
    if (badgeBottom) {
      if (count > 0) {
        badgeBottom.classList.remove("hidden");
      } else {
        badgeBottom.classList.add("hidden");
      }
    }
  } catch { }
}

window.toggleUserMenu = function () {
  const menu = document.getElementById("userMenu");
  if (menu) menu.classList.toggle("hidden");
};

window.toggleMobileMenu = function () {
  const menu = document.getElementById("mobileMenu");
  if (menu) menu.classList.toggle("hidden");
};

window.handleLogout = function (e) {
  e.preventDefault();
  logout();
};

window.toggleLangDropdown = function () {
  const dd = document.getElementById("langDropdown");
  if (dd) {
    dd.classList.toggle("hidden");
    if (!dd.classList.contains("hidden")) {
      setTimeout(() => document.getElementById("langSearch")?.focus(), 0);
    }
  }
  // Close region dropdown
  const rd = document.getElementById("regionDropdown");
  if (rd) rd.classList.add("hidden");
};

window.switchLanguage = async function (code) {
  await setLanguage(code);
  const info = getLanguageInfo(code);
  const flag = document.querySelector(".lang-current-flag");
  const currentCode = document.querySelector(".lang-current-code");
  if (flag) flag.textContent = info.flag;
  if (currentCode) currentCode.textContent = info.code.toUpperCase();
  document.querySelectorAll(".lang-option").forEach((button) => {
    button.classList.toggle("active", button.dataset.langCode === info.code);
  });
  const dd = document.getElementById("langDropdown");
  if (dd) dd.classList.add("hidden");
  translatePage();
};

window.filterLangOptions = function (value) {
  const needle = normalizeSearch(value);
  document.querySelectorAll("#langDropdown .lang-option").forEach((button) => {
    const haystack = normalizeSearch(button.dataset.langSearch || "");
    button.hidden = !!needle && !haystack.includes(needle);
  });
};

window.toggleRegionDropdown = function () {
  const dd = document.getElementById("regionDropdown");
  if (dd) {
    dd.classList.toggle("hidden");
    if (!dd.classList.contains("hidden")) {
      setTimeout(() => document.getElementById("regionSearch")?.focus(), 0);
    }
  }
  // Close lang dropdown
  const ld = document.getElementById("langDropdown");
  if (ld) ld.classList.add("hidden");
};

window.filterRegionOptions = function (value) {
  const needle = normalizeSearch(value);
  document.querySelectorAll("#regionDropdown .region-option").forEach((button) => {
    const haystack = normalizeSearch(button.dataset.regionSearch || "");
    button.hidden = !!needle && !haystack.includes(needle);
  });
};

window.selectRegion = function (code) {
  setRegion(code);
  const dd = document.getElementById("regionDropdown");
  if (dd) dd.classList.add("hidden");
  window.location.reload();
};

document.addEventListener("click", (e) => {
  const menu = document.getElementById("userMenu");
  if (menu && !menu.classList.contains("hidden")) {
    if (!e.target.closest(".nav-user") && !e.target.closest(".user-menu")) {
      menu.classList.add("hidden");
    }
  }
  const langDd = document.getElementById("langDropdown");
  if (langDd && !langDd.classList.contains("hidden")) {
    if (!e.target.closest(".lang-switcher")) langDd.classList.add("hidden");
  }
  const regDd = document.getElementById("regionDropdown");
  if (regDd && !regDd.classList.contains("hidden")) {
    if (!e.target.closest(".region-selector")) regDd.classList.add("hidden");
  }
  const mobileMenu = document.getElementById("mobileMenu");
  if (mobileMenu && !mobileMenu.classList.contains("hidden")) {
    if (!e.target.closest(".mobile-menu") && !e.target.closest(".mobile-menu-btn")) {
      mobileMenu.classList.add("hidden");
    }
  }
});

document.addEventListener("i18n:languages-updated", () => {
  const scroller = document.querySelector("#langDropdown .lang-options-scroll");
  if (!scroller) return;
  scroller.innerHTML = renderLanguageOptions();
  const search = document.getElementById("langSearch");
  if (search?.value) window.filterLangOptions(search.value);
});

// Auto-load badge on DOM ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadUnreadBadge);
} else {
  setTimeout(loadUnreadBadge, 100);
}
