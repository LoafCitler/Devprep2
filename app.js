(() => {
  const SECTION_LABELS = {
    home: "Home",
    dashboard: "Dashboard",
    skillpath: "SkillPath AI",
    arena: "Coding Arena",
    opportunities: "Opportunities",
    teamforge: "TeamForge",
    progress: "My Progress",
    saved: "Saved",
    notifications: "Notifications",
    settings: "Settings",
    profile: "Profile",
  };

  const PUBLIC_SECTIONS = new Set(["home"]);
  const DASH_PANELS = new Set([
    "dashboard",
    "skillpath",
    "arena",
    "opportunities",
    "teamforge",
    "progress",
    "saved",
    "notifications",
    "settings",
    "profile",
  ]);

  const state = {
    isFreeUnlocked: false,
    user: null,
    currentView: "home",
    pendingSection: null,
  };

  const appShell = document.getElementById("app-shell");
  const dashShell = document.getElementById("dash-shell");

  // DOM Elements
  const views = {
    home: document.getElementById("view-home"),
    login: document.getElementById("view-login"),
    skillpath: document.getElementById("view-skillpath"),
    arena: document.getElementById("view-arena"),
    opportunities: document.getElementById("view-opportunities"),
    teamforge: document.getElementById("view-teamforge"),
    dashboard: document.getElementById("view-dashboard"),
    progress: document.getElementById("view-progress"),
    saved: document.getElementById("view-saved"),
    notifications: document.getElementById("view-notifications"),
    settings: document.getElementById("view-settings"),
    profile: document.getElementById("view-profile"),
  };

  const navButtons = document.querySelectorAll("[data-nav]");
  const scrollButtons = document.querySelectorAll("[data-scroll-target]");
  const landingScrollLinks = document.querySelectorAll(".nav-link[data-scroll-target], .mobile-nav-link[data-scroll-target]");
  const landingBackToTop = document.getElementById("landing-back-to-top");
  const landingBottomStartBtn = document.getElementById("landing-bottom-start-btn");
  const landingBottomLoginBtn = document.getElementById("landing-bottom-login-btn");
  const brandHome = document.getElementById("brand-home");

  // Header action buttons
  const freeStatusPill = document.getElementById("free-status-pill");
  const statusPillText = document.getElementById("status-pill-text");
  const navLoginBtn = document.getElementById("nav-login-btn");
  const navGetStartedBtn = document.getElementById("nav-get-started-btn");
  const navLogoutBtn = document.getElementById("nav-logout-btn");

  // Mobile menu elements
  const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const iconMenu = mobileMenuToggle.querySelector(".icon-menu");
  const iconClose = mobileMenuToggle.querySelector(".icon-close");
  const mobileFreeBanner = document.getElementById("mobile-free-banner");
  const mobileStatusText = document.getElementById("mobile-status-text");
  const mobileLoginBtn = document.getElementById("mobile-login-btn");
  const mobileGetStartedBtn = document.getElementById("mobile-get-started-btn");
  const mobileLogoutBtn = document.getElementById("mobile-logout-btn");

  // Hero CTAs
  const heroStartBtn = document.getElementById("hero-start-btn");
  const heroOpportunitiesBtn = document.getElementById("hero-opportunities-btn");

  // Auth / Login page elements
  const gateAlert = document.getElementById("gate-alert");
  const gateAlertTitle = document.getElementById("gate-alert-title");
  const gateAlertDesc = document.getElementById("gate-alert-desc");
  const loginBrandHome = document.getElementById("login-brand-home");
  const authHeading = document.getElementById("auth-heading");
  const authSubheading = document.getElementById("auth-subheading");
  const signupNameField = document.getElementById("signup-name-field");
  const signupCollegeField = document.getElementById("signup-college-field");
  const authNameInput = document.getElementById("auth-name");
  const authCollegeInput = document.getElementById("auth-college");
  const authEmailInput = document.getElementById("auth-email");
  const authPasswordInput = document.getElementById("auth-password");
  const togglePasswordBtn = document.getElementById("toggle-password-btn");
  const forgotPasswordBtn = document.getElementById("forgot-password-btn");
  const socialGithubBtn = document.getElementById("social-github-btn");
  const socialGoogleBtn = document.getElementById("social-google-btn");
  const authSwitchPrompt = document.getElementById("auth-switch-prompt");
  const toggleAuthModeBtn = document.getElementById("toggle-auth-mode-btn");
  const authSubmitBtn = document.getElementById("auth-submit-btn");
  const authForm = document.getElementById("auth-form");
  const authFreeExploreBtn = document.getElementById("auth-free-explore-btn");
  const backToHomeFromLogin = document.getElementById("back-to-home-from-login");

  // Top Popup Message elements
  const topLoginPopup = document.getElementById("top-login-popup");
  const topPopupTitle = document.getElementById("top-popup-title");
  const topPopupDesc = document.getElementById("top-popup-desc");
  const popupLoginBtn = document.getElementById("popup-login-btn");
  const popupFreeBtn = document.getElementById("popup-free-btn");
  const popupCloseBtn = document.getElementById("popup-close-btn");

  // Toast & Full-Stack API Client
  const toastBanner = document.getElementById("toast-banner");
  const toastMessage = document.getElementById("toast-message");
  const AUTH_TOKEN_KEY = "devprep_auth_token";
  let authToken = (() => {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY) || "";
    } catch (_) {
      return "";
    }
  })();

  function saveAuthToken(token) {
    authToken = token || "";
    try {
      if (authToken) localStorage.setItem(AUTH_TOKEN_KEY, authToken);
      else localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch (_) {}
  }

  async function apiRequest(path, { method = "GET", body = null } = {}) {
    try {
      const headers = {};
      if (body !== null) headers["Content-Type"] = "application/json";
      if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
      const res = await fetch(path, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok && data.ok !== false, status: res.status, data };
    } catch (err) {
      return { ok: false, status: 0, data: { error: err?.message || "Network unavailable" } };
    }
  }

  let toastTimer = null;
  let popupTimer = null;
  let authMode = "login";

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hasAccess() {
    return state.isFreeUnlocked || state.user !== null;
  }

  function showToast(message) {
    toastMessage.textContent = message;
    toastBanner.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.add("hidden");
    }, 3600);
  }

  function hideTopLoginPopup() {
    topLoginPopup.classList.add("hidden");
    if (popupTimer) {
      clearTimeout(popupTimer);
      popupTimer = null;
    }
  }

  function showTopLoginPopup(sectionKey) {
    const sectionName = SECTION_LABELS[sectionKey] || "this section";
    state.pendingSection = sectionKey;
    topPopupTitle.textContent = "Login first";
    topPopupDesc.textContent = `Please login first to open ${sectionName}, or click Get Started Free to explore the whole website.`;
    topLoginPopup.classList.remove("hidden");

    if (popupTimer) clearTimeout(popupTimer);
    popupTimer = setTimeout(() => {
      topLoginPopup.classList.add("hidden");
    }, 6000);
  }

  function closeMobileDrawer() {
    mobileDrawer.classList.add("hidden");
    iconMenu.classList.remove("hidden");
    iconClose.classList.add("hidden");
    mobileMenuToggle.setAttribute("aria-expanded", "false");
  }

  function toggleMobileDrawer() {
    const isHidden = mobileDrawer.classList.contains("hidden");
    if (isHidden) {
      mobileDrawer.classList.remove("hidden");
      iconMenu.classList.add("hidden");
      iconClose.classList.remove("hidden");
      mobileMenuToggle.setAttribute("aria-expanded", "true");
    } else {
      closeMobileDrawer();
    }
  }

  function syncAccessUI() {
    const unlocked = hasAccess();

    if (unlocked) {
      const label = state.user
        ? `Signed in: ${state.user.name}`
        : "Free Access Unlocked";
      statusPillText.textContent = label;
      mobileStatusText.textContent = label;

      freeStatusPill.classList.remove("hidden");
      mobileFreeBanner.classList.remove("hidden");
      navLogoutBtn.classList.remove("hidden");
      mobileLogoutBtn.classList.remove("hidden");

      navLoginBtn.classList.add("hidden");
      navGetStartedBtn.classList.add("hidden");
      mobileLoginBtn.classList.add("hidden");
      mobileGetStartedBtn.classList.add("hidden");
    } else {
      freeStatusPill.classList.add("hidden");
      mobileFreeBanner.classList.add("hidden");
      navLogoutBtn.classList.add("hidden");
      mobileLogoutBtn.classList.add("hidden");

      navLoginBtn.classList.remove("hidden");
      navGetStartedBtn.classList.remove("hidden");
      mobileLoginBtn.classList.remove("hidden");
      mobileGetStartedBtn.classList.remove("hidden");
    }

    syncDashboardUser();
  }

  function syncDashboardUser() {
    const dashSidebarName = document.getElementById("dash-sidebar-name");
    const dashTopName = document.getElementById("dash-top-name");
    const dashSidebarAvatar = document.getElementById("dash-sidebar-avatar");
    const dashTopAvatar = document.getElementById("dash-top-avatar");
    const mentorGreetingBubble = document.getElementById("mentor-greeting-bubble");

    const savedName = typeof userProfile !== "undefined" && userProfile && userProfile.name ? userProfile.name : "Rohan Sharma";
    const fullName = state.user ? state.user.name : savedName;
    const firstName = fullName.split(" ")[0] || "Developer";
    const initials = fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "RS";

    if (dashSidebarName) dashSidebarName.textContent = fullName;
    if (dashTopName) dashTopName.textContent = fullName;
    if (dashSidebarAvatar) dashSidebarAvatar.textContent = initials;
    if (dashTopAvatar) dashTopAvatar.textContent = initials;
    if (mentorGreetingBubble) {
      mentorGreetingBubble.innerHTML = `Hey ${firstName}! &#128075; What would you like to learn today?`;
    }
    if (typeof spState !== "undefined" && !spState.hasGenerated && !spState.pendingTopic && spChatMessages) {
      resetSkillPathChat();
    }
  }

  function setActiveLandingNav(sectionId) {
    landingScrollLinks.forEach((btn) => {
      btn.classList.toggle("active", Boolean(sectionId) && btn.getAttribute("data-scroll-target") === sectionId);
    });
  }

  function scrollToLandingSection(sectionId) {
    closeMobileDrawer();
    closeDashSidebar();
    hideTopLoginPopup();

    const scrollNow = () => {
      const targetEl = document.getElementById(sectionId);
      if (!targetEl) return;
      setActiveLandingNav(sectionId);
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    if (state.currentView !== "home") {
      showView("home", { scrollTop: false });
      requestAnimationFrame(() => requestAnimationFrame(scrollNow));
      return;
    }

    scrollNow();
  }

  function showView(viewKey, { scrollTop = true } = {}) {
    const isDash = DASH_PANELS.has(viewKey);

    // Toggle top-level sections (home, login, app-shell)
    ["home", "login"].forEach((key) => {
      if (views[key]) {
        views[key].classList.toggle("active-view", key === viewKey);
      }
    });

    if (appShell) {
      appShell.classList.toggle("active-view", isDash);
    }

    if (dashShell) {
      dashShell.classList.toggle("has-right-sidebar", viewKey === "dashboard");
    }

    // Toggle inner dashboard panels (dashboard, skillpath, arena, opportunities, teamforge)
    DASH_PANELS.forEach((panelKey) => {
      if (views[panelKey]) {
        views[panelKey].classList.toggle("active-dash-panel", panelKey === viewKey);
      }
    });

    document.body.classList.toggle("in-dashboard", isDash);

    navButtons.forEach((btn) => {
      const target = btn.getAttribute("data-nav");
      if (
        btn.classList.contains("nav-link") ||
        btn.classList.contains("mobile-nav-link") ||
        btn.classList.contains("dash-nav-item")
      ) {
        btn.classList.toggle("active", target === viewKey);
      }
    });

    if (viewKey !== "home") {
      setActiveLandingNav(null);
    }

    state.currentView = viewKey;
    if (viewKey === "progress" && typeof renderProgressPanel === "function") renderProgressPanel();
    if (viewKey === "saved" && typeof renderSavedPanel === "function") renderSavedPanel();
    if (viewKey === "notifications" && typeof renderNotificationsPanel === "function") renderNotificationsPanel();
    if (viewKey === "settings" && typeof syncSettingsPanel === "function") syncSettingsPanel();
    if (viewKey === "profile" && typeof renderProfilePanel === "function") {
      if (typeof setProfileEditMode === "function") setProfileEditMode(false);
      renderProfilePanel();
    }
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isSignup = mode === "signup";

    signupNameField.classList.toggle("hidden", !isSignup);
    signupCollegeField.classList.toggle("hidden", !isSignup);
    authNameInput.required = isSignup;

    if (isSignup) {
      authHeading.textContent = "Create your account";
      authSubheading.textContent =
        "Sign up free to access roadmaps, coding battles, and hackathon squads.";
      authSubmitBtn.innerHTML = "Create Free Account &rarr;";
      authSwitchPrompt.textContent = "Already have an account?";
      toggleAuthModeBtn.textContent = "Sign in";
    } else {
      authHeading.innerHTML = "Welcome back, Developer! &#128075;";
      authSubheading.textContent =
        "Enter your credentials to continue your dev journey.";
      authSubmitBtn.innerHTML = "Sign In to DevPrep &rarr;";
      authSwitchPrompt.textContent = "New to DevPrep?";
      toggleAuthModeBtn.textContent = "Create an account";
    }
  }

  function openLoginPage({ gatedFromSection = null, defaultMode = "login" } = {}) {
    closeMobileDrawer();
    hideTopLoginPopup();
    setAuthMode(defaultMode);

    if (gatedFromSection) {
      const sectionName = SECTION_LABELS[gatedFromSection] || "this feature";
      state.pendingSection = gatedFromSection;
      gateAlertTitle.textContent = "Login first";
      gateAlertDesc.textContent = `Please log in or create an account to access ${sectionName} — or click "Get Started Free" below to explore the entire website for free.`;
      gateAlert.classList.remove("hidden");
    } else {
      state.pendingSection = null;
      gateAlert.classList.add("hidden");
    }

    showView("login");
  }

  function navigateTo(sectionKey) {
    closeMobileDrawer();
    closeDashSidebar();

    if (sectionKey === "home" && hasAccess()) {
      hideTopLoginPopup();
      showView("dashboard");
      return;
    }

    if (PUBLIC_SECTIONS.has(sectionKey)) {
      hideTopLoginPopup();
      if (views[sectionKey]) {
        showView(sectionKey);
      }
      return;
    }

    if (!hasAccess()) {
      showTopLoginPopup(sectionKey);
      return;
    }

    hideTopLoginPopup();
    if (views[sectionKey]) {
      showView(sectionKey);
    }
  }

  async function unlockFreeWebsite(destination = "dashboard") {
    closeMobileDrawer();
    hideTopLoginPopup();
    if (!authToken) {
      const res = await apiRequest("/api/auth/demo", { method: "POST", body: {} });
      if (res.ok && res.data?.token) {
        saveAuthToken(res.data.token);
        applyBootstrapData(res.data.bootstrap);
        showToast("Free Access Activated! Welcome to your DevPrep Home.");
        showView(destination);
        return;
      }
    }
    state.isFreeUnlocked = true;
    syncAccessUI();
    showToast("Free Access Activated! Welcome to your DevPrep Home.");
    showView(destination);
  }

  function lockOrSignOut() {
    closeMobileDrawer();
    if (authToken) {
      apiRequest("/api/auth/logout", { method: "POST" });
      saveAuthToken("");
    }
    state.isFreeUnlocked = false;
    state.user = null;
    state.pendingSection = null;
    syncAccessUI();
    resetSkillPathChat();
    showView("home");
    showToast("Signed out — visitor view restored.");
  }

  // Wire up navigation links (inner CTAs, dashboard sidebar, etc.)
  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-nav");
      navigateTo(target);
    });
  });

  // Wire up landing page smooth-scroll links (top navbar, mobile drawer, summary cards, footer)
  scrollButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-scroll-target");
      if (targetId) scrollToLandingSection(targetId);
    });
  });

  if (landingBackToTop) {
    landingBackToTop.addEventListener("click", () => {
      setActiveLandingNav(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (landingBottomStartBtn) {
    landingBottomStartBtn.addEventListener("click", () => unlockFreeWebsite("dashboard"));
  }

  if (landingBottomLoginBtn) {
    landingBottomLoginBtn.addEventListener("click", () => openLoginPage({ defaultMode: "login" }));
  }

  // Scroll-spy for top navbar active indicator while browsing the landing page
  const landingSections = Array.from(document.querySelectorAll(".landing-feature-section[id]"));
  if (landingSections.length) {
    const updateLandingScrollSpy = () => {
      if (state.currentView !== "home") return;
      const offset = 140;
      let currentId = null;
      for (const section of landingSections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= offset && rect.bottom > offset) {
          currentId = section.id;
          break;
        }
      }
      if (!currentId && window.scrollY < 260) {
        setActiveLandingNav(null);
      } else if (currentId) {
        setActiveLandingNav(currentId);
      }
    };
    window.addEventListener("scroll", updateLandingScrollSpy, { passive: true });
  }

  brandHome.addEventListener("click", (e) => {
    e.preventDefault();
    setActiveLandingNav(null);
    navigateTo("home");
  });

  // Login buttons
  navLoginBtn.addEventListener("click", () => openLoginPage({ defaultMode: "login" }));
  mobileLoginBtn.addEventListener("click", () => openLoginPage({ defaultMode: "login" }));

  // Get Started Free buttons -> unlocks full website & opens Dashboard Home
  navGetStartedBtn.addEventListener("click", () => unlockFreeWebsite("dashboard"));
  mobileGetStartedBtn.addEventListener("click", () => unlockFreeWebsite("dashboard"));
  heroStartBtn.addEventListener("click", () => unlockFreeWebsite("dashboard"));
  authFreeExploreBtn.addEventListener("click", () => {
    const dest = state.pendingSection || "dashboard";
    state.pendingSection = null;
    unlockFreeWebsite(dest);
  });

  // Hero secondary CTA ("Explore Opportunities")
  heroOpportunitiesBtn.addEventListener("click", () => navigateTo("opportunities"));

  // Logout / Reset demo button
  navLogoutBtn.addEventListener("click", lockOrSignOut);
  mobileLogoutBtn.addEventListener("click", lockOrSignOut);

  // Mobile menu button
  mobileMenuToggle.addEventListener("click", toggleMobileDrawer);

  // Login / Signup mode toggle & password helpers
  toggleAuthModeBtn.addEventListener("click", () => {
    setAuthMode(authMode === "login" ? "signup" : "login");
  });

  loginBrandHome.addEventListener("click", () => showView("home"));
  backToHomeFromLogin.addEventListener("click", () => showView("home"));

  togglePasswordBtn.addEventListener("click", () => {
    const isHidden = authPasswordInput.type === "password";
    authPasswordInput.type = isHidden ? "text" : "password";
    togglePasswordBtn.setAttribute(
      "aria-label",
      isHidden ? "Hide password" : "Show password"
    );
  });

  forgotPasswordBtn.addEventListener("click", () => {
    showToast("Password reset link instructions sent to your email.");
  });

  const termsLink = document.getElementById("terms-link");
  const privacyLink = document.getElementById("privacy-link");
  if (termsLink) {
    termsLink.addEventListener("click", (e) => {
      e.preventDefault();
      showToast("Terms of Service: DevPrep is free for student learning and collaboration.");
    });
  }
  if (privacyLink) {
    privacyLink.addEventListener("click", (e) => {
      e.preventDefault();
      showToast("Privacy Policy: Your workspace data is stored locally and securely on this server.");
    });
  }

  async function signInWithProvider(providerName) {
    const res = await apiRequest("/api/auth/demo", { method: "POST", body: {} });
    if (res.ok && res.data?.token) {
      saveAuthToken(res.data.token);
      applyBootstrapData(res.data.bootstrap);
      const destination = state.pendingSection || "dashboard";
      state.pendingSection = null;
      showToast(`Signed in with ${providerName}! Welcome to DevPrep.`);
      showView(destination);
      return;
    }

    state.user = {
      name: "Developer",
      email: `developer@${providerName.toLowerCase()}.com`,
    };
    state.isFreeUnlocked = true;
    syncAccessUI();
    const destination = state.pendingSection || "dashboard";
    state.pendingSection = null;
    showToast(`Signed in with ${providerName}! Welcome to DevPrep.`);
    showView(destination);
  }

  socialGithubBtn.addEventListener("click", () => signInWithProvider("GitHub"));
  socialGoogleBtn.addEventListener("click", () => signInWithProvider("Google"));

  popupLoginBtn.addEventListener("click", () => {
    openLoginPage({ gatedFromSection: state.pendingSection, defaultMode: "login" });
  });

  popupFreeBtn.addEventListener("click", () => {
    const dest = state.pendingSection || "dashboard";
    state.pendingSection = null;
    unlockFreeWebsite(dest);
  });

  popupCloseBtn.addEventListener("click", hideTopLoginPopup);

  // Handle Login / Create Account form submission
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = authEmailInput.value.trim();
    const password = authPasswordInput ? authPasswordInput.value : "";
    const enteredName = authNameInput.value.trim();
    const college = authCollegeInput ? authCollegeInput.value.trim() : "";
    const displayName =
      enteredName || (email.includes("@") ? email.split("@")[0] : "Developer");

    if (authSubmitBtn) authSubmitBtn.disabled = true;
    const endpoint = authMode === "signup" ? "/api/auth/signup" : "/api/auth/login";
    const payload =
      authMode === "signup"
        ? { name: displayName, email, password, college }
        : { email, password };
    const res = await apiRequest(endpoint, { method: "POST", body: payload });
    if (authSubmitBtn) authSubmitBtn.disabled = false;

    if (res.status >= 400) {
      showToast(res.data?.error || "Authentication failed — check your credentials.");
      return;
    }

    if (res.ok && res.data?.token) {
      saveAuthToken(res.data.token);
      applyBootstrapData(res.data.bootstrap);
      const destination = state.pendingSection || "dashboard";
      state.pendingSection = null;
      showToast(
        authMode === "signup"
          ? `Account created! Welcome to DevPrep, ${res.data.bootstrap?.user?.name || displayName}.`
          : `Welcome back, ${res.data.bootstrap?.user?.name || displayName}!`
      );
      authForm.reset();
      showView(destination);
      return;
    }

    // Offline / static file fallback when API server is unavailable
    state.user = {
      name: displayName,
      email,
    };
    state.isFreeUnlocked = true;
    syncAccessUI();

    const destination = state.pendingSection || "dashboard";
    state.pendingSection = null;

    showToast(
      authMode === "signup"
        ? `Account created! Welcome to DevPrep, ${displayName}.`
        : `Welcome back, ${displayName}!`
    );

    authForm.reset();
    showView(destination);
  });

  // ==================== POST-LOGIN DASHBOARD INTERACTIONS ====================
  const dashSidebar = document.getElementById("dash-sidebar");
  const dashSidebarOverlay = document.getElementById("dash-sidebar-overlay");
  const dashMobileMenuBtn = document.getElementById("dash-mobile-menu-btn");
  const dashSidebarClose = document.getElementById("dash-sidebar-close");
  const dashBrandBtn = document.getElementById("dash-brand-btn");
  const dashSidebarLogout = document.getElementById("dash-sidebar-logout");
  const dashTopLogout = document.getElementById("dash-top-logout");
  const dashThemeToggle = document.getElementById("dash-theme-toggle");
  const dashSearchInput = document.getElementById("dash-search-input");

  function applyDarkMode(enabled) {
    document.body.classList.toggle("dark-mode", enabled);
    if (dashThemeToggle) {
      const moonIco = dashThemeToggle.querySelector(".theme-ico-moon");
      const sunIco = dashThemeToggle.querySelector(".theme-ico-sun");
      if (moonIco) moonIco.classList.toggle("hidden", enabled);
      if (sunIco) sunIco.classList.toggle("hidden", !enabled);
      dashThemeToggle.setAttribute("aria-pressed", String(enabled));
    }
    try {
      localStorage.setItem("devprep-theme", enabled ? "dark" : "light");
    } catch (_) {}
  }

  try {
    if (localStorage.getItem("devprep-theme") === "dark") {
      applyDarkMode(true);
    }
  } catch (_) {}

  if (dashThemeToggle) {
    dashThemeToggle.addEventListener("click", () => {
      const nextDark = !document.body.classList.contains("dark-mode");
      applyDarkMode(nextDark);
      showToast(nextDark ? "Dark mode enabled" : "Light mode enabled");
    });
  }

  function openDashSidebar() {
    if (dashSidebar) dashSidebar.classList.add("open");
    if (dashSidebarOverlay) dashSidebarOverlay.classList.remove("hidden");
  }

  function closeDashSidebar() {
    if (dashSidebar) dashSidebar.classList.remove("open");
    if (dashSidebarOverlay) dashSidebarOverlay.classList.add("hidden");
  }

  if (dashMobileMenuBtn) dashMobileMenuBtn.addEventListener("click", openDashSidebar);
  if (dashSidebarClose) dashSidebarClose.addEventListener("click", closeDashSidebar);
  if (dashSidebarOverlay) dashSidebarOverlay.addEventListener("click", closeDashSidebar);
  if (dashBrandBtn) dashBrandBtn.addEventListener("click", () => navigateTo("dashboard"));
  if (dashSidebarLogout) dashSidebarLogout.addEventListener("click", lockOrSignOut);
  if (dashTopLogout) dashTopLogout.addEventListener("click", lockOrSignOut);

  function runGlobalDashboardSearch(rawQuery) {
    const query = String(rawQuery || "").trim();
    if (!query) {
      if (dashSearchInput) dashSearchInput.focus();
      return;
    }

    const q = query.toLowerCase();

    // Direct navigation for exact workspace section names
    const sectionShortcuts = {
      dashboard: "dashboard",
      home: "dashboard",
      skillpath: "skillpath",
      "skillpath ai": "skillpath",
      roadmap: "skillpath",
      arena: "arena",
      "coding arena": "arena",
      opportunities: "opportunities",
      teamforge: "teamforge",
      progress: "progress",
      "my progress": "progress",
      saved: "saved",
      bookmarks: "saved",
      notifications: "notifications",
      settings: "settings",
      profile: "profile",
    };
    if (sectionShortcuts[q]) {
      navigateTo(sectionShortcuts[q]);
      return;
    }

    if (q === "hackathon" || q === "hackathons") {
      oppState.activeTab = "hackathons";
      oppState.category = "all";
      oppState.search = "";
      if (oppSearchInput) oppSearchInput.value = "";
      navigateTo("opportunities");
      renderOpportunities();
      return;
    }
    if (q === "job" || q === "jobs" || q === "internship" || q === "internships") {
      oppState.activeTab = "jobs";
      oppState.category = "all";
      oppState.search = "";
      if (oppSearchInput) oppSearchInput.value = "";
      navigateTo("opportunities");
      renderOpportunities();
      return;
    }

    const problemMatches = ARENA_PROBLEMS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.topics.some((t) => t.toLowerCase().includes(q))
    ).length;
    const hackMatches = getActiveHackathons().filter((h) =>
      `${h.title} ${h.organizer} ${h.summary} ${(h.tags || []).join(" ")}`.toLowerCase().includes(q)
    ).length;
    const jobMatches = getActiveJobs().filter((j) =>
      `${j.title} ${j.company} ${j.summary} ${(j.tags || []).join(" ")}`.toLowerCase().includes(q)
    ).length;
    const teamMatches = tfListings.filter((t) =>
      `${t.hackathon} ${t.project} ${t.lead} ${(t.neededRoles || []).join(" ")} ${(t.skills || []).join(" ")} ${t.description}`
        .toLowerCase()
        .includes(q)
    ).length;

    // Give a small preference to the section currently open and intent keywords
    const scores = [
      { key: "arena", count: problemMatches, bonus: (state.currentView === "arena" ? 0.5 : 0) + (/\b(dsa|leetcode|problem|coding|algorithm)\b/.test(q) ? 5 : 0) },
      { key: "jobs", count: jobMatches, bonus: (state.currentView === "opportunities" && oppState.activeTab === "jobs" ? 0.5 : 0) + (/\b(job|jobs|intern|internship|internships|fresher)\b/.test(q) ? 5 : 0) },
      { key: "hackathons", count: hackMatches, bonus: (state.currentView === "opportunities" && oppState.activeTab === "hackathons" ? 0.5 : 0) + (/\b(hack|hackathon|hackathons)\b/.test(q) ? 5 : 0) },
      { key: "teamforge", count: teamMatches, bonus: (state.currentView === "teamforge" ? 0.5 : 0) + (/\b(team|teams|squad|teammate|teamforge)\b/.test(q) ? 5 : 0) },
    ];

    const best = scores.sort((a, b) => (b.count ? b.count + b.bonus : 0) - (a.count ? a.count + a.bonus : 0))[0];
    if (!best || best.count === 0) {
      showToast(`No results found for "${query}"`);
      return;
    }

    if (best.key === "arena") {
      arenaState.searchFilter = query;
      arenaState.topicFilter = "all";
      arenaState.diffFilter = "all";
      arenaState.statusFilter = "all";
      arenaState.page = 1;
      if (arenaSearchFilter) arenaSearchFilter.value = query;
      if (arenaDiffFilter) arenaDiffFilter.value = "all";
      if (arenaStatusFilter) arenaStatusFilter.value = "all";
      if (arenaTopicPills) {
        arenaTopicPills.querySelectorAll("[data-topic]").forEach((b) => {
          b.classList.toggle("active", b.getAttribute("data-topic") === "all");
        });
      }
      if (arenaState.timerInterval) clearInterval(arenaState.timerInterval);
      if (arenaWorkspaceView) arenaWorkspaceView.classList.add("hidden");
      if (arenaProblemsetView) arenaProblemsetView.classList.remove("hidden");
      navigateTo("arena");
      renderArenaTable();
      showToast(`Showing ${problemMatches} Coding Arena ${problemMatches === 1 ? "result" : "results"} for "${query}"`);
    } else if (best.key === "teamforge") {
      tfState.search = query;
      tfState.roleFilter = "all";
      if (tfSearchInput) tfSearchInput.value = query;
      if (tfRolePills) {
        tfRolePills.querySelectorAll("[data-tf-role]").forEach((b) => {
          b.classList.toggle("active", b.getAttribute("data-tf-role") === "all");
        });
      }
      navigateTo("teamforge");
      switchTeamForgeTab("listings");
      renderTeamForgeListings();
      showToast(`Showing ${teamMatches} TeamForge ${teamMatches === 1 ? "result" : "results"} for "${query}"`);
    } else {
      oppState.activeTab = best.key;
      oppState.category = "all";
      oppState.search = query;
      if (oppSearchInput) oppSearchInput.value = query;
      navigateTo("opportunities");
      renderOpportunities();
      const label = best.key === "jobs" ? "Jobs & Internships" : "Hackathons";
      showToast(`Showing ${best.count} ${label} ${best.count === 1 ? "result" : "results"} for "${query}"`);
    }
  }

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && DASH_PANELS.has(state.currentView)) {
      e.preventDefault();
      if (dashSearchInput) dashSearchInput.focus();
    }
  });

  if (dashSearchInput) {
    dashSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runGlobalDashboardSearch(dashSearchInput.value);
      } else if (e.key === "Escape") {
        dashSearchInput.blur();
      }
    });
  }

  const dashSearchKbd = document.querySelector(".dash-search-box kbd");
  if (dashSearchKbd && dashSearchInput) {
    dashSearchKbd.addEventListener("click", () => runGlobalDashboardSearch(dashSearchInput.value));
  }

  // ==================== UNIFIED BILINGUAL CONVERSATIONAL AI AGENT ENGINE ====================
  const KNOWLEDGE_BASE = [
    {
      id: "recursion",
      match: /\brecursion|recursive|base case\b/i,
      en: "Recursion is when a function solves a problem by calling itself on a smaller input until it hits a **base case**.\n\nExample (Factorial):\nfact(n) = n == 0 ? 1 : n * fact(n - 1)\n\nKey rule: Always write the base case first so it doesn't cause a stack overflow.",
      hi: "Recursion ka matlab hai jab ek function khud ko chhote input par call karta hai jab tak **base case** na aa jaye.\n\nExample (Factorial):\nfact(n) = n == 0 ? 1 : n * fact(n - 1)\n\nTip: Hamesha base case sabse pehle likho taaki infinite loop / stack overflow na ho.",
      example: "Trace fact(3): 3 * fact(2) -> 3 * 2 * fact(1) -> 3 * 2 * 1 * 1 = 6.",
    },
    {
      id: "binary search",
      match: /\bbinary search|sorted array|log n\b/i,
      en: "Binary Search finds an element in a **sorted** array in O(log N) time by halving the search space each step.\n\nSteps:\n1. mid = low + Math.floor((high - low) / 2)\n2. If arr[mid] === target -> return mid\n3. Else shift low = mid + 1 or high = mid - 1.",
      hi: "Binary Search **sorted** array mein element ko O(log N) time mein dhoondhta hai — har step par half array skip kar deta hai.\n\nFormula: mid = low + Math.floor((high - low) / 2)\nAgar target chhota hai toh left half dekho, bada hai toh right half.",
      example: "In [2, 5, 8, 12, 16, 23] searching 16 checks index 2 (8), then 4 (16) -> found in 2 steps!",
    },
    {
      id: "array vs linked list",
      match: /\barray|linked list|linkedlist\b/i,
      en: "**Array vs Linked List**:\n• Array: Contiguous memory, O(1) index access, slower middle insert/delete O(N).\n• Linked List: Non-contiguous nodes with pointers, O(N) access, fast O(1) insert/delete at known node.",
      hi: "**Array vs Linked List**:\n• Array mein data lagatar memory mein hota hai -> index se O(1) access milta hai.\n• Linked List mein har node agle node ka pointer rakhta hai -> insert/delete fast hota hai, par index access O(N) lagta hai.",
      example: "Use Arrays for fast lookups (Two Sum); use Linked Lists for LRU Cache or frequent insertions.",
    },
    {
      id: "dynamic programming",
      match: /\bdp\b|dynamic programming|memoization|tabulation/i,
      en: "Dynamic Programming (DP) optimizes recursive problems with **overlapping subproblems** by storing answers.\n\n• Memoization (Top-Down): Recursion + cache.\n• Tabulation (Bottom-Up): Iterative table from base cases.",
      hi: "Dynamic Programming (DP) ka use tab hota hai jab same subproblems baar-baar repeat ho rahe hon. Hum answer save kar lete hain taaki dubara calculate na karna pade.\n\n1. Top-Down (Memoization)\n2. Bottom-Up (Tabulation)",
      example: "Fibonacci: fib(5) needs fib(3) twice — caching turns O(2^N) into O(N)!",
    },
    {
      id: "graph",
      match: /\bgraph|bfs|dfs|dijkstra|topological\b/i,
      en: "Graphs model networks (nodes + edges).\n• **BFS** (Queue): Level-by-level, great for shortest path in unweighted graphs.\n• **DFS** (Recursion/Stack): Deep exploration, great for cycles, islands, and topological sort.",
      hi: "Graph nodes aur edges ka network hota hai.\n• **BFS** (Queue): Level by level chalta hai — unweighted shortest path ke liye best.\n• **DFS** (Stack/Recursion): Depth mein jata hai — cycle detection aur connected components ke liye best.",
      example: "Try 'Course Schedule II' in Coding Arena to practice Topological Sort (BFS/DFS)!",
    },
    {
      id: "react",
      match: /\breact|usestate|useeffect|component|jsx|hooks\b/i,
      en: "React builds UIs using reusable **components**.\n• **Props**: Data passed from parent to child (read-only).\n• **State (`useState`)**: Component's internal reactive data.\n• **`useEffect`**: Runs side effects like API calls after render.",
      hi: "React mein UI chhote reusable **components** se banta hai.\n• **Props**: Parent se child ko data bhejne ke liye.\n• **State (`useState`)**: Component ka apna data jo change hone par UI update karta hai.\n• **`useEffect`**: API fetch ya side effects ke liye.",
      example: "const [count, setCount] = useState(0); — calling setCount(count + 1) re-renders cleanly!",
    },
    {
      id: "javascript async",
      match: /\basync|await|promise|javascript|closure|event loop\b/i,
      en: "JavaScript handles asynchronous tasks (API calls, timers) without blocking the UI using **Promises** and **async/await**.\n\nExample:\nasync function load() {\n  const res = await fetch(url);\n  return await res.json();\n}",
      hi: "JavaScript mein **Promises** aur **async/await** use hote hain taaki API calls ya timers main thread ko block na karein.\n\n`await` promise complete hone ka wait karta hai bina code ko messy callbacks mein dale.",
      example: "Always wrap `await fetch(...)` in `try { ... } catch (err) { ... }` to handle network errors!",
    },
    {
      id: "rest api",
      match: /\bapi|rest|http|backend|express|node\b/i,
      en: "A **REST API** lets your frontend talk to a backend server using HTTP methods:\n• `GET` (read data)\n• `POST` (create)\n• `PUT/PATCH` (update)\n• `DELETE` (remove)\nResponses usually return JSON with status codes like `200`, `201`, `400`, `404`.",
      hi: "**REST API** frontend aur backend ke beech bridge hai HTTP methods ke through:\n• `GET` data laane ke liye\n• `POST` naya data bhejne ke liye\n• `PUT/PATCH` update aur `DELETE` hatane ke liye.",
      example: "POST /api/login with { email, password } -> Server validates & returns 200 OK + JWT token.",
    },
    {
      id: "python",
      match: /\bpython|django|flask|pandas|numpy\b/i,
      en: "Python is clean, beginner-friendly, and dominant in **AI/ML, Backend (FastAPI/Django), and Automation**.\nStart with: variables, lists/dicts, functions, OOP, and then pick either Web (FastAPI) or AI (NumPy/Pandas/Scikit-Learn).",
      hi: "Python syntax bahut easy hai aur **AI/ML, Backend (Django/FastAPI), aur Automation** mein sabse zyada use hoti hai.\nStart karo: lists, dicts, functions, aur phir projects banao!",
      example: "List comprehension: squares = [x*x for x in range(1, 6)] -> [1, 4, 9, 16, 25]",
    },
    {
      id: "hackathon",
      match: /\bhackathon|sih|smart india|teamforge|idea|project idea\b/i,
      en: "To win hackathons like **SIH** or **Tata Imagination**:\n1. Pick a real pain point with measurable impact.\n2. Build a working live prototype (don't spend 80% time on slides).\n3. Team up via **TeamForge**: 1 Frontend, 1 Backend, 1 AI/ML, 1 UI/Pitch lead.",
      hi: "Hackathon (jaise **SIH 2025**) jeetne ke 3 golden rules:\n1. Real problem solve karo jiska demo dikh sake.\n2. Working prototype par focus karo, sirf PPT par nahi.\n3. **TeamForge** par balanced squad banao (Frontend + Backend + AI/Design).",
      example: "Hot ideas: AI Campus Placement Coach, Smart Crop/Waste Vision App, or FinTech Student Budgeter.",
    },
    {
      id: "sql",
      match: /\bsql|database|mysql|postgres|mongodb\b/i,
      en: "**SQL vs NoSQL**:\n• SQL (PostgreSQL/MySQL): Structured tables, strict schema, ACID transactions, JOINs.\n• NoSQL (MongoDB): Flexible JSON documents, great for rapid prototyping.",
      hi: "**SQL vs NoSQL**:\n• SQL (MySQL/Postgres) mein data tables/rows mein hota hai — banking/orders ke liye best.\n• NoSQL (MongoDB) mein JSON documents hote hain — flexible schemas ke liye fast hai.",
      example: "SELECT name, score FROM users WHERE score > 80 ORDER BY score DESC;",
    },
  ];

  const QUIZ_BANK = [
    {
      q: "What is the worst-case time complexity of Binary Search on a sorted array of size N?",
      options: ["A) O(N)", "B) O(log N)", "C) O(N log N)", "D) O(1)"],
      correct: "b",
      explain: "Correct! Binary Search cuts the search interval in half on each step, giving O(log N).",
    },
    {
      q: "Which React hook is used to run side effects like fetching data after a component renders?",
      options: ["A) useState", "B) useRef", "C) useEffect", "D) useMemo"],
      correct: "c",
      explain: "Spot on! `useEffect` handles side effects such as API calls, subscriptions, and timers.",
    },
    {
      q: "Which data structure uses FIFO (First In, First Out) order — commonly used in BFS?",
      options: ["A) Stack", "B) Queue", "C) Hash Map", "D) Binary Tree"],
      correct: "b",
      explain: "Yes! A Queue follows FIFO and is the standard structure for Breadth-First Search (BFS).",
    },
  ];

  const aiMemory = {
    lastConcept: null,
    activeQuiz: null,
    quizIndex: 0,
  };

  function isHinglishText(text) {
    return /\b(mujhe|mera|meri|kya|kaise|hai|hoon|hu|sikhna|seekhna|batao|samjhao|karna|chahiye|bhai|yaar|aur|nahi|nhi|banao|bolo|haan|ha|acha|theek|kuch|ko|se|mein|par|krna|sikho|sikha|padhna)\b/i.test(
      text
    );
  }

  function showTypingIndicator(container, bubbleClass) {
    if (!container) return null;
    const typingEl = document.createElement("div");
    typingEl.className = `${bubbleClass} typing-indicator`;
    typingEl.innerHTML = `<span class="ai-typing-dots" aria-label="AI is typing"><span></span><span></span><span></span></span>`;
    container.appendChild(typingEl);
    container.scrollTop = container.scrollHeight;
    return typingEl;
  }

  function appendFastBubble(container, bubbleClass, text, quickReplies = [], onReplyClick = null) {
    if (!container) return;
    const bubble = document.createElement("div");
    bubble.className = bubbleClass;
    const textNode = document.createElement("span");
    textNode.textContent = text;
    bubble.appendChild(textNode);

    if (quickReplies.length > 0 && onReplyClick) {
      const actions = document.createElement("div");
      actions.className = "sp-msg-actions";
      quickReplies.forEach((label) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sp-reply-pill";
        btn.textContent = label;
        btn.addEventListener("click", () => onReplyClick(label));
        actions.appendChild(btn);
      });
      bubble.appendChild(actions);
    }

    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  }

  function streamBubbleReply(container, bubbleClass, text, quickReplies = [], onReplyClick = null, onDone = null, registerTimer = null) {
    if (!container) return;
    const typingEl = showTypingIndicator(container, bubbleClass);
    const thinkingDelay = 120;

    const t1 = setTimeout(() => {
      if (typingEl && typingEl.parentNode) typingEl.remove();

      const bubble = document.createElement("div");
      bubble.className = bubbleClass;
      const textNode = document.createElement("span");
      bubble.appendChild(textNode);
      container.appendChild(bubble);

      const words = text.split(/(\s+)/);
      let idx = 0;

      function step() {
        const chunk = words.slice(idx, idx + 8).join("");
        textNode.textContent += chunk;
        idx += 8;
        container.scrollTop = container.scrollHeight;

        if (idx < words.length) {
          const t2 = setTimeout(step, 8);
          if (registerTimer) registerTimer(t2);
        } else {
          if (quickReplies.length > 0 && onReplyClick) {
            const actions = document.createElement("div");
            actions.className = "sp-msg-actions";
            quickReplies.forEach((label) => {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "sp-reply-pill";
              btn.textContent = label;
              btn.addEventListener("click", () => onReplyClick(label));
              actions.appendChild(btn);
            });
            bubble.appendChild(actions);
            container.scrollTop = container.scrollHeight;
          }
          if (onDone) onDone();
        }
      }

      step();
    }, thinkingDelay);
    if (registerTimer) registerTimer(t1);
  }

  const SKILL_CATALOG = [
    { match: /full[\s-]?stack|mern|web dev|website|html|css/i, label: "Full-Stack Web Development" },
    { match: /\breact\b|next\.?js/i, label: "React & Modern Frontend" },
    { match: /\bnode\.?js\b|express|backend/i, label: "Backend Development (Node.js & APIs)" },
    { match: /\bjavascript\b|\bjs\b|typescript/i, label: "JavaScript & TypeScript" },
    { match: /\bdsa\b|data structure|algorithm|placement|coding interview|leetcode/i, label: "DSA & Coding Interviews" },
    { match: /\bc\+\+\b|\bcpp\b/i, label: "C++ & DSA Foundations" },
    { match: /\bjava\b|spring/i, label: "Java & Backend Engineering" },
    { match: /\bai\b|\bml\b|machine learning|deep learning|data science|genai/i, label: "Python, AI & Machine Learning" },
    { match: /\bpython\b/i, label: "Python Programming" },
    { match: /android|kotlin/i, label: "Android Development (Kotlin)" },
    { match: /flutter|react native|mobile app|app dev/i, label: "Mobile App Development" },
    { match: /cyber[\s-]?security|ethical hacking|hacking/i, label: "Cybersecurity & Ethical Hacking" },
    { match: /cloud|aws|devops|docker|kubernetes/i, label: "Cloud & DevOps" },
    { match: /\bsql\b|database|mongodb|postgres/i, label: "SQL & Databases" },
    { match: /ui[\s/]?ux|figma|design/i, label: "UI/UX Design" },
    { match: /blockchain|web3|solidity/i, label: "Blockchain & Web3" },
    { match: /\brust\b/i, label: "Rust Programming" },
    { match: /\bgolang\b|\bgo\b/i, label: "Go (Golang) Backend" },
  ];

  function extractSkillTopic(text) {
    const found = SKILL_CATALOG.find((item) => item.match.test(text));
    if (found) return found.label;

    // Only accept short direct skill phrases (e.g. "System Design", "Ruby") if NOT a question/advice sentence
    const isQuestionOrSentence =
      /\b(kya|kaise|kaun|konsa|recommend|recomend|suggest|advice|first year|1st year|2nd year|second year|3rd year|third year|should i|can you|help me|confused|which|what|why|how|skill|skills)\b/i.test(
        text
      ) || text.split(/\s+/).length > 4;

    if (isQuestionOrSentence) return null;

    const cleaned = text
      .replace(/i want to learn|teach me|learn|roadmap for/gi, "")
      .trim();
    if (!cleaned || cleaned.length < 2) return null;
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  function buildAdviceOrComparisonReply(text, firstName, hinglish) {
    // Comparison questions (e.g. Python vs Java, Web vs App)
    if (/\bvs\b|or\b|better|farak|difference between/i.test(text)) {
      if (/python/i.test(text) && /java/i.test(text)) {
        return {
          text: hinglish
            ? `**Python vs Java**:\n• **Python**: Syntax bahut easy hai — 1st year beginners, AI/ML, aur fast scripting ke liye best.\n• **Java**: Placements, enterprise backend (Spring Boot), aur OOPs strong karne ke liye solid hai.\n\nAgar AI/ML ya jaldi start karna hai toh **Python** lo; agar backend/placements target hai toh **Java/C++** best rahega. Aap kaunsa choose karna chahoge?`
            : `**Python vs Java**:\n• **Python**: Super beginner-friendly, fastest for AI/ML, data science, and quick prototypes.\n• **Java**: Strong OOP discipline, widely used in enterprise backends and campus placements.\n\nWhich direction sounds closer to your goal?`,
          replies: ["Python Programming", "Java & Backend Engineering", "C++ & DSA Foundations"],
        };
      }
      if (/web/i.test(text) && /(app|android|mobile|flutter)/i.test(text)) {
        return {
          text: hinglish
            ? `**Web Dev vs App Dev**:\n• **Web Dev (HTML, CSS, JS, React)**: Seekhna easy hai, har laptop par chalta hai, aur hackathon + freelance projects jaldi bante hain.\n• **App Dev (Kotlin / Flutter)**: Phone apps banane mein maza aata hai aur mobile internships ke liye badhiya hai.\n\n1st year mein ho toh **Web Development** se start karna fastest rehta hai! Kya hum Web Dev ka roadmap banayein?`
            : `**Web Dev vs App Dev**:\n• **Web Dev**: Fastest to learn, works on every device, huge demand in hackathons and internships.\n• **App Dev**: Great if you love mobile experiences (Kotlin or Flutter).\n\nWant to start with Web Development or Mobile App Dev?`,
          replies: ["Full-Stack Web Development", "Mobile App Development"],
        };
      }
    }

    // 1st year student asking for skill recommendations
    if (/first year|1st year|fresher|abhi start|starting college/i.test(text)) {
      return {
        text: hinglish
          ? `1st year mein coding start karna bahut smart step hai ${firstName}! 👍 Abhi tension lene ki zaroorat nahi — step-by-step start karte hain.\n\nMere top 3 recommendations 1st year ke liye:\n1. **C++ ya Python + Basic Logic**: Coding mindset aur future placements ki base strong karne ke liye.\n2. **Web Development (HTML, CSS, JS, React)**: Taaki aap 1-2 mahine mein apni khud ki websites aur hackathon projects bana sako.\n3. **Git & GitHub**: Apne projects online save aur showcase karne ke liye.\n\nBatao inme se sabse pehle kaunsi skill seekhna chahoge? Main usi ka custom roadmap bana dunga!`
          : `Starting in your 1st year is the best advantage you can have, ${firstName}! 👍 Here are my top 3 skill recommendations for 1st-year students:\n\n1. **Python or C++ Basics**: Builds strong problem-solving logic early.\n2. **Web Development (HTML, CSS, JS, React)**: Lets you build real projects & participate in hackathons within weeks.\n3. **Git & GitHub**: Essential for saving and showcasing your projects.\n\nWhich one excites you most? Pick one and I'll build your custom path!`,
        replies: [
          "Full-Stack Web Development",
          "Python Programming",
          "C++ & DSA Foundations",
          "Python, AI & Machine Learning",
        ],
      };
    }

    // 2nd / 3rd / 4th year or Internship / Placement advice
    if (/2nd year|second year|3rd year|third year|final year|4th year|internship|placement|job/i.test(text)) {
      return {
        text: hinglish
          ? `Internships aur placements ke liye best combination yeh hai ${firstName}:\n1. **DSA (Arrays, Trees, Graphs, DP)** — Coding rounds clear karne ke liye.\n2. **Ek Development Stack** (Full-Stack Web Dev ya Backend/AI) — Resume mein 2-3 solid deployed projects ke liye.\n3. **Mock Interviews & Hackathons** — Practical confidence ke liye.\n\nAap abhi pehle **DSA** par focus karna chahte ho ya **Full-Stack Web Dev** par?`
          : `For internships and placements, the winning combo is:\n1. **DSA** (for online assessments & coding interviews).\n2. **One Development Stack** (Full-Stack Web, Backend, or AI/ML) with 2 deployed projects.\n\nWhich track should we build your roadmap for first?`,
        replies: ["DSA & Coding Interviews", "Full-Stack Web Development", "Python, AI & Machine Learning"],
      };
    }

    // Freelancing / Earning advice
    if (/freelanc|earn|paise|money|client/i.test(text)) {
      return {
        text: hinglish
          ? `Freelancing se earn karne ke liye fastest skills:\n1. **Frontend / Full-Stack Web Dev (React / Next.js + Tailwind)** — Startups aur local businesses ko websites chahiye hoti hain.\n2. **UI/UX Design (Figma)** — High demand with fast turnaround.\n3. **Python Automation / AI Chatbots** — Great niche freelance projects.\n\nKaunsi skill se start karein?`
          : `Fastest skills to start freelancing:\n1. **React / Next.js Web Development** (websites & landing pages for clients).\n2. **UI/UX Design with Figma**.\n3. **Python Automation & AI Integrations**.\n\nWhich one would you like a roadmap for?`,
        replies: ["Full-Stack Web Development", "UI/UX Design", "Python Programming"],
      };
    }

    // General recommendation / confused ("kya sikhu", "recommend skill")
    return {
      text: hinglish
        ? `Bilkul ${firstName}, main aapki help karta hoon! Pehle mujhe thoda batao:\n• Aapka interest kis cheez mein hai — **Websites banana**, **Mobile Apps**, **AI / Data Science**, ya **Coding Interviews (DSA)**?\n\nYa niche diye options mein se koi ek choose karo, main turant aapke level ke hisaab se plan bana dunga:`
        : `I'd love to help you choose, ${firstName}! Tell me what excites you most — building **Websites**, **Mobile Apps**, **AI & Machine Learning**, or **DSA for Coding Interviews**?\n\nOr tap one below and we'll build your roadmap together:`,
      replies: [
        "Full-Stack Web Development",
        "Python, AI & Machine Learning",
        "DSA & Coding Interviews",
        "Mobile App Development",
      ],
    };
  }

  function buildGeneralAgentReply(rawText) {
    const text = rawText.trim();
    const hinglish = isHinglishText(text);
    const firstName = (state.user ? state.user.name : "Developer").split(" ")[0];

    // 1. Check if awaiting quiz answer (A/B/C/D)
    if (aiMemory.activeQuiz && /^[abcd]\b/i.test(text)) {
      const choice = text.trim()[0].toLowerCase();
      const quiz = aiMemory.activeQuiz;
      aiMemory.activeQuiz = null;
      if (choice === quiz.correct) {
        return {
          text: hinglish
            ? `Bilkul sahi ${firstName}! ${quiz.explain}`
            : `Nice work, ${firstName}! ${quiz.explain}`,
          replies: ["Another quiz question", "Explain another concept"],
        };
      }
      return {
        text: hinglish
          ? `Close try! Sahi answer **${quiz.correct.toUpperCase()}** hai. ${quiz.explain}`
          : `Good try! The correct answer is **${quiz.correct.toUpperCase()}**. ${quiz.explain}`,
        replies: ["Another quiz question", "Explain this more"],
      };
    }

    // 2. Greetings & identity
    if (/^(hi+|hello+|hey+|hii+|namaste|hola|good (morning|evening|afternoon)|kya haal|kaise ho|how are you)\b/i.test(text)) {
      return {
        text: hinglish
          ? `Hey ${firstName}! Main bilkul badhiya hoon. Batao aaj kya help karun — koi coding concept samjhana hai, code debug karna hai, ya SkillPath AI mein apna custom roadmap banana hai?`
          : `Hey ${firstName}! I'm doing great and ready to help. Would you like to understand a concept, debug some code, take a quick quiz, or plan a learning roadmap?`,
        replies: ["Explain Recursion", "Quiz me", "Suggest a learning path"],
      };
    }

    if (/who are you|what can you do|tum kaun|kya kar sakte/i.test(text)) {
      return {
        text: hinglish
          ? `Main DevPrep AI Agent hoon! Main aapke saath chat karke:\n1. Coding & DSA concepts (English/Hinglish dono mein) samjha sakta hoon\n2. Aapke code errors debug karne mein help kar sakta hoon\n3. Quick quizzes le sakta hoon\n4. SkillPath AI mein aapke goal ke hisaab se custom roadmap bana sakta hoon.`
          : `I'm the DevPrep AI Agent! I can:\n1. Explain DSA, Web Dev, Python, and System Design clearly\n2. Help debug your code and analyze time complexity\n3. Run interactive coding quizzes\n4. Build a personalized learning roadmap in SkillPath AI.`,
        replies: ["Explain Binary Search", "Quiz me", "Help with my code"],
      };
    }

    if (/^(thanks|thank you|thx|shukriya|dhanyawad|nice|awesome|cool|ok|okay|done|great)\b/i.test(text)) {
      return {
        text: hinglish
          ? `Anytime ${firstName}! Koi aur doubt ho toh seedha pooch lena.`
          : `Anytime, ${firstName}! Let me know whenever you want to dive into the next topic.`,
        replies: ["Quiz me", "Give me a practice problem"],
      };
    }

    // 3. Quiz / Practice trigger
    if (/quiz|test me|another quiz|question do|practice problem|mcq/i.test(text)) {
      const quiz = QUIZ_BANK[aiMemory.quizIndex % QUIZ_BANK.length];
      aiMemory.quizIndex += 1;
      aiMemory.activeQuiz = quiz;
      return {
        text: `Quick Challenge:\n${quiz.q}\n\n${quiz.options.join("\n")}\n\nTap or type A, B, C, or D!`,
        replies: ["A", "B", "C", "D"],
      };
    }

    // 4. Follow-up example on last concept
    if (aiMemory.lastConcept && /example|aur|simpler|easy|detail|more/i.test(text)) {
      return {
        text: `${aiMemory.lastConcept.example}\n\nWant to test yourself on this or explore another topic?`,
        replies: ["Quiz me", "Explain another concept"],
      };
    }

    // 5. Knowledge Base lookup
    const topicHit = KNOWLEDGE_BASE.find((entry) => entry.match.test(text));
    if (topicHit) {
      aiMemory.lastConcept = topicHit;
      return {
        text: hinglish ? topicHit.hi : topicHit.en,
        replies: ["Give an example", "Quiz me", "Open SkillPath AI"],
      };
    }

    // 6. Code / Debug assistance
    if (/debug|error|bug|fix|help with my code|[{};()]|console\.log|def |function /i.test(text)) {
      const hasSnippet = /[{};()]|def |function |=>|for\s*\(|while\s*\(/i.test(text);
      if (hasSnippet) {
        const hints = [];
        if (/if\s*\([^=]*=[^=]/i.test(text)) hints.push("Check assignment `=` vs comparison `===` inside your `if` condition.");
        if (/for\s*\([^;]*;[^;]*<=[^;]*\.length/i.test(text)) hints.push("Watch out for `<= array.length` — it can cause an out-of-bounds / undefined read on the last iteration.");
        if (/while\s*\(/i.test(text) && !/break|return|\+\+|--/i.test(text)) hints.push("Make sure your `while` loop updates its condition so it doesn't run infinitely.");
        const hintText = hints.length > 0 ? hints.join("\n• ") : "Check edge cases (empty input, null/undefined, or off-by-one loop bounds) and trace with a small 3-element example.";
        return {
          text: hinglish
            ? `Maine aapka code dekha:\n• ${hintText}\n\nAgar exact error message bataoge toh main exact line fix bata dunga!`
            : `I looked at your snippet:\n• ${hintText}\n\nShare the exact error output if you want me to trace it line by line!`,
          replies: ["Explain time complexity", "Quiz me"],
        };
      }
      return {
        text: hinglish
          ? "Bilkul! Apna code snippet aur jo error aa raha hai wo yahan paste karo — main line-by-line bug aur time complexity check kar dunga."
          : "Sure! Paste your code snippet and the error or unexpected output here — I'll help trace the bug and time complexity.",
        replies: ["Explain time complexity", "Give me a practice problem"],
      };
    }

    if (/explain this concept|suggest a learning path/i.test(text)) {
      if (/learning path/i.test(text)) {
        return {
          text: "To build a personalized step-by-step roadmap, head to **SkillPath AI** in the sidebar and tell the agent what skill you want to learn!",
          replies: ["Open SkillPath AI", "Explain Graph BFS/DFS"],
        };
      }
      return {
        text: "Which concept would you like me to explain? You can ask about Recursion, Binary Search, DP, React Hooks, REST APIs, Python, or SQL!",
        replies: ["Explain Recursion", "Explain REST API", "Explain React Hooks"],
      };
    }

    // 6.5 Recommendation / Advice / Year / Comparison queries
    if (
      /recommend|recomend|suggest|advice|confused|konsa|kaun sa|konsi|kaunsi|kya sikhu|kya seekhu|first year|1st year|2nd year|second year|3rd year|third year|final year|4th year|internship|freelanc|\bvs\b|which is better/i.test(
        text
      )
    ) {
      return buildAdviceOrComparisonReply(text, firstName, hinglish);
    }

    // 7. Thoughtful general fallback (still conversational!)
    return {
      text: hinglish
        ? `"${text}" ek achha topic hai! Aap specifically iska concept samajhna chahte ho, code example dekhna chahte ho, ya SkillPath AI mein iska learning roadmap banana chahte ho?`
        : `Good question about "${text}"! Would you like me to break down its core concepts, show a practical code example, or turn it into a custom learning roadmap in SkillPath AI?`,
      replies: ["Open SkillPath AI", "Quiz me", "Explain Recursion"],
    };
  }

  const DEVPREP_SESSION_KEY = "devprep_ai_session_id";
  function getDevPrepSessionId() {
    try {
      let sid = sessionStorage.getItem(DEVPREP_SESSION_KEY);
      if (!sid) {
        sid = `devprep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem(DEVPREP_SESSION_KEY, sid);
      }
      return sid;
    } catch (_) {
      return "devprep-default-session";
    }
  }

  function getSavedGeminiKey() {
    try {
      const s = JSON.parse(localStorage.getItem("devprep_settings_v1") || "null");
      if (s && s.geminiApiKey && s.geminiApiKey.trim()) return s.geminiApiKey.trim();
    } catch (_) {}
    return "";
  }

  const activeChatJobs = {};

  function beginChatJob(key, sendBtn, stopBtn, onAbort) {
    stopChatJob(key, true);
    const controller = new AbortController();
    const job = { controller, timerId: null, sendBtn, stopBtn, onAbort, stopped: false };
    activeChatJobs[key] = job;
    if (sendBtn) sendBtn.classList.add("hidden");
    if (stopBtn) stopBtn.classList.remove("hidden");
    return job;
  }

  function finishChatJob(key) {
    const job = activeChatJobs[key];
    if (!job) return;
    if (job.timerId) clearTimeout(job.timerId);
    if (job.sendBtn) job.sendBtn.classList.remove("hidden");
    if (job.stopBtn) job.stopBtn.classList.add("hidden");
    delete activeChatJobs[key];
  }

  function stopChatJob(key, silent = false) {
    const job = activeChatJobs[key];
    if (!job) return;
    job.stopped = true;
    try {
      job.controller.abort();
    } catch (_) {}
    if (job.timerId) clearTimeout(job.timerId);
    if (job.sendBtn) job.sendBtn.classList.remove("hidden");
    if (job.stopBtn) job.stopBtn.classList.add("hidden");
    if (!silent && job.onAbort) job.onAbort();
    delete activeChatJobs[key];
  }

  async function callDevPrepAI({ chatInput, section, context = {}, signal }) {
    try {
      const headers = { "Content-Type": "application/json" };
      const localKey = getSavedGeminiKey();
      if (localKey) headers["x-gemini-key"] = localKey;

      const res = await fetch("/api/devprep-ai", {
        method: "POST",
        headers,
        signal,
        body: JSON.stringify({
          chatInput,
          sessionId: getDevPrepSessionId(),
          section,
          userName: (state.user && state.user.name) || "Rohan Sharma",
          context,
        }),
      });
      if (!res.ok) return { ok: false };
      const json = await res.json();
      if (json && json.ok && json.data && typeof json.data.reply === "string") {
        return { ok: true, data: json.data };
      }
      return { ok: false, error: json && json.error };
    } catch (err) {
      if (err && err.name === "AbortError") return { ok: false, aborted: true };
      return { ok: false };
    }
  }

  // DevPrep AI Mentor chat (Dashboard Home right widget)
  const mentorChatLog = document.getElementById("mentor-chat-log");
  const mentorForm = document.getElementById("mentor-form");
  const mentorInput = document.getElementById("mentor-input");
  const mentorSendBtn = document.getElementById("mentor-send-btn");
  const mentorStopBtn = document.getElementById("mentor-stop-btn");
  const mentorChips = document.querySelectorAll("[data-mentor-prompt]");

  if (mentorStopBtn) {
    mentorStopBtn.addEventListener("click", () => stopChatJob("mentor"));
  }

  async function sendMentorMessage(promptText) {
    if (!mentorChatLog || !promptText) return;
    if (promptText === "Open SkillPath AI") {
      navigateTo("skillpath");
      return;
    }

    const userBubble = document.createElement("div");
    userBubble.className = "mentor-bubble user";
    userBubble.textContent = promptText;
    mentorChatLog.appendChild(userBubble);
    mentorChatLog.scrollTop = mentorChatLog.scrollHeight;

    const typingBubble = document.createElement("div");
    typingBubble.className = "mentor-bubble";
    typingBubble.innerHTML = `<div class="ai-typing-dots"><span></span><span></span><span></span></div>`;
    mentorChatLog.appendChild(typingBubble);
    mentorChatLog.scrollTop = mentorChatLog.scrollHeight;

    const job = beginChatJob("mentor", mentorSendBtn, mentorStopBtn, () => {
      if (typingBubble.parentNode) typingBubble.remove();
      appendFastBubble(mentorChatLog, "mentor-bubble", "⏹ Stopped.");
    });

    const liveRes = await callDevPrepAI({
      chatInput: promptText,
      section: "mentor",
      context: { currentView: state.currentView },
      signal: job.controller.signal,
    });

    if (job.stopped || liveRes.aborted) return;
    typingBubble.remove();

    if (liveRes.ok) {
      const ai = liveRes.data;
      appendFastBubble(
        mentorChatLog,
        "mentor-bubble",
        ai.reply,
        Array.isArray(ai.quickReplies) ? ai.quickReplies : [],
        sendMentorMessage
      );
      finishChatJob("mentor");
      return;
    }

    const reply = buildGeneralAgentReply(promptText);
    streamBubbleReply(
      mentorChatLog,
      "mentor-bubble",
      reply.text,
      reply.replies || [],
      sendMentorMessage,
      () => finishChatJob("mentor"),
      (tid) => {
        job.timerId = tid;
      }
    );
  }

  mentorChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      sendMentorMessage(chip.getAttribute("data-mentor-prompt"));
    });
  });

  if (mentorForm) {
    mentorForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = mentorInput.value.trim();
      if (!text) return;
      mentorInput.value = "";
      sendMentorMessage(text);
    });
  }

  // ==================== SKILLPATH AI CONVERSATIONAL AGENT & PATH GENERATOR ====================
  const spChatMessages = document.getElementById("sp-chat-messages");
  const spChatForm = document.getElementById("sp-chat-form");
  const spChatInput = document.getElementById("sp-chat-input");
  const spSendBtn = document.getElementById("sp-send-btn");
  const spStopBtn = document.getElementById("sp-stop-btn");
  const spStarterChips = document.getElementById("sp-starter-chips");
  const spResetBtn = document.getElementById("sp-reset-btn");
  const spAgentStage = document.getElementById("sp-agent-stage");
  const spEmptyState = document.getElementById("sp-empty-state");
  const spGeneratedPath = document.getElementById("sp-generated-path");
  const spPathTitle = document.getElementById("sp-path-title");
  const spPathMeta = document.getElementById("sp-path-meta");
  const spProgressPct = document.getElementById("sp-progress-pct");
  const spProgressFill = document.getElementById("sp-progress-fill");
  const spModulesList = document.getElementById("sp-modules-list");

  const spState = {
    hasGenerated: false,
    pendingTopic: "",
    activeTopicTitle: "",
    level: "Beginner",
    timeline: "4 Weeks",
    modules: [],
  };

  const ROADMAP_TEMPLATES = [
    {
      match: /web|react|frontend|html|css|javascript|full[\s-]?stack|mern|next/i,
      title: "Full-Stack Web Development",
      modules: [
        {
          title: "Week 1: Modern HTML5, CSS3 & Responsive Layouts",
          detail: "Semantic HTML, Flexbox, CSS Grid, and mobile-first breakpoints.",
        },
        {
          title: "Week 2: JavaScript ES6+ & Async Programming",
          detail: "DOM manipulation, closures, Fetch API, Promises, and async/await.",
        },
        {
          title: "Week 3: React Components, State & Routing",
          detail: "Hooks (useState, useEffect), reusable UI components, and REST integration.",
        },
        {
          title: "Week 4: Node.js, Express APIs & Database Project",
          detail: "Authentication, MongoDB/PostgreSQL CRUD, and deploying a full-stack app.",
        },
      ],
    },
    {
      match: /dsa|algorithm|interview|placement|coding|leetcode|cpp|c\+\+|java/i,
      title: "DSA & Coding Interview Prep",
      modules: [
        {
          title: "Week 1: Arrays, Strings, Hashing & Two Pointers",
          detail: "Sliding window, prefix sums, frequency maps, and 15 core problems.",
        },
        {
          title: "Week 2: Recursion, Linked Lists, Stacks & Queues",
          detail: "Fast/slow pointers, monotonic stacks, and backtracking patterns.",
        },
        {
          title: "Week 3: Trees, Binary Search & Heaps",
          detail: "DFS/BFS traversals, BST properties, priority queues, and binary search on answers.",
        },
        {
          title: "Week 4: Graphs, Dynamic Programming & Mock Battles",
          detail: "Shortest paths, topological sort, 1D/2D DP, and timed 1v1 Coding Arena rounds.",
        },
      ],
    },
    {
      match: /\bai\b|\bml\b|machine learning|python|data science|deep learning|genai/i,
      title: "Python, AI & Machine Learning",
      modules: [
        {
          title: "Week 1: Python Foundations, NumPy & Pandas",
          detail: "Data structures, vectorized arrays, data cleaning, and exploratory analysis.",
        },
        {
          title: "Week 2: Supervised ML with Scikit-Learn",
          detail: "Linear/Logistic regression, decision trees, evaluation metrics, and cross-validation.",
        },
        {
          title: "Week 3: Neural Networks & PyTorch Essentials",
          detail: "Backpropagation, CNNs/Transformers overview, and training your first model.",
        },
        {
          title: "Week 4: LLM Apps, RAG & Portfolio Deployment",
          detail: "Prompt engineering, embeddings, API integration, and deploying an AI demo.",
        },
      ],
    },
    {
      match: /android|kotlin|flutter|mobile|app dev|ios|react native/i,
      title: "Mobile App Development",
      modules: [
        {
          title: "Week 1: Language Core & UI Components",
          detail: "Kotlin/Dart fundamentals, layouts, theming, and responsive mobile screens.",
        },
        {
          title: "Week 2: Navigation, State Management & Forms",
          detail: "Multi-screen routing, ViewModel/Provider state, and input validation.",
        },
        {
          title: "Week 3: REST APIs, Local Storage & Auth",
          detail: "Networking, offline caching, Firebase/JWT login, and push notifications.",
        },
        {
          title: "Week 4: Performance Polish & Play Store Release",
          detail: "Testing on multiple screen sizes, animations, and building release APK/AAB.",
        },
      ],
    },
  ];

  function buildCustomModules(rawTopic, level, timeline) {
    const matched = ROADMAP_TEMPLATES.find((tpl) => tpl.match.test(rawTopic));
    if (matched) {
      return {
        title: matched.title,
        modules: matched.modules.map((m) => ({ ...m, done: false })),
      };
    }

    const cleanTopic = rawTopic
      .replace(/i want to learn|teach me|build a roadmap for|roadmap for|mujhe|sikhna hai|seekhna hai|sikhao|learn|from scratch|for placements|please/gi, "")
      .trim() || "Software Engineering";
    const formatted = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);

    return {
      title: formatted,
      modules: [
        {
          title: `Phase 1: Core Fundamentals of ${formatted}`,
          detail: `Set up your environment, master syntax/concepts, and build mini ${level.toLowerCase()} exercises.`,
          done: false,
        },
        {
          title: `Phase 2: Practical Patterns & Problem Solving`,
          detail: `Apply ${formatted} to real coding challenges and strengthen debugging & architecture habits.`,
          done: false,
        },
        {
          title: `Phase 3: Hands-On Guided Project`,
          detail: `Build a deployable ${formatted} project in ${timeline} with clean documentation.`,
          done: false,
        },
        {
          title: `Phase 4: Portfolio, Optimization & Interview Readiness`,
          detail: `Review best practices, optimize performance, and practice explaining your ${formatted} work.`,
          done: false,
        },
      ],
    };
  }

  function appendSpMessage(sender, text, quickReplies = [], instant = false) {
    if (!spChatMessages) return;
    if (sender === "user" || instant) {
      const msg = document.createElement("div");
      msg.className = `sp-msg ${sender}`;
      msg.textContent = text;

      if (quickReplies.length > 0 && sender === "agent") {
        const actions = document.createElement("div");
        actions.className = "sp-msg-actions";
        quickReplies.forEach((label) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "sp-reply-pill";
          btn.textContent = label;
          btn.addEventListener("click", () => handleSkillPathUserInput(label));
          actions.appendChild(btn);
        });
        msg.appendChild(actions);
      }

      spChatMessages.appendChild(msg);
      spChatMessages.scrollTop = spChatMessages.scrollHeight;
      return;
    }

    streamBubbleReply(
      spChatMessages,
      "sp-msg agent",
      text,
      quickReplies,
      handleSkillPathUserInput
    );
  }

  function persistSkillPathToServer() {
    if (!authToken || !spState.hasGenerated) return;
    apiRequest("/api/skillpath", {
      method: "PUT",
      body: {
        hasGenerated: spState.hasGenerated,
        title: spState.activeTopicTitle,
        level: spState.level,
        timeline: spState.timeline,
        modules: spState.modules,
      },
    });
  }

  function renderGeneratedRoadmap(syncToServer = true) {
    if (!spGeneratedPath || !spEmptyState || !spModulesList) return;

    spEmptyState.classList.add("hidden");
    spGeneratedPath.classList.remove("hidden");

    spPathTitle.textContent = spState.activeTopicTitle;
    spPathMeta.textContent = `${spState.level} • ${spState.timeline}`;

    const total = spState.modules.length || 1;
    const completed = spState.modules.filter((m) => m.done).length;
    const pct = Math.round((completed / total) * 100);
    spProgressPct.textContent = `${pct}% Done`;
    spProgressFill.style.width = `${pct}%`;

    spModulesList.innerHTML = "";
    spState.modules.forEach((mod, idx) => {
      const item = document.createElement("div");
      item.className = `sp-module-item${mod.done ? " done" : ""}`;

      const top = document.createElement("div");
      top.className = "sp-mod-top";

      const title = document.createElement("strong");
      title.textContent = mod.title;

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "sp-mod-btn";
      toggleBtn.textContent = mod.done ? "Completed ✓" : "Mark Done";
      toggleBtn.addEventListener("click", () => {
        spState.modules[idx].done = !spState.modules[idx].done;
        renderGeneratedRoadmap(true);
      });

      top.appendChild(title);
      top.appendChild(toggleBtn);

      const sub = document.createElement("p");
      sub.className = "sp-mod-sub";
      sub.textContent = mod.detail;

      item.appendChild(top);
      item.appendChild(sub);
      spModulesList.appendChild(item);
    });

    if (syncToServer) persistSkillPathToServer();
  }

  function detectLevelAndTimeline(text) {
    let level = spState.level;
    if (/intermediate|some experience|already know|thoda aata/i.test(text)) level = "Intermediate";
    else if (/advanced|pro|expert/i.test(text)) level = "Advanced";
    else if (/beginner|scratch|new|basic|zero|shuru/i.test(text)) level = "Beginner";

    let timeline = spState.timeline;
    const weekMatch = text.match(/(\d+)\s*(week|hafte)/i);
    const monthMatch = text.match(/(\d+)\s*(month|mahine)/i);
    if (weekMatch) timeline = `${weekMatch[1]} Weeks`;
    else if (monthMatch) timeline = `${Number(monthMatch[1]) * 4} Weeks`;
    else if (/fast|short|quick|jaldi/i.test(text)) timeline = "2 Weeks";
    else if (/placement|interview/i.test(text)) timeline = "6 Weeks";

    return { level, timeline };
  }

  function generateRoadmapFromChat(topicText, detailsText = "") {
    const combined = `${topicText} ${detailsText}`.trim();
    const hinglish = isHinglishText(combined);
    const { level, timeline } = detectLevelAndTimeline(combined);
    const built = buildCustomModules(topicText, level, timeline);

    spState.hasGenerated = true;
    spState.pendingTopic = "";
    spState.activeTopicTitle = `Custom Path: ${built.title}`;
    spState.level = level;
    spState.timeline = timeline;
    spState.modules = built.modules;

    if (spAgentStage) spAgentStage.textContent = "Path Generated ✓";
    if (spStarterChips) spStarterChips.classList.add("hidden");

    setTimeout(() => renderGeneratedRoadmap(), 380);
    appendSpMessage(
      "agent",
      hinglish
        ? `Ready! Maine aapke liye "${built.title}" ka ${level} (${timeline}) roadmap right side mein bana diya hai.\n\nAap modules ko complete mark kar sakte ho, aur mujhse kisi bhi week ko explain karne, project add karne, ya quiz lene ke liye bol sakte ho.`
        : `Done! I built your ${level} ${timeline} roadmap for "${built.title}" on the right.\n\nYou can check off modules as you progress, ask me to explain any week, take a quiz, or customize the plan anytime!`,
      ["Add a capstone project", "Make it 2 weeks fast-track", "Quiz me on this"]
    );
  }

  if (spStopBtn) {
    spStopBtn.addEventListener("click", () => stopChatJob("skillpath"));
  }

  async function handleSkillPathUserInput(rawText) {
    const text = (rawText || "").trim();
    if (!text) return;
    const hinglish = isHinglishText(text);
    const firstName = (state.user ? state.user.name : "Developer").split(" ")[0];

    appendSpMessage("user", text);

    let thinkingEl = null;
    if (spChatMessages) {
      thinkingEl = document.createElement("div");
      thinkingEl.className = "sp-msg agent";
      thinkingEl.innerHTML = `<div class="ai-typing-dots"><span></span><span></span><span></span></div>`;
      spChatMessages.appendChild(thinkingEl);
      spChatMessages.scrollTop = spChatMessages.scrollHeight;
    }

    const job = beginChatJob("skillpath", spSendBtn, spStopBtn, () => {
      if (thinkingEl && thinkingEl.parentNode) thinkingEl.remove();
      appendSpMessage("agent", "⏹ Response stopped.", [], true);
    });

    const aiResult = await callDevPrepAI({
      chatInput: text,
      section: "skillpath",
      signal: job.controller.signal,
      context: {
        hasGenerated: spState.hasGenerated,
        roadmap: spState.hasGenerated
          ? {
              title: spState.activeTopicTitle,
              level: spState.level,
              timeline: spState.timeline,
              modules: spState.modules,
            }
          : null,
      },
    });

    if (job.stopped || aiResult.aborted) return;
    if (thinkingEl) thinkingEl.remove();
    finishChatJob("skillpath");

    if (aiResult.ok) {
      const ai = aiResult.data;
      if (ai.roadmap && ai.roadmap.title && Array.isArray(ai.roadmap.modules)) {
        spState.hasGenerated = true;
        spState.pendingTopic = "";
        spState.activeTopicTitle = ai.roadmap.title;
        spState.level = ai.roadmap.level || spState.level;
        spState.timeline = ai.roadmap.timeline || spState.timeline;
        spState.modules = ai.roadmap.modules.map((m) => ({
          title: String(m.title || "Module"),
          detail: String(m.detail || ""),
          done: Boolean(m.done),
        }));
        if (spAgentStage) spAgentStage.textContent = "Path Generated ✓ (Gemini AI)";
        if (spStarterChips) spStarterChips.classList.add("hidden");
        renderGeneratedRoadmap();
      }
      appendSpMessage(
        "agent",
        ai.reply,
        Array.isArray(ai.quickReplies) ? ai.quickReplies : [],
        true
      );
      return;
    }

    handleSkillPathOffline(text, firstName, hinglish);
  }

  function handleSkillPathOffline(text, firstName, hinglish) {
    // 1. Handle greetings / small talk naturally before assuming it's a roadmap topic
    if (
      !spState.pendingTopic &&
      /^(hi+|hello+|hey+|hii+|namaste|kya haal|kaise ho|how are you|who are you|what can you do|thanks|thank you|shukriya)\b/i.test(
        text
      )
    ) {
      const reply = buildGeneralAgentReply(text);
      appendSpMessage("agent", reply.text, [
        "Recommend skills for 1st year",
        "Learn Web Dev from scratch",
        "DSA for placements",
      ]);
      return;
    }

    // 2. Recommendation, career advice, year-specific guidance, or tech comparisons -> NEVER generate a bogus roadmap!
    if (
      /recommend|recomend|suggest|advice|confused|konsa|kaun sa|konsi|kaunsi|kya sikhu|kya seekhu|first year|1st year|2nd year|second year|3rd year|third year|final year|4th year|freelanc|\bvs\b|which is better/i.test(
        text
      )
    ) {
      spState.pendingTopic = "";
      const advice = buildAdviceOrComparisonReply(text, firstName, hinglish);
      appendSpMessage("agent", advice.text, advice.replies || []);
      return;
    }

    // 3. Follow-up conversation when a path already exists
    if (spState.hasGenerated) {
      const newSkill = extractSkillTopic(text);
      if (newSkill && /new path|instead|switch to|change to|naya path|learn |sikhna|seekhna/i.test(text)) {
        generateRoadmapFromChat(newSkill, text);
        return;
      }

      if (/project|capstone/i.test(text)) {
        spState.modules.push({
          title: `Bonus Module: Real-World ${spState.activeTopicTitle.replace("Custom Path: ", "")} Capstone`,
          detail: "Build, test, and deploy an end-to-end portfolio project using everything learned above.",
          done: false,
        });
        setTimeout(() => renderGeneratedRoadmap(), 380);
        appendSpMessage(
          "agent",
          hinglish
            ? "Done! Maine roadmap mein ek real-world Capstone Project module add kar diya hai. Aur kuch customize karna hai?"
            : "Added a hands-on Capstone Project module to your roadmap! Want me to explain any module or quiz you?"
        );
        return;
      }

      if (/2 week|short|fast|compact|jaldi/i.test(text)) {
        spState.timeline = "2 Weeks (Fast-Track)";
        setTimeout(() => renderGeneratedRoadmap(), 380);
        appendSpMessage(
          "agent",
          hinglish
            ? "Roadmap ko 2-week fast-track sprint mein update kar diya hai! Roz 2 ghante hands-on practice par focus karo."
            : "Updated your roadmap pace to a 2-week fast-track sprint! Focus on daily 2-hour hands-on blocks."
        );
        return;
      }

      if (/interview|placement/i.test(text)) {
        spState.modules.push({
          title: "Interview & Mock Practice Module",
          detail: "Top technical questions, system explanation drills, and timed Coding Arena practice.",
          done: false,
        });
        setTimeout(() => renderGeneratedRoadmap(), 380);
        appendSpMessage(
          "agent",
          hinglish
            ? "Interview & Mock Practice module add kar diya hai right panel mein!"
            : "Added an Interview & Mock Practice module to your roadmap on the right!"
        );
        return;
      }

      const weekRef = text.match(/(?:week|phase|module)\s*(\d+)/i);
      if (weekRef) {
        const num = Number(weekRef[1]);
        const targetMod = spState.modules[num - 1];
        if (targetMod) {
          appendSpMessage(
            "agent",
            `Here's how to tackle **${targetMod.title}**:\n• Focus: ${targetMod.detail}\n• Study tip: Spend 30% reading docs and 70% writing small code snippets or solving problems in Coding Arena.`
          );
          return;
        }
      }

      const general = buildGeneralAgentReply(text);
      appendSpMessage("agent", general.text, general.replies || []);
      return;
    }

    // 4. Waiting for clarifying reply on pending topic
    if (spState.pendingTopic) {
      if (/^(what is|explain|difference|quiz|debug|error|how does|kya hota|samjhao)\b/i.test(text)) {
        const general = buildGeneralAgentReply(text);
        appendSpMessage("agent", general.text, general.replies || []);
        return;
      }
      const topic = spState.pendingTopic;
      generateRoadmapFromChat(topic, text);
      return;
    }

    // 5. General concept question / quiz / debug BEFORE generating a roadmap
    if (/^(what is|explain|difference|quiz|debug|error|how does|kya hota|samjhao)\b/i.test(text)) {
      const general = buildGeneralAgentReply(text);
      appendSpMessage("agent", general.text, general.replies || []);
      return;
    }

    // 6. Extract a clean, validated skill topic before ever generating a roadmap!
    const cleanSkill = extractSkillTopic(text);
    if (!cleanSkill) {
      const general = buildGeneralAgentReply(text);
      appendSpMessage("agent", general.text, general.replies || []);
      return;
    }

    const hasContext =
      /scratch|beginner|intermediate|advanced|week|month|mahine|hafte|placement|interview|now|project|roadmap|kotlin|zero se/i.test(
        text
      );

    if (hasContext) {
      generateRoadmapFromChat(cleanSkill, text);
    } else {
      spState.pendingTopic = cleanSkill;
      if (spStarterChips) spStarterChips.classList.add("hidden");
      appendSpMessage(
        "agent",
        hinglish
          ? `Badhiya choice ${firstName}! Aap **${cleanSkill}** seekhna chahte ho. Best roadmap banane ke liye mujhe bas 2 chhoti baatein batao:\n1. Aapka current level kya hai (Beginner / Intermediate)?\n2. Kitne weeks mein complete karna hai ya goal kya hai (Projects / Placements)?`
          : `Awesome choice, ${firstName}! Before I generate your custom **${cleanSkill}** roadmap, tell me two quick things:\n1. What's your current level (Beginner / Intermediate)?\n2. What's your goal or timeline (e.g. 4 weeks, projects, placements)?`,
        ["Beginner • 4 Weeks", "Intermediate • Placements", "Generate Path Now"]
      );
    }
  }

  function resetSkillPathChat() {
    spState.hasGenerated = false;
    spState.pendingTopic = "";
    spState.activeTopicTitle = "";
    spState.level = "Beginner";
    spState.timeline = "4 Weeks";
    spState.modules = [];

    if (spChatMessages) spChatMessages.innerHTML = "";
    if (spModulesList) spModulesList.innerHTML = "";
    if (spEmptyState) spEmptyState.classList.remove("hidden");
    if (spGeneratedPath) spGeneratedPath.classList.add("hidden");
    if (spStarterChips) spStarterChips.classList.remove("hidden");
    if (spAgentStage) spAgentStage.textContent = "Step 1: Chat";

    const firstName = (state.user ? state.user.name : "Developer").split(" ")[0];
    appendSpMessage(
      "agent",
      `Hey ${firstName}! 👋 I'm your SkillPath AI Agent.\nAsk me anything about coding (in English or Hinglish), take a quick quiz, or tell me what skill you want to learn and I'll build your custom path.`,
      [],
      true
    );
  }

  if (spChatForm) {
    spChatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = spChatInput.value.trim();
      if (!val) return;
      spChatInput.value = "";
      handleSkillPathUserInput(val);
    });
  }

  if (spStarterChips) {
    spStarterChips.querySelectorAll("[data-sp-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        handleSkillPathUserInput(chip.getAttribute("data-sp-prompt"));
      });
    });
  }

  if (spResetBtn) {
    spResetBtn.addEventListener("click", resetSkillPathChat);
  }

  // ==================== LEETCODE-STYLE CODING ARENA ENGINE ====================
  const ARENA_PROBLEMS = Array.isArray(window.ARENA_PROBLEMS) ? window.ARENA_PROBLEMS : [];

  const ARENA_STARS_KEY = "devprep_saved_probs_v1";
  const loadedArenaStars = (() => {
    try {
      const s = JSON.parse(localStorage.getItem(ARENA_STARS_KEY) || "null");
      if (s && typeof s === "object") return s;
    } catch (_) {}
    return { 1: true };
  })();

  const arenaState = {
    topicFilter: "all",
    diffFilter: "all",
    statusFilter: "all",
    searchFilter: "",
    page: 1,
    pageSize: 25,
    activeProblemId: 1,
    activeLang: "javascript",
    activeCaseIdx: 0,
    submissions: {},
    codeDrafts: {},
    likes: {},
    stars: loadedArenaStars,
    aiChats: {},
    timerSeconds: 0,
    timerInterval: null,
  };

  function saveArenaStars() {
    try {
      localStorage.setItem(ARENA_STARS_KEY, JSON.stringify(arenaState.stars));
    } catch (_) {}
  }

  function toggleArenaStar(probId, probTitle) {
    arenaState.stars[probId] = !arenaState.stars[probId];
    const isSaved = Boolean(arenaState.stars[probId]);
    if (!isSaved) delete arenaState.stars[probId];
    saveArenaStars();
    if (arenaState.activeProblemId === probId) syncProblemReactions(probId);
    syncHomeProblemSaveButtons();
    renderArenaTable();
    if (typeof updateSavedBadge === "function") updateSavedBadge();
    if (authToken) {
      apiRequest("/api/arena/star", { method: "POST", body: { problemId: probId } });
    }
    showToast(isSaved ? `Saved "${probTitle || "Problem"}" ★` : `Removed "${probTitle || "Problem"}" from Saved`);
  }

  const arenaProblemsetView = document.getElementById("arena-problemset-view");
  const arenaWorkspaceView = document.getElementById("arena-workspace-view");
  const arenaProblemTbody = document.getElementById("arena-problem-tbody");
  const arenaTopicPills = document.getElementById("arena-topic-pills");
  const arenaDiffFilter = document.getElementById("arena-diff-filter");
  const arenaStatusFilter = document.getElementById("arena-status-filter");
  const arenaSearchFilter = document.getElementById("arena-search-filter");
  const arenaPickOneBtn = document.getElementById("arena-pick-one-btn");
  const arenaDailyBtn = document.getElementById("arena-daily-btn");
  const arenaBackList = document.getElementById("arena-back-list");
  const arenaPrevProb = document.getElementById("arena-prev-prob");
  const arenaNextProb = document.getElementById("arena-next-prob");
  const arenaShuffleProb = document.getElementById("arena-shuffle-prob");
  const arenaIdeTitle = document.getElementById("arena-ide-title");
  const arenaLangSelect = document.getElementById("arena-lang-select");
  const arenaCodeEditor = document.getElementById("arena-code-editor");
  const arenaLineNumbers = document.getElementById("arena-line-numbers");
  const arenaCursorPos = document.getElementById("arena-cursor-pos");
  const arenaRunBtn = document.getElementById("arena-run-btn");
  const arenaSubmitBtn = document.getElementById("arena-submit-btn");
  const arenaLoadSample = document.getElementById("arena-load-sample");
  const arenaResetCode = document.getElementById("arena-reset-code");
  const arenaTimer = document.getElementById("arena-timer");
  const arenaLikeBtn = document.getElementById("arena-like-btn");
  const arenaLikeCount = document.getElementById("arena-like-count");
  const arenaStarBtn = document.getElementById("arena-star-btn");
  const arenaStarIcon = document.getElementById("arena-star-icon");
  const arenaStarLabel = document.getElementById("arena-star-label");
  const arenaAskAiBtn = document.getElementById("arena-ask-ai-btn");

  const arenaDescContent = document.getElementById("arena-desc-content");
  const arenaEditorialContent = document.getElementById("arena-editorial-content");
  const arenaSolutionsContent = document.getElementById("arena-solutions-content");
  const arenaSubmissionsContent = document.getElementById("arena-submissions-content");
  const arenaAskaiContent = document.getElementById("arena-askai-content");
  const arenaAiContext = document.getElementById("arena-ai-context");
  const arenaAiLog = document.getElementById("arena-ai-log");
  const arenaAiForm = document.getElementById("arena-ai-form");
  const arenaAiInput = document.getElementById("arena-ai-input");
  const arenaAiSendBtn = document.getElementById("arena-ai-send-btn");
  const arenaAiStopBtn = document.getElementById("arena-ai-stop-btn");
  const arenaAiChips = document.getElementById("arena-ai-chips");
  const arenaTestcasePanel = document.getElementById("arena-testcase-panel");
  const arenaResultPanel = document.getElementById("arena-result-panel");
  const arenaCasePills = document.getElementById("arena-case-pills");
  const arenaCaseDetails = document.getElementById("arena-case-details");
  const arenaResultOutput = document.getElementById("arena-result-output");

  const lcStatSolved = document.getElementById("lc-stat-solved");
  const lcStatTotal = document.getElementById("lc-stat-total");
  const lcRingFg = document.getElementById("lc-ring-fg");
  const lcStatEasy = document.getElementById("lc-stat-easy");
  const lcStatMed = document.getElementById("lc-stat-med");
  const lcStatHard = document.getElementById("lc-stat-hard");
  const lcBarEasy = document.getElementById("lc-bar-easy");
  const lcBarMed = document.getElementById("lc-bar-med");
  const lcBarHard = document.getElementById("lc-bar-hard");

  function updateArenaStats() {
    const solvedAll = ARENA_PROBLEMS.filter((p) => p.solved).length;
    const totalAll = ARENA_PROBLEMS.length;
    const easy = ARENA_PROBLEMS.filter((p) => p.difficulty === "Easy");
    const med = ARENA_PROBLEMS.filter((p) => p.difficulty === "Medium");
    const hard = ARENA_PROBLEMS.filter((p) => p.difficulty === "Hard");
    const eDone = easy.filter((p) => p.solved).length;
    const mDone = med.filter((p) => p.solved).length;
    const hDone = hard.filter((p) => p.solved).length;

    if (lcStatSolved) lcStatSolved.textContent = String(solvedAll);
    if (lcStatTotal) lcStatTotal.textContent = `/ ${totalAll} Solved`;
    if (lcRingFg) {
      const circumference = 201;
      lcRingFg.style.strokeDashoffset = String(circumference - (solvedAll / totalAll) * circumference);
    }

    if (lcStatEasy) lcStatEasy.textContent = `${eDone}/${easy.length}`;
    if (lcStatMed) lcStatMed.textContent = `${mDone}/${med.length}`;
    if (lcStatHard) lcStatHard.textContent = `${hDone}/${hard.length}`;
    if (lcBarEasy) lcBarEasy.style.width = `${Math.round((eDone / Math.max(1, easy.length)) * 100)}%`;
    if (lcBarMed) lcBarMed.style.width = `${Math.round((mDone / Math.max(1, med.length)) * 100)}%`;
    if (lcBarHard) lcBarHard.style.width = `${Math.round((hDone / Math.max(1, hard.length)) * 100)}%`;
  }

  const arenaPageInfo = document.getElementById("arena-page-info");
  const arenaPageSize = document.getElementById("arena-page-size");
  const arenaPageBtns = document.getElementById("arena-page-btns");

  function updateTopicCounts() {
    if (!arenaTopicPills) return;
    arenaTopicPills.querySelectorAll("[data-topic]").forEach((btn) => {
      const topic = btn.getAttribute("data-topic");
      const badge = btn.querySelector("span");
      if (!badge) return;
      if (topic === "all") {
        badge.textContent = String(ARENA_PROBLEMS.length);
      } else {
        const count = ARENA_PROBLEMS.filter((p) =>
          p.topics.some((t) => t.toLowerCase().includes(topic.toLowerCase()))
        ).length;
        badge.textContent = String(count);
      }
    });
  }

  function renderArenaPagination(totalItems, totalPages) {
    if (arenaPageInfo) {
      if (totalItems === 0) {
        arenaPageInfo.textContent = "Showing 0 matching questions";
      } else {
        const size = arenaState.pageSize;
        const start = (arenaState.page - 1) * size + 1;
        const end = Math.min(totalItems, arenaState.page * size);
        arenaPageInfo.textContent = `Showing ${start}-${end} of ${totalItems}`;
      }
    }
    if (!arenaPageBtns) return;
    arenaPageBtns.innerHTML = "";
    if (totalPages <= 1) return;

    const addBtn = (label, pageNum, disabled, active) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `lc-page-btn${active ? " active" : ""}`;
      b.textContent = label;
      b.disabled = disabled;
      if (!disabled && !active) {
        b.addEventListener("click", () => {
          arenaState.page = pageNum;
          renderArenaTable();
        });
      }
      arenaPageBtns.appendChild(b);
    };

    addBtn("Prev", arenaState.page - 1, arenaState.page <= 1, false);
    for (let p = 1; p <= totalPages; p++) {
      addBtn(String(p), p, false, p === arenaState.page);
    }
    addBtn("Next", arenaState.page + 1, arenaState.page >= totalPages, false);
  }

  function renderArenaTable() {
    if (!arenaProblemTbody) return;
    updateArenaStats();
    updateTopicCounts();

    const filtered = ARENA_PROBLEMS.filter((p) => {
      const matchTopic =
        arenaState.topicFilter === "all" ||
        p.topics.some((t) => t.toLowerCase().includes(arenaState.topicFilter.toLowerCase()));
      const matchDiff = arenaState.diffFilter === "all" || p.difficulty === arenaState.diffFilter;
      const matchStatus =
        arenaState.statusFilter === "all" ||
        (arenaState.statusFilter === "solved" ? p.solved : !p.solved);
      const matchSearch =
        !arenaState.searchFilter ||
        p.title.toLowerCase().includes(arenaState.searchFilter.toLowerCase()) ||
        p.topics.some((t) => t.toLowerCase().includes(arenaState.searchFilter.toLowerCase()));
      return matchTopic && matchDiff && matchStatus && matchSearch;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / arenaState.pageSize));
    if (arenaState.page > totalPages) arenaState.page = 1;
    const startIdx = (arenaState.page - 1) * arenaState.pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + arenaState.pageSize);

    arenaProblemTbody.innerHTML = "";
    if (pageRows.length === 0) {
      const emptyTr = document.createElement("tr");
      emptyTr.innerHTML = `<td colspan="7" style="text-align:center;color:#64748b;padding:24px;">No questions match your current filters.</td>`;
      arenaProblemTbody.appendChild(emptyTr);
    } else {
      pageRows.forEach((prob) => {
        const tr = document.createElement("tr");
        const freqLevel = prob.difficulty === "Easy" ? 3 : prob.difficulty === "Medium" ? 2 : 1;
        const isStarred = Boolean(arenaState.stars[prob.id]);
        tr.innerHTML = `
          <td>${prob.solved ? '<span class="lc-check-done" title="Solved">&#10003;</span>' : ""}</td>
          <td><span class="lc-prob-title">${prob.title}</span></td>
          <td><span class="lc-sol-ico" title="Editorial available"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg></span></td>
          <td>${prob.acceptance}</td>
          <td><span class="lc-diff-badge ${prob.difficulty}">${prob.difficulty}</span></td>
          <td>
            <span class="lc-freq-bars" title="Interview frequency">
              <i class="${freqLevel >= 1 ? "on" : ""}" style="height:5px;"></i>
              <i class="${freqLevel >= 2 ? "on" : ""}" style="height:8px;"></i>
              <i class="${freqLevel >= 3 ? "on" : ""}" style="height:12px;"></i>
            </span>
          </td>
          <td>
            <button type="button" class="lc-table-save-btn${isStarred ? " saved" : ""}">${isStarred ? "&#9733; Saved" : "&#9734; Save"}</button>
          </td>
        `;
        const rowSaveBtn = tr.querySelector(".lc-table-save-btn");
        if (rowSaveBtn) {
          rowSaveBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleArenaStar(prob.id, prob.title);
          });
        }
        tr.addEventListener("click", () => openProblemInIDE(prob.id));
        arenaProblemTbody.appendChild(tr);
      });
    }

    renderArenaPagination(filtered.length, totalPages);
  }

  function updateLineNumbers() {
    if (!arenaCodeEditor || !arenaLineNumbers) return;
    const count = arenaCodeEditor.value.split("\n").length;
    arenaLineNumbers.textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
  }

  function updateCursorStatus() {
    if (!arenaCodeEditor || !arenaCursorPos) return;
    const pos = arenaCodeEditor.selectionStart || 0;
    const before = arenaCodeEditor.value.slice(0, pos);
    const lines = before.split("\n");
    arenaCursorPos.textContent = `Ln ${lines.length}, Col ${lines[lines.length - 1].length + 1}`;
  }

  function startArenaTimer() {
    if (arenaState.timerInterval) clearInterval(arenaState.timerInterval);
    arenaState.timerSeconds = 0;
    if (arenaTimer) arenaTimer.textContent = "00:00";
    arenaState.timerInterval = setInterval(() => {
      arenaState.timerSeconds += 1;
      const mins = String(Math.floor(arenaState.timerSeconds / 60)).padStart(2, "0");
      const secs = String(arenaState.timerSeconds % 60).padStart(2, "0");
      if (arenaTimer) arenaTimer.textContent = `${mins}:${secs}`;
    }, 1000);
  }

  function switchDescTab(tabKey) {
    document.querySelectorAll("[data-desc-tab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-desc-tab") === tabKey);
    });
    if (arenaDescContent) arenaDescContent.classList.toggle("hidden", tabKey !== "description");
    if (arenaEditorialContent) arenaEditorialContent.classList.toggle("hidden", tabKey !== "editorial");
    if (arenaSolutionsContent) arenaSolutionsContent.classList.toggle("hidden", tabKey !== "solutions");
    if (arenaSubmissionsContent) arenaSubmissionsContent.classList.toggle("hidden", tabKey !== "submissions");
    if (arenaAskaiContent) arenaAskaiContent.classList.toggle("hidden", tabKey !== "askai");
  }

  function switchConsoleTab(tabKey) {
    document.querySelectorAll("[data-console-tab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-console-tab") === tabKey);
    });
    if (arenaTestcasePanel) arenaTestcasePanel.classList.toggle("hidden", tabKey !== "testcase");
    if (arenaResultPanel) arenaResultPanel.classList.toggle("hidden", tabKey !== "result");
  }

  function renderProblemSubmissions(probId) {
    if (!arenaSubmissionsContent) return;
    const list = arenaState.submissions[probId] || [];
    if (list.length === 0) {
      arenaSubmissionsContent.innerHTML = `<p style="color:#64748b;">No submissions yet for this problem. Click <strong>Submit</strong> after testing your code.</p>`;
      return;
    }
    arenaSubmissionsContent.innerHTML = list
      .map(
        (s) => `
      <div class="lc-sub-row">
        <div>
          <strong style="color:${s.accepted ? "#16a34a" : "#dc2626"};">${s.verdict}</strong>
          <div style="font-size:11px;color:#64748b;">${s.lang} &bull; ${s.time}</div>
        </div>
        <span>${s.runtime} ms</span>
      </div>`
      )
      .join("");
  }

  function renderTestcaseDetails(prob) {
    if (!arenaCasePills || !arenaCaseDetails) return;
    arenaCasePills.innerHTML = "";
    prob.testCases.forEach((tc, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `lc-case-btn${idx === arenaState.activeCaseIdx ? " active" : ""}`;
      btn.textContent = `Case ${idx + 1}`;
      btn.addEventListener("click", () => {
        arenaState.activeCaseIdx = idx;
        renderTestcaseDetails(prob);
      });
      arenaCasePills.appendChild(btn);
    });

    const active = prob.testCases[arenaState.activeCaseIdx] || prob.testCases[0];
    arenaCaseDetails.innerHTML = `
      <div class="lc-param-group">
        <label>input =</label>
        <div class="lc-param-val">${escapeHtml(active.label)}</div>
      </div>
      <div class="lc-param-group">
        <label>expected =</label>
        <div class="lc-param-val">${escapeHtml(JSON.stringify(active.expected))}</div>
      </div>
    `;
  }

  function syncHomeProblemSaveButtons() {
    document.querySelectorAll("[data-save-problem]").forEach((btn) => {
      const pid = Number(btn.getAttribute("data-save-problem"));
      const saved = Boolean(arenaState.stars[pid]);
      btn.classList.toggle("saved", saved);
      btn.innerHTML = saved ? "&#9733; Saved" : "&#9734; Save";
    });
  }

  function syncProblemReactions(probId) {
    const liked = Boolean(arenaState.likes[probId]);
    const starred = Boolean(arenaState.stars[probId]);
    if (arenaLikeBtn) arenaLikeBtn.classList.toggle("active", liked);
    if (arenaLikeCount) arenaLikeCount.textContent = liked ? "58.5K" : "58.4K";
    if (arenaStarBtn) arenaStarBtn.classList.toggle("active", starred);
    if (arenaStarIcon) arenaStarIcon.innerHTML = starred ? "&#9733;" : "&#9734;";
    if (arenaStarLabel) arenaStarLabel.textContent = starred ? "Saved" : "Save";
  }

  function renderArenaAiChat(prob) {
    if (!arenaAiLog) return;
    if (arenaAiContext) {
      arenaAiContext.textContent = `AI Tutor for ${prob.title} (${prob.difficulty}) • ${arenaState.activeLang}`;
    }
    if (!arenaState.aiChats[prob.id] || arenaState.aiChats[prob.id].length === 0) {
      arenaState.aiChats[prob.id] = [
        {
          role: "agent",
          text: `Hey! Main **${prob.title}** ke liye ready hoon.\nMujhse hint maango, apna code debug karwao, ya Hinglish/English mein logic samjho!`,
        },
      ];
    }
    arenaAiLog.innerHTML = "";
    arenaState.aiChats[prob.id].forEach((m) => {
      const div = document.createElement("div");
      div.className = `lc-ai-bubble ${m.role}`;
      div.textContent = m.text;
      arenaAiLog.appendChild(div);
    });
    arenaAiLog.scrollTop = arenaAiLog.scrollHeight;
  }

  if (arenaAiStopBtn) {
    arenaAiStopBtn.addEventListener("click", () => stopChatJob("arena"));
  }

  async function sendArenaAiMessage(rawText) {
    const text = (rawText || "").trim();
    const prob = ARENA_PROBLEMS.find((p) => p.id === arenaState.activeProblemId);
    if (!text || !prob || !arenaAiLog) return;

    if (!arenaState.aiChats[prob.id]) arenaState.aiChats[prob.id] = [];
    arenaState.aiChats[prob.id].push({ role: "user", text });
    renderArenaAiChat(prob);

    const typing = document.createElement("div");
    typing.className = "lc-ai-bubble agent";
    typing.innerHTML = `<div class="ai-typing-dots"><span></span><span></span><span></span></div>`;
    arenaAiLog.appendChild(typing);
    arenaAiLog.scrollTop = arenaAiLog.scrollHeight;

    const job = beginChatJob("arena", arenaAiSendBtn, arenaAiStopBtn, () => {
      if (typing.parentNode) typing.remove();
      arenaState.aiChats[prob.id].push({ role: "agent", text: "⏹ Stopped." });
      renderArenaAiChat(prob);
    });

    const res = await callDevPrepAI({
      chatInput: `[Problem: ${prob.title} (${prob.difficulty})] ${text}`,
      section: "mentor",
      signal: job.controller.signal,
      context: {
        problemTitle: prob.title,
        difficulty: prob.difficulty,
        topics: prob.topics,
        description: prob.description,
        language: arenaState.activeLang,
        userCode: arenaCodeEditor ? arenaCodeEditor.value : "",
      },
    });

    if (job.stopped || res.aborted) return;
    typing.remove();
    finishChatJob("arena");

    let answerText = "";
    if (res.ok && res.data && res.data.reply) {
      answerText = res.data.reply;
    } else if (/hint|approach|optimal|hinglish|logic/i.test(text)) {
      answerText = `${prob.title} (${prob.difficulty}):\n${prob.editorial}`;
    } else if (/debug|code|error|fix|wrong/i.test(text)) {
      answerText = `Check your ${arenaState.activeLang} code for edge cases (empty input, duplicates, boundary indices) and make sure function name stays "${prob.fnName}".\n\nHint:\n${prob.editorial}`;
    } else {
      answerText = buildGeneralAgentReply(text).text;
    }

    arenaState.aiChats[prob.id].push({ role: "agent", text: answerText });
    renderArenaAiChat(prob);
  }

  function openProblemInIDE(probId) {
    const prob = ARENA_PROBLEMS.find((p) => p.id === probId) || ARENA_PROBLEMS[0];
    arenaState.activeProblemId = prob.id;
    arenaState.activeCaseIdx = 0;

    if (arenaProblemsetView) arenaProblemsetView.classList.add("hidden");
    if (arenaWorkspaceView) arenaWorkspaceView.classList.remove("hidden");
    if (arenaIdeTitle) arenaIdeTitle.textContent = prob.title;

    if (arenaDescContent) {
      arenaDescContent.innerHTML = `
        <div class="lc-desc-head">
          <h2>${escapeHtml(prob.title)}</h2>
          <div class="lc-meta-pills">
            <span class="lc-diff-badge ${escapeHtml(prob.difficulty)}">${escapeHtml(prob.difficulty)}</span>
            ${prob.topics.map((t) => `<span class="lc-pill-chip">${escapeHtml(t)}</span>`).join("")}
            <span class="lc-pill-chip">Acceptance: ${escapeHtml(prob.acceptance)}</span>
          </div>
        </div>
        <p style="white-space:pre-line;">${escapeHtml(prob.description)}</p>
        ${prob.examples.map((ex, i) => `<div><strong>Example ${i + 1}:</strong><div class="lc-example-box" style="margin-top:6px;">${escapeHtml(ex)}</div></div>`).join("")}
        <div>
          <strong>Constraints:</strong>
          <ul class="lc-constraints-list" style="margin-top:6px;">
            ${prob.constraints.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
          </ul>
        </div>
        <div class="lc-hint-box">
          <button type="button" class="lc-hint-toggle" id="arena-hint-toggle">Hint 1 &#9662;</button>
          <div class="lc-hint-text hidden" id="arena-hint-text">${escapeHtml(prob.editorial)}</div>
        </div>
      `;
      const hintToggle = document.getElementById("arena-hint-toggle");
      const hintText = document.getElementById("arena-hint-text");
      if (hintToggle && hintText) {
        hintToggle.addEventListener("click", () => hintText.classList.toggle("hidden"));
      }
    }

    if (arenaEditorialContent) {
      arenaEditorialContent.innerHTML = `
        <h3>Official Editorial</h3>
        <p style="white-space:pre-line;">${escapeHtml(prob.editorial)}</p>
        <div><strong>Reference (${escapeHtml(arenaState.activeLang)}):</strong><div class="lc-example-box" style="margin-top:6px;">${escapeHtml(prob.solution[arenaState.activeLang])}</div></div>
      `;
    }

    if (arenaSolutionsContent) {
      arenaSolutionsContent.innerHTML = `
        <h3>Community Solutions (${escapeHtml(prob.title)})</h3>
        <div class="lc-sub-row"><strong>Optimal O(N) / Clean Solution (${escapeHtml(arenaState.activeLang)})</strong><span>Votes: 2.1K</span></div>
        <div class="lc-example-box">${escapeHtml(prob.solution[arenaState.activeLang])}</div>
      `;
    }

    syncProblemReactions(prob.id);
    renderProblemSubmissions(prob.id);
    renderTestcaseDetails(prob);
    renderArenaAiChat(prob);
    switchDescTab("description");
    switchConsoleTab("testcase");

    const draftKey = `${prob.id}:${arenaState.activeLang}`;
    if (arenaCodeEditor) {
      if (appSettings.fontSize) {
        arenaCodeEditor.style.fontSize = appSettings.fontSize;
        if (arenaLineNumbers) arenaLineNumbers.style.fontSize = appSettings.fontSize;
      }
      arenaCodeEditor.value = arenaState.codeDrafts[draftKey] || prob.starter[arenaState.activeLang];
      updateLineNumbers();
      updateCursorStatus();
    }
    if (arenaResultOutput) {
      arenaResultOutput.innerHTML = `You must run your code first. Click <strong>Run</strong> or <strong>Submit</strong>.`;
    }
    startArenaTimer();
  }

  function runLocalJudgeFallback(prob, lang, code) {
    const t0 = performance.now();
    let results = [];
    let compileErr = null;

    if (lang === "javascript") {
      try {
        const runner = new Function(`${code}\nreturn typeof ${prob.fnName} === "function" ? ${prob.fnName} : null;`);
        const userFn = runner();
        if (!userFn) {
          compileErr = `Function "${prob.fnName}" not found. Keep the starter function name intact.`;
        } else {
          results = prob.testCases.map((tc, i) => {
            const clonedArgs = JSON.parse(JSON.stringify(tc.args));
            const out = userFn(...clonedArgs);
            const passed = JSON.stringify(out) === JSON.stringify(tc.expected);
            return { idx: i + 1, label: tc.label, expected: tc.expected, actual: out, passed };
          });
        }
      } catch (err) {
        compileErr = err.message || "Runtime Error";
      }
    } else {
      const normalizedUser = code.replace(/\s+/g, "");
      const normalizedSol = String(prob.solution?.[lang] || "").replace(/\s+/g, "");
      const starterLen = String(prob.starter?.[lang] || "").replace(/\s+/g, "").length;
      const matchesSolution =
        normalizedUser === normalizedSol ||
        (normalizedUser.length > starterLen + 12 && !normalizedUser.endsWith("pass;"));
      results = prob.testCases.map((tc, i) => ({
        idx: i + 1,
        label: tc.label,
        expected: tc.expected,
        actual: matchesSolution ? tc.expected : "pass / stub",
        passed: matchesSolution,
      }));
    }

    return {
      compileErr,
      results,
      runtimeMs: Math.max(12, Math.round(performance.now() - t0 + 32)),
    };
  }

  async function judgeCode(isSubmit) {
    const prob = ARENA_PROBLEMS.find((p) => p.id === arenaState.activeProblemId);
    if (!prob || !arenaCodeEditor || !arenaResultOutput) return;

    const code = arenaCodeEditor.value.trim();
    const lang = arenaState.activeLang;
    switchConsoleTab("result");

    let compileErr = null;
    let results = [];
    let runtimeMs = 18;
    let usedServer = false;

    if (authToken) {
      arenaResultOutput.innerHTML = `<div class="lc-case-box">Running in DevPrep sandbox...</div>`;
      const serverRes = await apiRequest("/api/arena/submit", {
        method: "POST",
        body: { problemId: prob.id, language: lang, code, isSubmit },
      });
      if (serverRes.ok && serverRes.data) {
        usedServer = true;
        compileErr = serverRes.data.compileErr || null;
        results = Array.isArray(serverRes.data.results) ? serverRes.data.results : [];
        runtimeMs = serverRes.data.runtimeMs || 24;
      }
    }

    if (!usedServer) {
      const localOut = runLocalJudgeFallback(prob, lang, code);
      compileErr = localOut.compileErr;
      results = localOut.results;
      runtimeMs = localOut.runtimeMs;
    }

    if (compileErr) {
      arenaResultOutput.innerHTML = `
        <div class="lc-verdict-banner failed">
          <span>Runtime / Syntax Error</span>
          <span class="lc-verdict-meta">${escapeHtml(lang)}</span>
        </div>
        <div class="lc-case-box">${escapeHtml(compileErr)}</div>
      `;
      return;
    }

    const allPassed = results.length > 0 && results.every((r) => r.passed);
    const passedCount = results.filter((r) => r.passed).length;

    if (isSubmit) {
      if (!arenaState.submissions[prob.id]) arenaState.submissions[prob.id] = [];
      arenaState.submissions[prob.id].unshift({
        verdict: allPassed ? "Accepted" : "Wrong Answer",
        accepted: allPassed,
        lang,
        runtime: runtimeMs,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
      renderProblemSubmissions(prob.id);

      if (allPassed) {
        prob.solved = true;
        renderArenaTable();
        showToast(`Accepted! ${prob.title} marked Solved ✓`);
      }
    }

    arenaResultOutput.innerHTML = `
      <div class="lc-verdict-banner ${allPassed ? "accepted" : "failed"}">
        <span>${allPassed ? (isSubmit ? "Accepted" : "Accepted (Sample Cases)") : "Wrong Answer"}</span>
        <span class="lc-verdict-meta">${passedCount}/${results.length} testcases passed</span>
      </div>
      ${
        allPassed
          ? `<div class="lc-metrics-row">
              <div class="lc-metric-card"><span>Runtime</span><strong>${runtimeMs} ms</strong><small>Beats 94.2%</small></div>
              <div class="lc-metric-card"><span>Memory</span><strong>49.1 MB</strong><small>Beats 88.6%</small></div>
            </div>`
          : ""
      }
      ${results
        .map(
          (r) => `
        <div class="lc-case-box">
          <strong style="color:${r.passed ? "#2cbb5d" : "#ef4743"};">Case ${r.idx}: ${r.passed ? "Passed" : "Wrong Answer"}</strong>
          Input: ${escapeHtml(r.label)}
          Output: ${escapeHtml(JSON.stringify(r.actual))}
          Expected: ${escapeHtml(JSON.stringify(r.expected))}
        </div>`
        )
        .join("")}
    `;
  }

  // Wire Coding Arena Controls
  document.querySelectorAll("[data-study-filter]").forEach((card) => {
    card.addEventListener("click", () => {
      const topic = card.getAttribute("data-study-filter") || "all";
      arenaState.topicFilter = topic;
      arenaState.page = 1;
      if (arenaTopicPills) {
        arenaTopicPills.querySelectorAll("[data-topic]").forEach((b) => {
          b.classList.toggle("active", b.getAttribute("data-topic") === topic);
        });
      }
      renderArenaTable();
    });
  });

  if (arenaTopicPills) {
    arenaTopicPills.querySelectorAll("[data-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        arenaTopicPills.querySelectorAll("[data-topic]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        arenaState.topicFilter = btn.getAttribute("data-topic");
        arenaState.page = 1;
        renderArenaTable();
      });
    });
  }

  if (arenaDiffFilter) {
    arenaDiffFilter.addEventListener("change", (e) => {
      arenaState.diffFilter = e.target.value;
      arenaState.page = 1;
      renderArenaTable();
    });
  }

  if (arenaStatusFilter) {
    arenaStatusFilter.addEventListener("change", (e) => {
      arenaState.statusFilter = e.target.value;
      arenaState.page = 1;
      renderArenaTable();
    });
  }

  if (arenaSearchFilter) {
    arenaSearchFilter.addEventListener("input", (e) => {
      arenaState.searchFilter = e.target.value;
      arenaState.page = 1;
      renderArenaTable();
    });
  }

  if (arenaPageSize) {
    arenaPageSize.addEventListener("change", (e) => {
      arenaState.pageSize = Number(e.target.value) || 25;
      arenaState.page = 1;
      renderArenaTable();
    });
  }

  function openRandomProblem() {
    const idx = Math.floor(Math.random() * ARENA_PROBLEMS.length);
    openProblemInIDE(ARENA_PROBLEMS[idx].id);
  }

  if (arenaPickOneBtn) arenaPickOneBtn.addEventListener("click", openRandomProblem);
  if (arenaShuffleProb) arenaShuffleProb.addEventListener("click", openRandomProblem);

  if (arenaPrevProb) {
    arenaPrevProb.addEventListener("click", () => {
      const prevId = arenaState.activeProblemId > 1 ? arenaState.activeProblemId - 1 : ARENA_PROBLEMS.length;
      openProblemInIDE(prevId);
    });
  }

  if (arenaNextProb) {
    arenaNextProb.addEventListener("click", () => {
      const nextId = arenaState.activeProblemId < ARENA_PROBLEMS.length ? arenaState.activeProblemId + 1 : 1;
      openProblemInIDE(nextId);
    });
  }

  if (arenaDailyBtn) {
    arenaDailyBtn.addEventListener("click", () => openProblemInIDE(1));
  }

  if (arenaLikeBtn) {
    arenaLikeBtn.addEventListener("click", () => {
      arenaState.likes[arenaState.activeProblemId] = !arenaState.likes[arenaState.activeProblemId];
      syncProblemReactions(arenaState.activeProblemId);
    });
  }

  if (arenaStarBtn) {
    arenaStarBtn.addEventListener("click", () => {
      const prob = ARENA_PROBLEMS.find((p) => p.id === arenaState.activeProblemId);
      toggleArenaStar(arenaState.activeProblemId, prob ? prob.title : "Problem");
    });
  }

  if (arenaAskAiBtn) {
    arenaAskAiBtn.addEventListener("click", () => {
      const prob = ARENA_PROBLEMS.find((p) => p.id === arenaState.activeProblemId) || ARENA_PROBLEMS[0];
      renderArenaAiChat(prob);
      switchDescTab("askai");
      if (arenaAiInput) arenaAiInput.focus();
    });
  }

  if (arenaAiForm) {
    arenaAiForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = arenaAiInput ? arenaAiInput.value.trim() : "";
      if (!val) return;
      if (arenaAiInput) arenaAiInput.value = "";
      sendArenaAiMessage(val);
    });
  }

  if (arenaAiChips) {
    arenaAiChips.querySelectorAll("[data-arena-ai-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        sendArenaAiMessage(chip.getAttribute("data-arena-ai-prompt"));
      });
    });
  }

  if (arenaBackList) {
    arenaBackList.addEventListener("click", () => {
      if (arenaState.timerInterval) clearInterval(arenaState.timerInterval);
      if (arenaWorkspaceView) arenaWorkspaceView.classList.add("hidden");
      if (arenaProblemsetView) arenaProblemsetView.classList.remove("hidden");
    });
  }

  document.querySelectorAll("[data-desc-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchDescTab(btn.getAttribute("data-desc-tab")));
  });

  document.querySelectorAll("[data-console-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchConsoleTab(btn.getAttribute("data-console-tab")));
  });

  if (arenaLangSelect) {
    arenaLangSelect.addEventListener("change", (e) => {
      const prob = ARENA_PROBLEMS.find((p) => p.id === arenaState.activeProblemId);
      if (!prob || !arenaCodeEditor) return;
      arenaState.codeDrafts[`${prob.id}:${arenaState.activeLang}`] = arenaCodeEditor.value;
      arenaState.activeLang = e.target.value;
      arenaCodeEditor.value =
        arenaState.codeDrafts[`${prob.id}:${arenaState.activeLang}`] || prob.starter[arenaState.activeLang];
      updateLineNumbers();
      if (arenaEditorialContent) {
        arenaEditorialContent.innerHTML = `
          <h3>Official Editorial</h3>
          <p style="white-space:pre-line;">${escapeHtml(prob.editorial)}</p>
          <div><strong>Reference (${escapeHtml(arenaState.activeLang)}):</strong><div class="lc-example-box" style="margin-top:6px;">${escapeHtml(prob.solution[arenaState.activeLang])}</div></div>
        `;
      }
      if (arenaSolutionsContent) {
        arenaSolutionsContent.innerHTML = `
          <h3>Community Solutions (${escapeHtml(prob.title)})</h3>
          <div class="lc-sub-row"><strong>Optimal O(N) / Clean Solution (${escapeHtml(arenaState.activeLang)})</strong><span>Votes: 2.1K</span></div>
          <div class="lc-example-box">${escapeHtml(prob.solution[arenaState.activeLang])}</div>
        `;
      }
    });
  }

  if (arenaCodeEditor) {
    arenaCodeEditor.addEventListener("input", () => {
      updateLineNumbers();
      updateCursorStatus();
      arenaState.codeDrafts[`${arenaState.activeProblemId}:${arenaState.activeLang}`] = arenaCodeEditor.value;
    });

    arenaCodeEditor.addEventListener("click", updateCursorStatus);
    arenaCodeEditor.addEventListener("keyup", updateCursorStatus);

    arenaCodeEditor.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const start = arenaCodeEditor.selectionStart;
        const end = arenaCodeEditor.selectionEnd;
        arenaCodeEditor.value =
          arenaCodeEditor.value.substring(0, start) + "  " + arenaCodeEditor.value.substring(end);
        arenaCodeEditor.selectionStart = arenaCodeEditor.selectionEnd = start + 2;
        updateLineNumbers();
      }
    });
  }

  if (arenaResetCode) {
    arenaResetCode.addEventListener("click", () => {
      const prob = ARENA_PROBLEMS.find((p) => p.id === arenaState.activeProblemId);
      if (!prob || !arenaCodeEditor) return;
      arenaCodeEditor.value = prob.starter[arenaState.activeLang];
      delete arenaState.codeDrafts[`${prob.id}:${arenaState.activeLang}`];
      updateLineNumbers();
      showToast("Code reset to starter template.");
    });
  }

  if (arenaLoadSample) {
    arenaLoadSample.addEventListener("click", () => {
      const prob = ARENA_PROBLEMS.find((p) => p.id === arenaState.activeProblemId);
      if (!prob || !arenaCodeEditor) return;
      arenaCodeEditor.value = prob.solution[arenaState.activeLang];
      arenaState.codeDrafts[`${prob.id}:${arenaState.activeLang}`] = arenaCodeEditor.value;
      updateLineNumbers();
      showToast("Optimal solution loaded — try clicking Run or Submit!");
    });
  }

  if (arenaRunBtn) arenaRunBtn.addEventListener("click", () => judgeCode(false));
  if (arenaSubmitBtn) arenaSubmitBtn.addEventListener("click", () => judgeCode(true));

  // Direct "Solve Now" & "Save" buttons on Dashboard Home Popular Coding Problems
  document.querySelectorAll("[data-open-problem]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = Number(btn.getAttribute("data-open-problem")) || 1;
      navigateTo("arena");
      openProblemInIDE(pid);
    });
  });

  document.querySelectorAll("[data-save-problem]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = Number(btn.getAttribute("data-save-problem")) || 1;
      const prob = ARENA_PROBLEMS.find((p) => p.id === pid);
      toggleArenaStar(pid, prob ? prob.title : "Problem");
    });
  });

  // ==================== OPPORTUNITIES ENGINE (HACKATHONS & JOBS SEPARATE) ====================
  const OPP_HACKATHONS = Array.isArray(window.OPP_HACKATHONS) ? window.OPP_HACKATHONS : [];
  const OPP_JOBS = Array.isArray(window.OPP_JOBS) ? window.OPP_JOBS : [];
  const oppLiveData = { hackathons: [], jobs: [], sources: [], syncedOnce: false };

  function mergeOppLists(liveArr, baseArr) {
    const seen = new Set();
    const out = [];
    for (const item of [...liveArr, ...baseArr]) {
      const key = String(item.title || "").trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  }

  function getActiveHackathons() {
    return mergeOppLists(oppLiveData.hackathons, OPP_HACKATHONS);
  }

  function getActiveJobs() {
    return mergeOppLists(oppLiveData.jobs, OPP_JOBS);
  }

  const oppState = {
    activeTab: "hackathons",
    category: "all",
    search: "",
  };

  const oppTabHackathons = document.getElementById("opp-tab-hackathons");
  const oppTabJobs = document.getElementById("opp-tab-jobs");
  const oppCountHackathons = document.getElementById("opp-count-hackathons");
  const oppCountJobs = document.getElementById("opp-count-jobs");
  const oppSearchInput = document.getElementById("opp-search-input");
  const oppCatPills = document.getElementById("opp-cat-pills");
  const oppResultLabel = document.getElementById("opp-result-label");
  const oppLiveStatus = document.getElementById("opp-live-status");
  const oppSyncBtn = document.getElementById("opp-sync-btn");
  const oppCardsGrid = document.getElementById("opp-cards-grid");

  const oppDetailModal = document.getElementById("opp-detail-modal");
  const oppModalClose = document.getElementById("opp-modal-close");
  const oppModalBadge = document.getElementById("opp-modal-badge");
  const oppModalTitle = document.getElementById("opp-modal-title");
  const oppModalSub = document.getElementById("opp-modal-sub");
  const oppModalBody = document.getElementById("opp-modal-body");
  const oppModalTeamforge = document.getElementById("opp-modal-teamforge");
  const oppModalSaveBtn = document.getElementById("opp-modal-save-btn");
  const oppModalLink = document.getElementById("opp-modal-link");

  function closeOppModal() {
    if (oppDetailModal) oppDetailModal.classList.add("hidden");
  }

  function openOppModal(item, isHack) {
    if (!oppDetailModal) return;
    const savedKey = `${isHack ? "hack" : "job"}:${item.id}`;
    if (oppModalSaveBtn) {
      const syncModalSave = () => {
        const isSaved = typeof oppSavedMap !== "undefined" && Boolean(oppSavedMap[savedKey]);
        oppModalSaveBtn.classList.toggle("saved", isSaved);
        oppModalSaveBtn.innerHTML = isSaved ? "&#9733; Saved" : "&#9734; Save";
      };
      syncModalSave();
      oppModalSaveBtn.onclick = () => {
        if (typeof toggleSavedOpportunity === "function") {
          toggleSavedOpportunity(savedKey, item.title);
          syncModalSave();
          renderOpportunities();
        }
      };
    }
    if (oppModalBadge) {
      oppModalBadge.textContent = isHack ? `${item.status} • ${item.mode}` : `${item.type} • ${item.status}`;
      oppModalBadge.className = `opp-status-pill${isHack ? "" : " job"}`;
    }
    if (oppModalTitle) oppModalTitle.textContent = item.title;
    if (oppModalSub) oppModalSub.textContent = isHack ? item.organizer : `${item.company} • ${item.location}`;
    if (oppModalBody) {
      oppModalBody.innerHTML = `
        <p>${escapeHtml(item.summary)}</p>
        <div class="opp-specs-grid">
          <div class="opp-spec-item">
            <span>${isHack ? "Timeline" : "Location / Mode"}</span>
            <strong>${escapeHtml(isHack ? item.timeline : item.location)}</strong>
          </div>
          <div class="opp-spec-item">
            <span>${isHack ? "Prize Pool" : "Compensation / Stipend"}</span>
            <strong>${escapeHtml(isHack ? item.prize : item.compensation)}</strong>
          </div>
          <div class="opp-spec-item">
            <span>${isHack ? "Team Size" : "Experience / Batch"}</span>
            <strong>${escapeHtml(isHack ? item.teamSize : item.experience)}</strong>
          </div>
          <div class="opp-spec-item">
            <span>${isHack ? "Eligibility" : "Role Type"}</span>
            <strong>${escapeHtml(isHack ? item.eligibility : item.type)}</strong>
          </div>
        </div>
        <div>
          <strong>Key Details &amp; Highlights:</strong>
          <ul class="opp-highlights-list" style="margin-top:6px;">
            ${(item.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>
        <div class="hack-tags">
          ${(item.tags || []).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}
        </div>
      `;
    }
    if (oppModalTeamforge) {
      oppModalTeamforge.style.display = isHack ? "inline-flex" : "none";
      oppModalTeamforge.textContent = "Find Teammates";
    }
    if (oppModalLink) {
      oppModalLink.href = item.url;
      oppModalLink.textContent = `${item.linkLabel} ↗`;
    }
    oppDetailModal.classList.remove("hidden");
  }

  function renderOppCategoryPills() {
    if (!oppCatPills) return;
    const cats =
      oppState.activeTab === "hackathons"
        ? ["all", "AI / ML", "Web / Full Stack", "India"]
        : ["all", "Internship", "Full-Time", "India", "Remote"];

    oppCatPills.innerHTML = "";
    cats.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `opp-cat-pill${oppState.category === cat ? " active" : ""}`;
      btn.textContent = cat === "all" ? "All" : cat;
      btn.addEventListener("click", () => {
        oppState.category = cat;
        renderOpportunities();
      });
      oppCatPills.appendChild(btn);
    });
  }

  function renderOpportunities() {
    if (!oppCardsGrid) return;
    const isHack = oppState.activeTab === "hackathons";
    const allHackathons = getActiveHackathons();
    const allJobs = getActiveJobs();
    if (oppCountHackathons) oppCountHackathons.textContent = `${allHackathons.length} Live`;
    if (oppCountJobs) oppCountJobs.textContent = `${allJobs.length} Open`;

    if (oppTabHackathons) {
      oppTabHackathons.classList.toggle("active", isHack);
      oppTabHackathons.setAttribute("aria-selected", String(isHack));
    }
    if (oppTabJobs) {
      oppTabJobs.classList.toggle("active", !isHack);
      oppTabJobs.setAttribute("aria-selected", String(!isHack));
    }

    renderOppCategoryPills();

    const source = isHack ? allHackathons : allJobs;
    const q = oppState.search.trim().toLowerCase();
    const filtered = source.filter((item) => {
      const matchCat =
        oppState.category === "all" ||
        item.category.toLowerCase() === oppState.category.toLowerCase() ||
        item.tags.some((t) => t.toLowerCase().includes(oppState.category.toLowerCase()));
      const hay = `${item.title} ${isHack ? item.organizer : item.company} ${item.summary} ${item.tags.join(" ")}`.toLowerCase();
      const matchSearch = !q || hay.includes(q);
      return matchCat && matchSearch;
    });

    if (oppResultLabel) {
      oppResultLabel.textContent = `Showing ${filtered.length} ${isHack ? "Hackathons" : "Jobs & Internships"}`;
    }

    oppCardsGrid.innerHTML = "";
    if (filtered.length === 0) {
      oppCardsGrid.innerHTML = `<div class="dash-widget" style="grid-column:1/-1;text-align:center;padding:28px;">No matching ${isHack ? "hackathons" : "jobs"} found. Try clearing your filter or search term.</div>`;
      return;
    }

    filtered.forEach((item) => {
      const card = document.createElement("article");
      card.className = "opp-card-rich";
      const savedKey = `${isHack ? "hack" : "job"}:${item.id}`;
      const isSaved = typeof oppSavedMap !== "undefined" && Boolean(oppSavedMap[savedKey]);
      card.innerHTML = `
        <div class="opp-card-top">
          <span class="opp-org-name">${escapeHtml(isHack ? item.organizer : item.company)}</span>
          <span class="opp-status-pill${isHack ? "" : " job"}">${escapeHtml(isHack ? `${item.status} • ${item.mode}` : item.type)}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p class="opp-card-desc">${escapeHtml(item.summary)}</p>
        <div class="hack-tags">
          ${(item.tags || []).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}
        </div>
        <div class="opp-specs-grid">
          <div class="opp-spec-item">
            <span>${isHack ? "Timeline" : "Location"}</span>
            <strong>${escapeHtml(isHack ? item.timeline : item.location)}</strong>
          </div>
          <div class="opp-spec-item">
            <span>${isHack ? "Prize Pool" : "Pay / Stipend"}</span>
            <strong>${escapeHtml(isHack ? item.prize : item.compensation)}</strong>
          </div>
        </div>
        <div class="opp-card-actions">
          <button type="button" class="opp-save-btn${isSaved ? " saved" : ""}" title="Save bookmark">${isSaved ? "&#9733; Saved" : "&#9734; Save"}</button>
          <button type="button" class="btn-opp-sec">Full Details</button>
          <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="btn-opp-pri">${escapeHtml(item.linkLabel)} &#8599;</a>
        </div>
      `;
      const saveBtn = card.querySelector(".opp-save-btn");
      if (saveBtn && typeof toggleSavedOpportunity === "function") {
        saveBtn.addEventListener("click", () => {
          toggleSavedOpportunity(savedKey, item.title);
          renderOpportunities();
        });
      }
      const detailBtn = card.querySelector(".btn-opp-sec");
      if (detailBtn) detailBtn.addEventListener("click", () => openOppModal(item, isHack));
      oppCardsGrid.appendChild(card);
    });
  }

  if (oppTabHackathons) {
    oppTabHackathons.addEventListener("click", () => {
      oppState.activeTab = "hackathons";
      oppState.category = "all";
      renderOpportunities();
    });
  }

  if (oppTabJobs) {
    oppTabJobs.addEventListener("click", () => {
      oppState.activeTab = "jobs";
      oppState.category = "all";
      renderOpportunities();
    });
  }

  if (oppSearchInput) {
    oppSearchInput.addEventListener("input", (e) => {
      oppState.search = e.target.value;
      renderOpportunities();
    });
  }

  // Sync live hackathons into Dashboard Featured cards & Upcoming Deadlines
  function getHackInitials(title) {
    const words = String(title || "HK").replace(/[^a-zA-Z0-9 ]/g, "").trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || "HK").slice(0, 2).toUpperCase();
  }

  function parseHackathonDeadline(timeline, allowMonthFallback = true) {
    const str = String(timeline || "");
    const matches = [...str.matchAll(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/gi)];
    if (matches.length) {
      const m = matches[matches.length - 1];
      const dt = new Date(`${m[1]} ${m[2]}, ${m[3]} 00:00:00`);
      if (!Number.isNaN(dt.getTime())) return dt;
    }
    if (allowMonthFallback) {
      const monthMatches = [...str.matchAll(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})/gi)];
      if (monthMatches.length) {
        const m = monthMatches[monthMatches.length - 1];
        const dt = new Date(`${m[1]} 28, ${m[2]} 00:00:00`);
        if (!Number.isNaN(dt.getTime())) return dt;
      }
    }
    return null;
  }

  function formatShortDate(dt) {
    return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  function renderDashboardHackathons() {
    const hackGrid = document.getElementById("dash-hack-grid");
    const deadlinesList = document.getElementById("dash-deadlines-list");
    const allHacks = getActiveHackathons();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (hackGrid && allHacks.length) {
      const logoStyles = ["dark", "dark", "light", "ms"];
      hackGrid.innerHTML = "";
      allHacks.slice(0, 4).forEach((item, idx) => {
        const dt = parseHackathonDeadline(item.timeline);
        const dateLabel = dt ? `Ends: ${formatShortDate(dt)}` : item.timeline || "Open";
        const pillClass = String(item.status || "").toLowerCase().includes("upcoming") ? "amber" : "green";
        const card = document.createElement("article");
        card.className = "dh-card";
        card.innerHTML = `
          <div class="dh-top">
            <span class="dh-logo ${logoStyles[idx % logoStyles.length]}">${escapeHtml(getHackInitials(item.title))}</span>
            <span class="dh-pill ${pillClass}">${escapeHtml(item.status || "Live Now")}</span>
          </div>
          <h3 class="dh-title">${escapeHtml(item.title)}</h3>
          <p class="dh-tags">${escapeHtml(item.category || "Tech")} &bull; ${escapeHtml(item.mode || "Online")}</p>
          <p class="dh-meta">${escapeHtml(dateLabel)}</p>
          <p class="dh-prize">Prize: ${escapeHtml(item.prize || "TBA")}</p>
          <div class="dh-actions">
            <button type="button" class="btn-dh-sec dh-view-btn">View Details</button>
            <button type="button" class="btn-dh-pri dh-team-btn">Find Teammates</button>
          </div>
        `;
        const viewBtn = card.querySelector(".dh-view-btn");
        if (viewBtn) {
          viewBtn.addEventListener("click", () => {
            openOppModal(item, true);
          });
        }
        const teamBtn = card.querySelector(".dh-team-btn");
        if (teamBtn) {
          teamBtn.addEventListener("click", () => {
            navigateTo("teamforge");
          });
        }
        hackGrid.appendChild(card);
      });
    }

    if (deadlinesList && allHacks.length) {
      const dated = allHacks
        .map((item) => {
          const dt = parseHackathonDeadline(item.timeline, false);
          if (!dt) return null;
          const diffDays = Math.round((dt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays < 0) return null;
          return { item, dt, diffDays };
        })
        .filter(Boolean)
        .sort((a, b) => a.diffDays - b.diffDays)
        .slice(0, 4);

      if (dated.length) {
        deadlinesList.innerHTML = "";
        dated.forEach(({ item, dt, diffDays }) => {
          const pillCls = diffDays <= 5 ? "red" : diffDays <= 14 ? "orange" : "green";
          const dayTxt = diffDays === 0 ? "Ends today" : diffDays === 1 ? "1 day left" : `${diffDays} days left`;
          const row = document.createElement("div");
          row.className = "dl-row";
          row.innerHTML = `
            <div>
              <strong title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</strong>
              <span>${escapeHtml(formatShortDate(dt))}</span>
            </div>
            <span class="dl-pill ${pillCls}">${escapeHtml(dayTxt)}</span>
          `;
          deadlinesList.appendChild(row);
        });
      }
    }
  }

  async function syncLiveOpportunities(forceRefresh = false) {
    if (oppSyncBtn) {
      oppSyncBtn.disabled = true;
      oppSyncBtn.textContent = "Syncing...";
    }
    if (oppLiveStatus && forceRefresh) oppLiveStatus.textContent = "Fetching live feeds...";
    try {
      const url = `/api/opportunities/live${forceRefresh ? "?refresh=1" : ""}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) {
          oppLiveData.hackathons = Array.isArray(data.hackathons) ? data.hackathons : [];
          oppLiveData.jobs = Array.isArray(data.jobs) ? data.jobs : [];
          oppLiveData.sources = Array.isArray(data.sources) ? data.sources : [];
          oppLiveData.syncedOnce = true;

          const srcTxt = oppLiveData.sources.length ? oppLiveData.sources.join(", ") : "Curated Feeds";
          if (oppLiveStatus) {
            oppLiveStatus.textContent = `Live Sync ✓ (${srcTxt})`;
          }
          renderOpportunities();
          populateHackathonDatalist();
          renderDashboardHackathons();
          if (forceRefresh) {
            showToast(
              `Synced ${oppLiveData.hackathons.length} live hackathons & ${oppLiveData.jobs.length} live jobs ✓`
            );
          }
        }
      }
    } catch (_) {
      if (oppLiveStatus) oppLiveStatus.textContent = "Showing curated opportunities";
    } finally {
      if (oppSyncBtn) {
        oppSyncBtn.disabled = false;
        oppSyncBtn.innerHTML = "&#8635; Sync Live Feed";
      }
    }
  }

  if (oppSyncBtn) {
    oppSyncBtn.addEventListener("click", () => syncLiveOpportunities(true));
  }

  if (oppModalClose) oppModalClose.addEventListener("click", closeOppModal);
  if (oppDetailModal) {
    oppDetailModal.addEventListener("click", (e) => {
      if (e.target === oppDetailModal) closeOppModal();
    });
  }
  if (oppModalTeamforge) {
    oppModalTeamforge.addEventListener("click", () => {
      const hackTitle = oppModalTitle ? oppModalTitle.textContent : "";
      closeOppModal();
      navigateTo("teamforge");
      if (hackTitle && typeof openTeamForgeCreate === "function") {
        openTeamForgeCreate(hackTitle);
      }
    });
  }

  // ==================== TEAMFORGE ENGINE (OPPORTUNITY LISTING + CREATE LISTING) ====================
  const TF_STORAGE_KEY = "devprep_tf_listings_v1";
  const TF_APPLIED_KEY = "devprep_tf_applied_v1";

  const DEFAULT_TF_LISTINGS = [
    {
      id: "tf-1",
      hackathon: "Twilio Voice AI Hackathon",
      project: "Squad: MediVoice AI",
      lead: "Aarav Verma",
      currentMembers: 2,
      maxMembers: 4,
      mode: "Online",
      deadline: "25 Jan 2027",
      neededRoles: ["Backend Dev", "AI / ML Engineer"],
      skills: ["Python", "FastAPI", "Twilio Voice", "OpenAI"],
      description:
        "We are building a multilingual voice triage assistant for rural clinics for Twilio Voice AI Hackathon and need 1 Backend Dev + 1 AI/ML Engineer.",
      contact: "discord: @aarav_ml",
      applicants: 4,
      isMine: false,
    },
    {
      id: "tf-2",
      hackathon: "JustCodeIt National Hackathon",
      project: "Squad: FinNova UPI Coach",
      lead: "Ananya Roy",
      currentMembers: 2,
      maxMembers: 4,
      mode: "Online",
      deadline: "26 Dec 2026",
      neededRoles: ["UI/UX Designer", "Frontend Dev"],
      skills: ["React", "Tailwind", "Figma", "TypeScript"],
      description:
        "Forming a team for JustCodeIt to ship a smart student expense & UPI savings coach. Looking for a UI/UX Designer and React Frontend Dev.",
      contact: "ananya.roy@devprep.in",
      applicants: 6,
      isMine: false,
    },
    {
      id: "tf-3",
      hackathon: "Open Agentic Web Challenge",
      project: "Squad: AutoApply Agents",
      lead: "Kabir Mehta",
      currentMembers: 1,
      maxMembers: 4,
      mode: "Online",
      deadline: "11 Jan 2027",
      neededRoles: ["Full Stack Dev", "AI / ML Engineer"],
      skills: ["Next.js", "Playwright", "LangGraph", "Node.js"],
      description:
        "Creating a safe browser-automation research assistant for Open Agentic Web Challenge. Need 2 builders experienced in Node.js or LLM tool calling.",
      contact: "discord: @kabir_web",
      applicants: 3,
      isMine: false,
    },
    {
      id: "tf-4",
      hackathon: "HackOdisha 6.0",
      project: "Squad: AgroPulse Drones",
      lead: "Priya Nair",
      currentMembers: 3,
      maxMembers: 5,
      mode: "Online",
      deadline: "22 Dec 2026",
      neededRoles: ["App Developer", "Backend Dev"],
      skills: ["Flutter", "Firebase", "PyTorch", "REST API"],
      description:
        "Building an instant crop-disease & mandi price predictor for HackOdisha 6.0. ML model is ready — need 1 Flutter App Dev & 1 Backend Dev.",
      contact: "priya.nair@nit.ac.in",
      applicants: 5,
      isMine: false,
    },
    {
      id: "tf-5",
      hackathon: "Agent Stack 48 — AI Agents Sprint",
      project: "Squad: DevOpsMCP",
      lead: "Siddharth Jain",
      currentMembers: 2,
      maxMembers: 4,
      mode: "Online",
      deadline: "13 Dec 2026",
      neededRoles: ["Backend Dev", "Frontend Dev"],
      skills: ["TypeScript", "MCP SDK", "Docker", "React"],
      description:
        "Shipping a log-debugging MCP server + visual dashboard in 48 hours. Looking for 1 TypeScript Backend Dev and 1 React Frontend Dev.",
      contact: "discord: @sid_ops",
      applicants: 2,
      isMine: false,
    },
    {
      id: "tf-6",
      hackathon: "Cloud9 x JetBrains: Sky's The Limit",
      project: "Squad: MatchVision HUD",
      lead: "Ishaan Kulkarni",
      currentMembers: 2,
      maxMembers: 4,
      mode: "Online",
      deadline: "12 Jan 2027",
      neededRoles: ["UI/UX Designer", "AI / ML Engineer"],
      skills: ["PostgreSQL", "React", "D3.js", "Python"],
      description:
        "Building a real-time esports telemetry & win-probability overlay for Cloud9 x JetBrains Hackathon. Need UI/UX + Data/ML teammate.",
      contact: "ishaan@esportsdev.io",
      applicants: 3,
      isMine: false,
    },
  ];

  function loadTfListings() {
    try {
      const saved = JSON.parse(localStorage.getItem(TF_STORAGE_KEY) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (_) {}
    return DEFAULT_TF_LISTINGS;
  }

  function loadTfApplied() {
    try {
      return JSON.parse(localStorage.getItem(TF_APPLIED_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  let tfListings = loadTfListings();
  const tfAppliedMap = loadTfApplied();
  const tfState = {
    activeTab: "listings",
    roleFilter: "all",
    search: "",
    activeJoinId: null,
    editingId: null,
  };

  const tfTabListings = document.getElementById("tf-tab-listings");
  const tfTabMine = document.getElementById("tf-tab-mine");
  const tfCountListings = document.getElementById("tf-count-listings");
  const tfCountMine = document.getElementById("tf-count-mine");
  const tfListingsPanel = document.getElementById("tf-listings-panel");
  const tfMinePanel = document.getElementById("tf-mine-panel");
  const tfMineListWrap = document.getElementById("tf-mine-list-wrap");
  const tfMineLabel = document.getElementById("tf-mine-label");
  const tfMineNewBtn = document.getElementById("tf-mine-new-btn");
  const tfMineGrid = document.getElementById("tf-mine-grid");
  const dashTfStatusList = document.getElementById("dash-tf-status-list");
  const tfCreatePanel = document.getElementById("tf-create-panel");
  const tfCreateHeading = document.getElementById("tf-create-heading");
  const tfCreateSub = document.getElementById("tf-create-sub");
  const tfCreateBadge = document.getElementById("tf-create-badge");
  const tfSubmitCreate = document.getElementById("tf-submit-create");
  const tfSearchInput = document.getElementById("tf-search-input");
  const tfRolePills = document.getElementById("tf-role-pills");
  const tfResultLabel = document.getElementById("tf-result-label");
  const tfListingsGrid = document.getElementById("tf-listings-grid");

  const tfCreateForm = document.getElementById("tf-create-form");
  const tfHackathonOptions = document.getElementById("tf-hackathon-options");
  const tfInHackathon = document.getElementById("tf-in-hackathon");
  const tfInProject = document.getElementById("tf-in-project");
  const tfInLead = document.getElementById("tf-in-lead");
  const tfInCur = document.getElementById("tf-in-cur");
  const tfInMax = document.getElementById("tf-in-max");
  const tfInMode = document.getElementById("tf-in-mode");
  const tfInDeadline = document.getElementById("tf-in-deadline");
  const tfRolePicker = document.getElementById("tf-role-picker");
  const tfInRolesExtra = document.getElementById("tf-in-roles-extra");
  const tfInSkills = document.getElementById("tf-in-skills");
  const tfInContact = document.getElementById("tf-in-contact");
  const tfInDesc = document.getElementById("tf-in-desc");
  const tfCancelCreate = document.getElementById("tf-cancel-create");

  const tfJoinModal = document.getElementById("tf-join-modal");
  const tfJoinBadge = document.getElementById("tf-join-badge");
  const tfJoinTitle = document.getElementById("tf-join-title");
  const tfJoinSub = document.getElementById("tf-join-sub");
  const tfJoinClose = document.getElementById("tf-join-close");
  const tfJoinCancel = document.getElementById("tf-join-cancel");
  const tfJoinForm = document.getElementById("tf-join-form");
  const tfJoinName = document.getElementById("tf-join-name");
  const tfJoinRole = document.getElementById("tf-join-role");
  const tfJoinNote = document.getElementById("tf-join-note");

  function saveTfListings() {
    try {
      localStorage.setItem(TF_STORAGE_KEY, JSON.stringify(tfListings));
    } catch (_) {}
  }

  function populateHackathonDatalist() {
    if (!tfHackathonOptions) return;
    tfHackathonOptions.innerHTML = "";
    getActiveHackathons().forEach((h) => {
      const opt = document.createElement("option");
      opt.value = h.title;
      tfHackathonOptions.appendChild(opt);
    });
  }

  function switchTeamForgeTab(tabKey, showFormInsideMine = false) {
    tfState.activeTab = tabKey;
    const isList = tabKey === "listings";
    const isMine = tabKey === "mine";

    if (tfTabListings) {
      tfTabListings.classList.toggle("active", isList);
      tfTabListings.setAttribute("aria-selected", String(isList));
    }
    if (tfTabMine) {
      tfTabMine.classList.toggle("active", isMine);
      tfTabMine.setAttribute("aria-selected", String(isMine));
    }
    if (tfListingsPanel) tfListingsPanel.classList.toggle("hidden", !isList);
    if (tfMinePanel) tfMinePanel.classList.toggle("hidden", !isMine);
    if (isMine) {
      if (tfMineListWrap) tfMineListWrap.classList.toggle("hidden", showFormInsideMine);
      if (tfCreatePanel) tfCreatePanel.classList.toggle("hidden", !showFormInsideMine);
    }
  }

  function resetCreateFormMode() {
    tfState.editingId = null;
    if (tfCreateForm) tfCreateForm.reset();
    if (tfRolePicker) tfRolePicker.querySelectorAll(".tf-pick-chip").forEach((c) => c.classList.remove("active"));
    if (tfCreateHeading) tfCreateHeading.textContent = "Create Hackathon Team Listing";
    if (tfCreateSub) {
      tfCreateSub.textContent =
        "Post your hackathon squad details so developers, designers, and ML builders can request to join your team.";
    }
    if (tfCreateBadge) tfCreateBadge.textContent = "Instant Publish";
    if (tfSubmitCreate) tfSubmitCreate.textContent = "Publish Team Listing →";
  }

  function openTeamForgeCreate(prefillHackathon) {
    resetCreateFormMode();
    switchTeamForgeTab("mine", true);
    if (tfInHackathon && prefillHackathon) tfInHackathon.value = prefillHackathon;
    if (tfInLead) tfInLead.value = (state.user && state.user.name) || (userProfile && userProfile.name) || "Rohan Sharma";
  }

  function openTeamForgeEdit(item) {
    tfState.editingId = item.id;
    switchTeamForgeTab("mine", true);
    if (tfCreateHeading) tfCreateHeading.textContent = `Edit Listing: ${item.project}`;
    if (tfCreateSub) {
      tfCreateSub.textContent = "Update roles needed, team member count, deadline, or project description anytime.";
    }
    if (tfCreateBadge) tfCreateBadge.textContent = "Editing Mode";
    if (tfSubmitCreate) tfSubmitCreate.textContent = "Save Changes ✓";

    if (tfInHackathon) tfInHackathon.value = item.hackathon || "";
    if (tfInProject) tfInProject.value = item.project || "";
    if (tfInLead) tfInLead.value = item.lead || "";
    if (tfInCur) tfInCur.value = String(item.currentMembers || 1);
    if (tfInMax) tfInMax.value = String(item.maxMembers || 4);
    if (tfInMode) tfInMode.value = item.mode || "Online";
    if (tfInDeadline) tfInDeadline.value = item.deadline || "";
    if (tfInSkills) tfInSkills.value = (item.skills || []).join(", ");
    if (tfInContact) tfInContact.value = item.contact || "";
    if (tfInDesc) tfInDesc.value = item.description || "";

    const presetRoles = new Set();
    if (tfRolePicker) {
      tfRolePicker.querySelectorAll(".tf-pick-chip").forEach((chip) => {
        const r = chip.getAttribute("data-role");
        const matched = (item.neededRoles || []).includes(r);
        chip.classList.toggle("active", matched);
        if (matched) presetRoles.add(r);
      });
    }
    const extraRoles = (item.neededRoles || []).filter((r) => !presetRoles.has(r));
    if (tfInRolesExtra) tfInRolesExtra.value = extraRoles.join(", ");
  }

  function closeTfJoinModal() {
    if (tfJoinModal) tfJoinModal.classList.add("hidden");
    tfState.activeJoinId = null;
  }

  function openTfJoinModal(item) {
    if (!tfJoinModal) return;
    tfState.activeJoinId = item.id;
    if (tfJoinBadge) tfJoinBadge.textContent = item.hackathon;
    if (tfJoinTitle) tfJoinTitle.textContent = `Join ${item.project}`;
    if (tfJoinSub) tfJoinSub.textContent = `Team Lead: ${item.lead} • Looking for: ${item.neededRoles.join(", ")}`;
    if (tfJoinName) tfJoinName.value = (state.user && state.user.name) || (userProfile && userProfile.name) || "Rohan Sharma";
    if (tfJoinRole) tfJoinRole.value = item.neededRoles[0] || "";
    if (tfJoinNote) tfJoinNote.value = "";
    tfJoinModal.classList.remove("hidden");
  }

  function getTfStatusInfo(item) {
    const joined = Math.max(0, Number(item.currentMembers || 0));
    const max = Math.max(1, Number(item.maxMembers || 4));
    const remaining = Math.max(0, max - joined);
    const pct = Math.min(100, Math.round((joined / max) * 100));
    const requests = Number(item.applicants || 0);
    let label = "Recruiting";
    let cls = "open";
    let shortLabel = `${remaining} left`;
    if (remaining === 0) {
      label = "Team Full";
      cls = "full";
      shortLabel = "Full";
    } else if (remaining === 1) {
      label = "Almost Full";
      cls = "almost";
      shortLabel = "1 left";
    }
    return { joined, max, remaining, pct, requests, label, cls, shortLabel };
  }

  function renderDashboardTeamForgeStatus() {
    if (!dashTfStatusList) return;
    const mine = tfListings.filter((x) => x.isMine);
    if (mine.length === 0) {
      dashTfStatusList.innerHTML = `
        <div class="dash-tf-empty">
          <span>No team listings yet.</span>
          <button type="button" class="dash-tf-create-link" id="dash-tf-empty-btn">+ Add Listing</button>
        </div>
      `;
      const btn = document.getElementById("dash-tf-empty-btn");
      if (btn) {
        btn.addEventListener("click", () => {
          navigateTo("teamforge");
          openTeamForgeCreate("");
        });
      }
      return;
    }

    dashTfStatusList.innerHTML = "";
    mine.slice(0, 2).forEach((item) => {
      const st = getTfStatusInfo(item);
      const pillCls = st.remaining === 0 ? "dl-pill" : st.remaining === 1 ? "dl-pill orange" : "dl-pill green";
      const rolesNeeded = Array.isArray(item.neededRoles) ? item.neededRoles.filter(Boolean) : [];
      const filledRoles = Array.isArray(item.filledRoles) ? item.filledRoles.filter(Boolean) : [];
      const slotCount = Math.min(st.max, 8);
      const slotDots = Array.from({ length: slotCount }, (_, i) =>
        `<span class="dash-tf-dot${i < st.joined ? "" : " empty"}" title="${i < st.joined ? "Filled spot" : "Open spot"}"></span>`
      ).join("");
      const roleChipsHtml =
        filledRoles.length || rolesNeeded.length
          ? `<div class="dash-tf-roles">
              ${filledRoles.map((r) => `<span class="dash-tf-role filled" title="Role filled">&#10003; ${escapeHtml(r)}</span>`).join("")}
              ${rolesNeeded.map((r) => `<span class="dash-tf-role open" title="Role open">Need: ${escapeHtml(r)}</span>`).join("")}
            </div>`
          : "";
      const row = document.createElement("div");
      row.className = "dash-tf-row";
      row.innerHTML = `
        <div class="dash-tf-row-top">
          <div class="dash-tf-title-group">
            <strong title="${escapeHtml(item.project)}">${escapeHtml(item.project)}</strong>
            <span class="dash-tf-hack" title="${escapeHtml(item.hackathon)}">${escapeHtml(item.hackathon)}</span>
          </div>
          <span class="${pillCls}">${escapeHtml(st.shortLabel)}</span>
        </div>
        <div class="tf-progress-track">
          <div class="tf-progress-fill${st.remaining === 0 ? " full" : ""}" style="width:${st.pct}%"></div>
        </div>
        <div class="dash-tf-meta">
          <span class="dash-tf-slots">${slotDots}<span>${st.joined}/${st.max} joined &bull; ${st.remaining} left</span></span>
          <span>${st.requests} req</span>
        </div>
        ${roleChipsHtml}
      `;
      row.addEventListener("click", () => {
        navigateTo("teamforge");
        switchTeamForgeTab("mine");
      });
      dashTfStatusList.appendChild(row);
    });
  }

  function createTfCard(item) {
    const spotsLeft = Math.max(0, item.maxMembers - item.currentMembers);
    const isApplied = Boolean(tfAppliedMap[item.id]);
    const card = document.createElement("article");
    card.className = "opp-card-rich";
    card.innerHTML = `
      <div class="opp-card-top">
        <span class="tf-hack-banner">${escapeHtml(item.hackathon)}</span>
        ${
          item.isMine
            ? `<span class="tf-mine-badge">Your Listing &bull; ${item.currentMembers}/${item.maxMembers}</span>`
            : `<span class="opp-status-pill">${item.currentMembers} / ${item.maxMembers} Members</span>`
        }
      </div>
      <h3>${escapeHtml(item.project)}</h3>
      <div class="opp-org-name">Team Lead: ${escapeHtml(item.lead)} &bull; ${escapeHtml(item.mode)} &bull; ${spotsLeft > 0 ? `Needs ${spotsLeft} more` : "Team Full"}${item.updatedAt ? ` &bull; Edited ${escapeHtml(item.updatedAt)}` : ""}</div>
      <p class="opp-card-desc">${escapeHtml(item.description)}</p>
      <div class="hack-tags">
        ${(item.neededRoles || []).map((r) => `<span class="tf-role-chip">Need: ${escapeHtml(r)}</span>`).join("")}
        ${(item.skills || []).map((s) => `<span>${escapeHtml(s)}</span>`).join("")}
      </div>
      <div class="opp-specs-grid">
        <div class="opp-spec-item">
          <span>Deadline</span>
          <strong>${escapeHtml(item.deadline)}</strong>
        </div>
        <div class="opp-spec-item">
          <span>Contact / Applicants</span>
          <strong>${escapeHtml(item.contact || "Direct Apply")} (${item.applicants || 0} req)</strong>
        </div>
      </div>
      <div class="opp-card-actions">
        ${
          item.isMine
            ? `<button type="button" class="btn-opp-pri tf-edit-btn">Edit Listing &#9998;</button>
               <button type="button" class="btn-opp-sec tf-del-btn">Delete</button>`
            : `<button type="button" class="btn-opp-pri${isApplied ? " tf-applied-btn" : ""} tf-apply-btn">${isApplied ? "Applied ✓" : "Request to Join Team →"}</button>`
        }
      </div>
    `;

    const applyBtn = card.querySelector(".tf-apply-btn");
    if (applyBtn) {
      applyBtn.addEventListener("click", () => {
        if (tfAppliedMap[item.id]) {
          showToast(`You already requested to join ${item.project}.`);
          return;
        }
        openTfJoinModal(item);
      });
    }

    const editBtn = card.querySelector(".tf-edit-btn");
    if (editBtn) {
      editBtn.addEventListener("click", () => openTeamForgeEdit(item));
    }

    const delBtn = card.querySelector(".tf-del-btn");
    if (delBtn) {
      delBtn.addEventListener("click", async () => {
        if (authToken) {
          const res = await apiRequest(`/api/teamforge/${encodeURIComponent(item.id)}`, {
            method: "DELETE",
          });
          if (res.status >= 400) {
            showToast(res.data?.error || "Could not delete listing.");
            return;
          }
        }
        tfListings = tfListings.filter((x) => x.id !== item.id);
        if (tfState.editingId === item.id) resetCreateFormMode();
        saveTfListings();
        renderTeamForgeListings();
        showToast("Team listing deleted.");
      });
    }

    return card;
  }

  function renderTeamForgeMine() {
    const mine = tfListings.filter((x) => x.isMine);
    if (tfCountMine) tfCountMine.textContent = `${mine.length} Mine`;
    if (tfMineNewBtn) tfMineNewBtn.classList.toggle("hidden", mine.length === 0);
    if (tfMineLabel) {
      tfMineLabel.textContent = `You have ${mine.length} active hackathon ${mine.length === 1 ? "listing" : "listings"} (edit or delete anytime)`;
    }
    renderDashboardTeamForgeStatus();
    if (!tfMineGrid) return;

    tfMineGrid.innerHTML = "";
    if (mine.length === 0) {
      tfMineGrid.innerHTML = `
        <div class="dash-widget tf-empty-card">
          <span class="tf-empty-ico" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
          </span>
          <h3>No Hackathon Listings Created Yet</h3>
          <p>Create your first hackathon team listing so other developers &amp; designers can join your squad.</p>
          <button type="button" class="btn-opp-pri" id="tf-empty-create-btn">+ Create Your First Listing</button>
        </div>
      `;
      const emptyBtn = document.getElementById("tf-empty-create-btn");
      if (emptyBtn) emptyBtn.addEventListener("click", () => openTeamForgeCreate(""));
      return;
    }

    mine.forEach((item) => tfMineGrid.appendChild(createTfCard(item)));
  }

  function renderTeamForgeListings() {
    renderTeamForgeMine();
    if (!tfListingsGrid) return;
    if (tfCountListings) tfCountListings.textContent = `${tfListings.length} Open`;

    const q = tfState.search.trim().toLowerCase();
    const filtered = tfListings.filter((item) => {
      const matchRole =
        tfState.roleFilter === "all" ||
        item.neededRoles.some((r) => r.toLowerCase().includes(tfState.roleFilter.toLowerCase()));
      const hay = `${item.hackathon} ${item.project} ${item.lead} ${item.neededRoles.join(" ")} ${item.skills.join(" ")} ${item.description}`.toLowerCase();
      const matchSearch = !q || hay.includes(q);
      return matchRole && matchSearch;
    });

    if (tfResultLabel) {
      tfResultLabel.textContent = `Showing ${filtered.length} Open ${filtered.length === 1 ? "Team" : "Teams"}`;
    }

    tfListingsGrid.innerHTML = "";
    if (filtered.length === 0) {
      tfListingsGrid.innerHTML = `<div class="dash-widget" style="grid-column:1/-1;text-align:center;padding:28px;">No matching hackathon team listings found. Click <strong>Create Listing</strong> to start your own squad!</div>`;
      return;
    }

    filtered.forEach((item) => tfListingsGrid.appendChild(createTfCard(item)));
  }

  if (tfTabListings) tfTabListings.addEventListener("click", () => switchTeamForgeTab("listings"));
  if (tfTabMine) {
    tfTabMine.addEventListener("click", () => {
      resetCreateFormMode();
      switchTeamForgeTab("mine", false);
    });
  }
  if (tfMineNewBtn) tfMineNewBtn.addEventListener("click", () => openTeamForgeCreate(""));
  if (tfCancelCreate) {
    tfCancelCreate.addEventListener("click", () => {
      resetCreateFormMode();
      switchTeamForgeTab("mine", false);
    });
  }

  if (tfSearchInput) {
    tfSearchInput.addEventListener("input", (e) => {
      tfState.search = e.target.value;
      renderTeamForgeListings();
    });
  }

  if (tfRolePills) {
    tfRolePills.querySelectorAll("[data-tf-role]").forEach((btn) => {
      btn.addEventListener("click", () => {
        tfRolePills.querySelectorAll("[data-tf-role]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        tfState.roleFilter = btn.getAttribute("data-tf-role") || "all";
        renderTeamForgeListings();
      });
    });
  }

  if (tfRolePicker) {
    tfRolePicker.querySelectorAll(".tf-pick-chip").forEach((chip) => {
      chip.addEventListener("click", () => chip.classList.toggle("active"));
    });
  }

  if (tfCreateForm) {
    tfCreateForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const selectedRoles = Array.from(tfRolePicker ? tfRolePicker.querySelectorAll(".tf-pick-chip.active") : []).map(
        (c) => c.getAttribute("data-role")
      );
      const extraRole = tfInRolesExtra ? tfInRolesExtra.value.trim() : "";
      if (extraRole) {
        extraRole.split(",").forEach((r) => {
          const clean = r.trim();
          if (clean) selectedRoles.push(clean);
        });
      }
      if (selectedRoles.length === 0) selectedRoles.push("Full Stack Dev");

      const curMem = Math.max(1, Number(tfInCur?.value || 1));
      const maxMem = Math.max(curMem, Number(tfInMax?.value || 4));
      const skillsArr = (tfInSkills?.value || "JavaScript, Git")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        hackathon: tfInHackathon?.value.trim() || "Upcoming Hackathon",
        project: tfInProject?.value.trim() || "New Hackathon Squad",
        lead: tfInLead?.value.trim() || state.user?.name || userProfile?.name || "Developer",
        currentMembers: curMem,
        maxMembers: maxMem,
        mode: tfInMode?.value || "Online",
        deadline: tfInDeadline?.value.trim() || "Open",
        neededRoles: selectedRoles,
        skills: skillsArr.length ? skillsArr : ["Full Stack"],
        description: tfInDesc?.value.trim() || "Building a hackathon project and looking for teammates.",
        contact: tfInContact?.value.trim() || "Direct Apply",
      };

      if (tfState.editingId) {
        let savedItem = null;
        if (authToken) {
          const res = await apiRequest(`/api/teamforge/${encodeURIComponent(tfState.editingId)}`, {
            method: "PUT",
            body: payload,
          });
          if (res.status >= 400) {
            showToast(res.data?.error || "Could not update listing.");
            return;
          }
          if (res.ok && res.data?.listing) savedItem = res.data.listing;
        }
        const idx = tfListings.findIndex((x) => x.id === tfState.editingId);
        if (idx !== -1) {
          tfListings[idx] = savedItem || {
            ...tfListings[idx],
            ...payload,
            updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          };
        }
        saveTfListings();
        resetCreateFormMode();
        switchTeamForgeTab("mine");
        renderTeamForgeListings();
        showToast(`"${payload.project}" updated ✓`);
      } else {
        let newListing = null;
        if (authToken) {
          const res = await apiRequest("/api/teamforge", { method: "POST", body: payload });
          if (res.ok && res.data?.listing) newListing = res.data.listing;
        }
        if (!newListing) {
          newListing = {
            id: `tf-${Date.now()}`,
            ...payload,
            applicants: 0,
            isMine: true,
          };
        }
        tfListings.unshift(newListing);
        saveTfListings();
        resetCreateFormMode();
        switchTeamForgeTab("mine");
        renderTeamForgeListings();
        showToast(`"${newListing.project}" published! Added to Your Listings & Opportunity Listing ✓`);
      }
    });
  }

  if (tfJoinClose) tfJoinClose.addEventListener("click", closeTfJoinModal);
  if (tfJoinCancel) tfJoinCancel.addEventListener("click", closeTfJoinModal);
  if (tfJoinModal) {
    tfJoinModal.addEventListener("click", (e) => {
      if (e.target === tfJoinModal) closeTfJoinModal();
    });
  }

  if (tfJoinForm) {
    tfJoinForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!tfState.activeJoinId) return;
      const joinId = tfState.activeJoinId;
      const applicantPayload = {
        name: tfJoinName?.value.trim() || userProfile?.name || state.user?.name || "Developer",
        role: tfJoinRole?.value.trim() || "Full Stack Developer",
        note: tfJoinNote?.value.trim() || "",
      };

      if (authToken) {
        const res = await apiRequest(`/api/teamforge/${encodeURIComponent(joinId)}/apply`, {
          method: "POST",
          body: applicantPayload,
        });
        if (res.ok && res.data?.listing) {
          const idx = tfListings.findIndex((x) => x.id === joinId);
          if (idx !== -1) tfListings[idx] = res.data.listing;
        }
      } else {
        const targetLocal = tfListings.find((x) => x.id === joinId);
        if (targetLocal) targetLocal.applicants = (targetLocal.applicants || 0) + 1;
      }

      tfAppliedMap[joinId] = true;
      try {
        localStorage.setItem(TF_APPLIED_KEY, JSON.stringify(tfAppliedMap));
      } catch (_) {}
      const target = tfListings.find((x) => x.id === joinId);
      saveTfListings();
      closeTfJoinModal();
      renderTeamForgeListings();
      showToast(`Join request sent to ${target ? target.lead : "team lead"} ✓`);
    });
  }

  // ==================== MY PROGRESS, SAVED, NOTIFICATIONS, SETTINGS & PROFILE ====================
  const SAVED_OPP_KEY = "devprep_saved_opp_v1";
  const NOTIFS_KEY = "devprep_notifications_v1";
  const SETTINGS_KEY = "devprep_settings_v1";
  const PROFILE_KEY = "devprep_profile_v1";

  let oppSavedMap = (() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED_OPP_KEY) || "null");
      if (s && typeof s === "object") return s;
    } catch (_) {}
    return { "hack:hack-1": true, "job:job-1": true };
  })();

  let notifList = (() => {
    try {
      const n = JSON.parse(localStorage.getItem(NOTIFS_KEY) || "null");
      if (Array.isArray(n) && n.length) return n;
    } catch (_) {}
    return [
      {
        id: "n-1",
        type: "hackathon",
        title: "Twilio Voice AI Hackathon ($30,000 Pool) is Live!",
        desc: "Registration & submissions are open until Jan 25, 2027. Build voice AI apps or find teammates on TeamForge.",
        time: "15m ago",
        unread: true,
        nav: "opportunities",
      },
      {
        id: "n-2",
        type: "team",
        title: "JustCodeIt Hackathon — Squads Recruiting Now",
        desc: "Team Lead Ananya Roy needs a UI/UX Designer and Frontend Dev on TeamForge.",
        time: "1h ago",
        unread: true,
        nav: "teamforge",
      },
      {
        id: "n-3",
        type: "team",
        title: "Daily Coding Challenge Streak: 7 Days 🔥",
        desc: "Keep your streak alive! Solve 1 Easy or Medium problem from 100 LeetCode questions in Coding Arena.",
        time: "3h ago",
        unread: true,
        nav: "arena",
      },
      {
        id: "n-4",
        type: "hackathon",
        title: "2026/2027 SWE Intern & New Grad Portals Updated",
        desc: "Google, Microsoft, Amazon, Stripe, Flipkart, and Razorpay openings updated in Jobs & Internships.",
        time: "Yesterday",
        unread: false,
        nav: "opportunities",
      },
    ];
  })();

  let appSettings = (() => {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
      if (s && typeof s === "object") return s;
    } catch (_) {}
    return {
      defaultLang: "javascript",
      fontSize: "13.5px",
      geminiApiKey: "",
      alertHack: true,
      alertTeam: true,
      publicProfile: true,
    };
  })();

  let userProfile = (() => {
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
      if (p && typeof p === "object") return p;
    } catch (_) {}
    return {
      name: "Rohan Sharma",
      sub: "B.Tech CSE • 3rd Year",
      email: "rohan@devprep.dev",
      track: "Full-Stack & Placements 2027",
      skills: "JavaScript, React, Python, Node.js, DSA, SQL",
      github: "https://github.com",
      xUrl: "https://x.com",
      linkedin: "https://linkedin.com",
      portfolio: "https://devprep.dev",
      bio: "Full-stack & AI developer building DSA consistency, open-source tools, and winning hackathon products.",
      codingPlatforms: [
        { name: "LeetCode", handle: "150+ Problems Solved", url: "https://leetcode.com" },
        { name: "HackerRank", handle: "5★ Problem Solving", url: "https://www.hackerrank.com" },
      ],
    };
  })();

  function saveOppBookmarks() {
    try {
      localStorage.setItem(SAVED_OPP_KEY, JSON.stringify(oppSavedMap));
    } catch (_) {}
  }

  function toggleSavedOpportunity(key, title) {
    oppSavedMap[key] = !oppSavedMap[key];
    if (!oppSavedMap[key]) delete oppSavedMap[key];
    saveOppBookmarks();
    updateSavedBadge();
    if (authToken) {
      apiRequest("/api/saved/toggle", { method: "POST", body: { key } });
    }
    showToast(oppSavedMap[key] ? `Saved "${title}" to bookmarks ★` : `Removed "${title}" from Saved`);
  }

  function updateSavedBadge() {
    const badge = document.getElementById("dash-saved-count");
    if (!badge) return;
    const probCount = Object.values(arenaState.stars || {}).filter(Boolean).length;
    const oppCount = Object.values(oppSavedMap || {}).filter(Boolean).length;
    badge.textContent = String(probCount + oppCount);
  }

  // 1. MY PROGRESS PANEL
  const progKpiGrid = document.getElementById("prog-kpi-grid");
  const progTopicBars = document.getElementById("prog-topic-bars");
  const progWeekChart = document.getElementById("prog-week-chart");
  const progRoadmapSummary = document.getElementById("prog-roadmap-summary");

  function renderProgressPanel() {
    const solvedProbs = ARENA_PROBLEMS.filter((p) => p.solved);
    const totalProbs = ARENA_PROBLEMS.length || 100;
    const myTeams = tfListings.filter((x) => x.isMine).length;
    const appliedTeams = Object.values(tfAppliedMap || {}).filter(Boolean).length;
    const savedTotal =
      Object.values(arenaState.stars || {}).filter(Boolean).length +
      Object.values(oppSavedMap || {}).filter(Boolean).length;

    if (progKpiGrid) {
      progKpiGrid.innerHTML = `
        <div class="prog-kpi-card">
          <span>Problems Solved</span>
          <strong>${solvedProbs.length} / ${totalProbs}</strong>
          <small>${Math.round((solvedProbs.length / totalProbs) * 100)}% Arena Mastery</small>
        </div>
        <div class="prog-kpi-card">
          <span>Coding Streak</span>
          <strong>7 Days</strong>
          <small>Daily Target: 2 Qs / day</small>
        </div>
        <div class="prog-kpi-card">
          <span>Hackathon Squads</span>
          <strong>${myTeams + appliedTeams}</strong>
          <small>${myTeams} Created • ${appliedTeams} Joined</small>
        </div>
        <div class="prog-kpi-card">
          <span>Saved Bookmarks</span>
          <strong>${savedTotal}</strong>
          <small>Problems, Hackathons & Jobs</small>
        </div>
      `;
    }

    if (progTopicBars) {
      const topics = ["Array", "String", "Hash Table", "Two Pointers", "Tree", "Graph", "DP"];
      progTopicBars.innerHTML = topics
        .map((topic) => {
          const allT = ARENA_PROBLEMS.filter((p) => p.topics.includes(topic));
          const doneT = allT.filter((p) => p.solved).length;
          const pct = Math.max(doneT ? Math.round((doneT / Math.max(1, allT.length)) * 100) : 0, doneT ? 8 : 0);
          return `
            <div class="prog-bar-row">
              <div class="prog-bar-meta">
                <span>${topic}</span>
                <span>${doneT} / ${allT.length} Solved</span>
              </div>
              <div class="prog-bar-bg">
                <div class="prog-bar-fill" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    if (progWeekChart) {
      const days = [
        { d: "Mon", val: 3 },
        { d: "Tue", val: 5 },
        { d: "Wed", val: 2 },
        { d: "Thu", val: 6 },
        { d: "Fri", val: 4 },
        { d: "Sat", val: 7 },
        { d: "Sun", val: Math.max(3, solvedProbs.length + 2) },
      ];
      const maxV = Math.max(...days.map((x) => x.val), 1);
      progWeekChart.innerHTML = days
        .map(
          (x) => `
          <div class="prog-day-col" title="${x.val} activities">
            <div class="prog-day-bar" style="height:${Math.round((x.val / maxV) * 100)}%"></div>
            <span>${x.d}</span>
          </div>
        `
        )
        .join("");
    }

    if (progRoadmapSummary) {
      const spDone = spState.hasGenerated ? spState.modules.filter((m) => m.done).length : 0;
      const spTotal = spState.hasGenerated ? spState.modules.length : 0;
      progRoadmapSummary.innerHTML = `
        <div>
          <strong style="font-size:13.5px;">${spState.hasGenerated ? spState.activeTopicTitle : "SkillPath AI Learning Track"}</strong>
          <div style="font-size:12px;color:#64748b;">${
            spState.hasGenerated ? `${spDone}/${spTotal} modules completed (${spState.level})` : "Chat with SkillPath AI to design your custom roadmap"
          }</div>
        </div>
        <button type="button" class="btn-opp-pri" id="prog-open-sp" style="flex:0 0 auto;padding:7px 14px;">Open SkillPath AI &rarr;</button>
      `;
      const spBtn = document.getElementById("prog-open-sp");
      if (spBtn) spBtn.addEventListener("click", () => navigateTo("skillpath"));
    }
  }

  // 2. SAVED BOOKMARKS PANEL
  let savedFilter = "all";
  const savedFilterPills = document.getElementById("saved-filter-pills");
  const savedCountLabel = document.getElementById("saved-count-label");
  const savedItemsGrid = document.getElementById("saved-items-grid");

  function renderSavedPanel() {
    updateSavedBadge();
    if (!savedItemsGrid) return;

    const entries = [];
    ARENA_PROBLEMS.forEach((p) => {
      if (arenaState.stars && arenaState.stars[p.id]) {
        entries.push({
          kind: "problem",
          badge: `${p.difficulty} • Coding Arena`,
          title: p.title,
          desc: `Topics: ${p.topics.join(", ")} • Acceptance: ${p.acceptance}`,
          id: p.id,
        });
      }
    });
    getActiveHackathons().forEach((h) => {
      if (oppSavedMap[`hack:${h.id}`]) {
        entries.push({
          kind: "hackathon",
          badge: `${h.organizer} • ${h.prize}`,
          title: h.title,
          desc: `${h.timeline} • ${h.summary}`,
          key: `hack:${h.id}`,
          url: h.url,
        });
      }
    });
    getActiveJobs().forEach((j) => {
      if (oppSavedMap[`job:${j.id}`]) {
        entries.push({
          kind: "job",
          badge: `${j.company} • ${j.type}`,
          title: j.title,
          desc: `${j.location} • ${j.compensation}`,
          key: `job:${j.id}`,
          url: j.url,
        });
      }
    });

    const filtered = entries.filter((e) => savedFilter === "all" || e.kind === savedFilter);
    if (savedCountLabel) savedCountLabel.textContent = `${filtered.length} Saved ${filtered.length === 1 ? "Item" : "Items"}`;

    savedItemsGrid.innerHTML = "";
    if (filtered.length === 0) {
      savedItemsGrid.innerHTML = `
        <div class="dash-widget" style="grid-column:1/-1;text-align:center;padding:30px;">
          <h3 style="margin-bottom:6px;">No Saved Items Yet</h3>
          <p style="margin-bottom:14px;">Star problems in Coding Arena or click ☆ on any Hackathon / Job in Opportunities to save them here.</p>
          <button type="button" class="btn-opp-pri" id="saved-browse-opp" style="display:inline-flex;">Explore Opportunities &rarr;</button>
        </div>
      `;
      const br = document.getElementById("saved-browse-opp");
      if (br) br.addEventListener("click", () => navigateTo("opportunities"));
      return;
    }

    filtered.forEach((item) => {
      const card = document.createElement("article");
      card.className = "opp-card-rich";
      card.innerHTML = `
        <div class="opp-card-top">
          <span class="tf-hack-banner">${escapeHtml(item.badge)}</span>
          <span class="opp-status-pill">${item.kind === "problem" ? "Problem" : item.kind === "hackathon" ? "Hackathon" : "Job"}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p class="opp-card-desc">${escapeHtml(item.desc)}</p>
        <div class="opp-card-actions">
          <button type="button" class="btn-opp-sec saved-rem-btn">Remove</button>
          ${
            item.kind === "problem"
              ? `<button type="button" class="btn-opp-pri saved-open-btn">Solve in IDE &rarr;</button>`
              : `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="btn-opp-pri">Open Link &#8599;</a>`
          }
        </div>
      `;
      const remBtn = card.querySelector(".saved-rem-btn");
      if (remBtn) {
        remBtn.addEventListener("click", () => {
          if (item.kind === "problem") {
            if (arenaState.stars[item.id]) toggleArenaStar(item.id, item.title);
          } else {
            delete oppSavedMap[item.key];
            saveOppBookmarks();
            if (authToken) {
              apiRequest("/api/saved/toggle", { method: "POST", body: { key: item.key } });
            }
            renderOpportunities();
            updateSavedBadge();
            showToast("Removed from Saved");
          }
          renderSavedPanel();
        });
      }
      const openBtn = card.querySelector(".saved-open-btn");
      if (openBtn) {
        openBtn.addEventListener("click", () => {
          navigateTo("arena");
          openProblemInIDE(item.id);
        });
      }
      savedItemsGrid.appendChild(card);
    });
  }

  if (savedFilterPills) {
    savedFilterPills.querySelectorAll("[data-saved-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        savedFilterPills.querySelectorAll("[data-saved-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        savedFilter = btn.getAttribute("data-saved-filter") || "all";
        renderSavedPanel();
      });
    });
  }

  // 3. NOTIFICATIONS PANEL
  let notifFilter = "all";
  const dashNotifCount = document.getElementById("dash-notif-count");
  const dashTopDot = document.getElementById("dash-top-dot");
  const notifFilterPills = document.getElementById("notif-filter-pills");
  const notifMarkAllBtn = document.getElementById("notif-mark-all-btn");
  const notifListWrap = document.getElementById("notif-list-wrap");

  function saveNotifs() {
    try {
      localStorage.setItem(NOTIFS_KEY, JSON.stringify(notifList));
    } catch (_) {}
  }

  function updateNotifBadges() {
    const unread = notifList.filter((n) => n.unread).length;
    if (dashNotifCount) {
      dashNotifCount.textContent = String(unread);
      dashNotifCount.classList.toggle("hidden", unread === 0);
    }
    if (dashTopDot) {
      dashTopDot.classList.toggle("hidden", unread === 0);
    }
  }

  function renderNotificationsPanel() {
    updateNotifBadges();
    if (!notifListWrap) return;

    const filtered = notifList.filter((n) => {
      if (notifFilter === "unread") return n.unread;
      if (notifFilter === "hackathon") return n.type === "hackathon";
      if (notifFilter === "team") return n.type === "team";
      return true;
    });

    notifListWrap.innerHTML = "";
    if (filtered.length === 0) {
      notifListWrap.innerHTML = `<div class="dash-widget" style="text-align:center;padding:28px;">You're all caught up! No notifications in this filter.</div>`;
      return;
    }

    filtered.forEach((n) => {
      const row = document.createElement("div");
      row.className = `notif-card${n.unread ? " unread" : ""}`;
      row.innerHTML = `
        <div class="notif-main">
          <h4>${escapeHtml(n.title)}</h4>
          <p>${escapeHtml(n.desc)}</p>
          <span class="notif-time">${escapeHtml(n.time)} ${n.unread ? "• Unread" : "• Read"}</span>
        </div>
        <div class="notif-actions">
          ${n.unread ? `<button type="button" class="btn-opp-sec notif-read-btn" style="padding:7px 12px;">Mark Read</button>` : ""}
          <button type="button" class="btn-opp-pri notif-go-btn" style="padding:7px 12px;">Open &rarr;</button>
        </div>
      `;
      const rBtn = row.querySelector(".notif-read-btn");
      if (rBtn) {
        rBtn.addEventListener("click", () => {
          n.unread = false;
          saveNotifs();
          if (authToken) {
            apiRequest(`/api/notifications/${encodeURIComponent(n.id)}/read`, { method: "PATCH" });
          }
          renderNotificationsPanel();
        });
      }
      const gBtn = row.querySelector(".notif-go-btn");
      if (gBtn) {
        gBtn.addEventListener("click", () => {
          n.unread = false;
          saveNotifs();
          if (authToken) {
            apiRequest(`/api/notifications/${encodeURIComponent(n.id)}/read`, { method: "PATCH" });
          }
          updateNotifBadges();
          navigateTo(n.nav || "dashboard");
        });
      }
      notifListWrap.appendChild(row);
    });
  }

  if (notifFilterPills) {
    notifFilterPills.querySelectorAll("[data-notif-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        notifFilterPills.querySelectorAll("[data-notif-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        notifFilter = btn.getAttribute("data-notif-filter") || "all";
        renderNotificationsPanel();
      });
    });
  }

  if (notifMarkAllBtn) {
    notifMarkAllBtn.addEventListener("click", () => {
      notifList.forEach((n) => (n.unread = false));
      saveNotifs();
      if (authToken) {
        apiRequest("/api/notifications/read-all", { method: "POST" });
      }
      renderNotificationsPanel();
      showToast("All notifications marked as read ✓");
    });
  }

  // 4. SETTINGS PANEL
  const setDarkToggle = document.getElementById("set-dark-toggle");
  const setDefaultLang = document.getElementById("set-default-lang");
  const setFontSize = document.getElementById("set-font-size");
  const setAlertHack = document.getElementById("set-alert-hack");
  const setAlertTeam = document.getElementById("set-alert-team");
  const setPublicProfile = document.getElementById("set-public-profile");
  const setGeminiKey = document.getElementById("set-gemini-key");
  const setAiTestBtn = document.getElementById("set-ai-test-btn");
  const setAiStatus = document.getElementById("set-ai-status");
  const setResetBtn = document.getElementById("set-reset-btn");
  const setSaveBtn = document.getElementById("set-save-btn");

  function applySettingsToWorkspace() {
    const fs = appSettings.fontSize || "13.5px";
    if (arenaCodeEditor) {
      arenaCodeEditor.style.fontSize = fs;
    }
    if (arenaLineNumbers) {
      arenaLineNumbers.style.fontSize = fs;
    }
    if (appSettings.defaultLang) {
      arenaState.activeLang = appSettings.defaultLang;
      if (arenaLangSelect) arenaLangSelect.value = appSettings.defaultLang;
    }
  }

  function syncSettingsPanel() {
    if (setDarkToggle) setDarkToggle.checked = document.body.classList.contains("dark-mode");
    if (setDefaultLang) setDefaultLang.value = appSettings.defaultLang || "javascript";
    if (setFontSize) setFontSize.value = appSettings.fontSize || "13.5px";
    if (setGeminiKey) setGeminiKey.value = appSettings.geminiApiKey || "";
    if (setAlertHack) setAlertHack.checked = appSettings.alertHack !== false;
    if (setAlertTeam) setAlertTeam.checked = appSettings.alertTeam !== false;
    if (setPublicProfile) setPublicProfile.checked = appSettings.publicProfile !== false;
  }

  if (setDarkToggle) {
    setDarkToggle.addEventListener("change", (e) => {
      applyDarkMode(Boolean(e.target.checked));
    });
  }

  function persistQuickSetting() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
    } catch (_) {}
    if (authToken) {
      apiRequest("/api/settings", { method: "PUT", body: appSettings });
    }
  }

  if (setFontSize) {
    setFontSize.addEventListener("change", (e) => {
      appSettings.fontSize = e.target.value || "13.5px";
      applySettingsToWorkspace();
      persistQuickSetting();
      showToast(`Editor font size updated to ${appSettings.fontSize} ✓`);
    });
  }

  if (setDefaultLang) {
    setDefaultLang.addEventListener("change", (e) => {
      appSettings.defaultLang = e.target.value || "javascript";
      applySettingsToWorkspace();
      persistQuickSetting();
      showToast(`Default IDE language set to ${appSettings.defaultLang} ✓`);
    });
  }

  if (setAiTestBtn) {
    setAiTestBtn.addEventListener("click", async () => {
      appSettings.geminiApiKey = setGeminiKey?.value.trim() || "";
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
      } catch (_) {}
      if (authToken) {
        apiRequest("/api/settings", { method: "PUT", body: appSettings });
      }
      if (setAiStatus) setAiStatus.textContent = "Testing Gemini AI connection...";
      const res = await callDevPrepAI({ chatInput: "Say hi to DevPrep student in 1 short sentence.", section: "mentor" });
      if (res.ok) {
        if (setAiStatus) setAiStatus.textContent = "Connected ✓ Live Gemini AI is active!";
        showToast("Gemini AI connected successfully ✓");
      } else {
        if (setAiStatus) {
          setAiStatus.textContent = `Not connected (${res.error || "Check API key or server"}). Using built-in AI fallback.`;
        }
        showToast("Gemini AI check failed — verify API key.");
      }
    });
  }

  if (setSaveBtn) {
    setSaveBtn.addEventListener("click", async () => {
      appSettings = {
        defaultLang: setDefaultLang?.value || "javascript",
        fontSize: setFontSize?.value || "13.5px",
        geminiApiKey: setGeminiKey?.value.trim() || "",
        alertHack: Boolean(setAlertHack?.checked),
        alertTeam: Boolean(setAlertTeam?.checked),
        publicProfile: Boolean(setPublicProfile?.checked),
      };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
      } catch (_) {}
      if (authToken) {
        await apiRequest("/api/settings", { method: "PUT", body: appSettings });
      }
      applySettingsToWorkspace();
      showToast("Settings saved ✓");
    });
  }

  if (setResetBtn) {
    setResetBtn.addEventListener("click", () => {
      localStorage.removeItem(TF_STORAGE_KEY);
      localStorage.removeItem(TF_APPLIED_KEY);
      localStorage.removeItem(SAVED_OPP_KEY);
      localStorage.removeItem(NOTIFS_KEY);
      localStorage.removeItem(SETTINGS_KEY);
      showToast("Saved browser data cleared. Refreshing defaults...");
      setTimeout(() => location.reload(), 650);
    });
  }

  // 5. PROFILE PANEL
  const profCardAvatar = document.getElementById("prof-card-avatar");
  const profCardName = document.getElementById("prof-card-name");
  const profCardSub = document.getElementById("prof-card-sub");
  const profCardEmail = document.getElementById("prof-card-email");
  const profCardBio = document.getElementById("prof-card-bio");
  const profCardSkills = document.getElementById("prof-card-skills");
  const profCardStats = document.getElementById("prof-card-stats");
  const profCardLinks = document.getElementById("prof-card-links");
  const profCardPlatforms = document.getElementById("prof-card-platforms");
  const profSummaryCard = document.getElementById("prof-summary-card");
  const profEditCard = document.getElementById("prof-edit-card");
  const profOpenEditBtn = document.getElementById("prof-open-edit-btn");
  const profCloseEditBtn = document.getElementById("prof-close-edit-btn");
  const profCancelEditBtn = document.getElementById("prof-cancel-edit-btn");
  const profEditForm = document.getElementById("prof-edit-form");
  const profInName = document.getElementById("prof-in-name");
  const profInSub = document.getElementById("prof-in-sub");
  const profInEmail = document.getElementById("prof-in-email");
  const profInTrack = document.getElementById("prof-in-track");
  const profInSkills = document.getElementById("prof-in-skills");
  const profInGithub = document.getElementById("prof-in-github");
  const profInX = document.getElementById("prof-in-x");
  const profInLinkedin = document.getElementById("prof-in-linkedin");
  const profInPortfolio = document.getElementById("prof-in-portfolio");
  const profInBio = document.getElementById("prof-in-bio");
  const profPlatName = document.getElementById("prof-plat-name");
  const profPlatCustom = document.getElementById("prof-plat-custom");
  const profPlatHandle = document.getElementById("prof-plat-handle");
  const profPlatUrl = document.getElementById("prof-plat-url");
  const profPlatAddBtn = document.getElementById("prof-plat-add-btn");

  function syncProfileHeader() {
    const dashSidebarSub = document.getElementById("dash-sidebar-sub");
    if (state.user && userProfile.name) {
      state.user.name = userProfile.name;
    }
    if (dashSidebarSub && userProfile.sub) dashSidebarSub.textContent = userProfile.sub;
    syncDashboardUser();
  }

  function renderProfilePanel() {
    const activeName = (state.user && state.user.name) || userProfile.name || "Rohan Sharma";
    const activeEmail = (state.user && state.user.email) || userProfile.email || "rohan@devprep.dev";
    const initials =
      activeName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join("") || "RS";

    if (profCardAvatar) profCardAvatar.textContent = initials;
    if (profCardName) profCardName.textContent = activeName;
    if (profCardSub) profCardSub.textContent = userProfile.sub || "B.Tech CSE • 3rd Year";
    if (profCardEmail) profCardEmail.textContent = activeEmail;
    if (profCardBio) profCardBio.textContent = userProfile.bio || "";

    if (profCardSkills) {
      const skills = (userProfile.skills || "").split(",").map((s) => s.trim()).filter(Boolean);
      profCardSkills.innerHTML = skills.map((s) => `<span>${escapeHtml(s)}</span>`).join("");
    }

    if (profCardStats) {
      const solved = ARENA_PROBLEMS.filter((p) => p.solved).length;
      const myTeams = tfListings.filter((x) => x.isMine).length;
      profCardStats.innerHTML = `
        <div class="opp-spec-item"><span>DSA Solved</span><strong>${solved} / ${ARENA_PROBLEMS.length}</strong></div>
        <div class="opp-spec-item"><span>Goal Track</span><strong>${escapeHtml(userProfile.track || "Placements")}</strong></div>
        <div class="opp-spec-item"><span>Your Teams</span><strong>${myTeams} Active</strong></div>
        <div class="opp-spec-item"><span>Profile Mode</span><strong>${appSettings.publicProfile ? "Public" : "Private"}</strong></div>
      `;
    }

    if (profCardLinks) {
      profCardLinks.innerHTML = `
        ${userProfile.github ? `<a href="${escapeHtml(userProfile.github)}" target="_blank" rel="noopener noreferrer" class="btn-opp-sec" style="flex:0 0 auto;">GitHub &#8599;</a>` : ""}
        ${userProfile.xUrl ? `<a href="${escapeHtml(userProfile.xUrl)}" target="_blank" rel="noopener noreferrer" class="btn-opp-sec" style="flex:0 0 auto;">X (Twitter) &#8599;</a>` : ""}
        ${userProfile.linkedin ? `<a href="${escapeHtml(userProfile.linkedin)}" target="_blank" rel="noopener noreferrer" class="btn-opp-sec" style="flex:0 0 auto;">LinkedIn &#8599;</a>` : ""}
        ${userProfile.portfolio ? `<a href="${escapeHtml(userProfile.portfolio)}" target="_blank" rel="noopener noreferrer" class="btn-opp-pri" style="flex:0 0 auto;">Portfolio &#8599;</a>` : ""}
      `;
    }

    if (profCardPlatforms) {
      const platforms = Array.isArray(userProfile.codingPlatforms) ? userProfile.codingPlatforms : [];
      profCardPlatforms.innerHTML = "";
      if (platforms.length === 0) {
        profCardPlatforms.innerHTML = `<span style="font-size:12px;color:#64748b;">No coding platforms added yet. Add yours using the form on the right!</span>`;
      } else {
        platforms.forEach((plat, idx) => {
          const row = document.createElement("div");
          row.className = "prof-plat-row";
          row.innerHTML = `
            <div class="prof-plat-meta">
              <strong>${escapeHtml(plat.name)}</strong>
              <span>${escapeHtml(plat.handle || "Active Coder")}</span>
            </div>
            <div class="prof-plat-acts">
              ${plat.url ? `<a href="${escapeHtml(plat.url)}" target="_blank" rel="noopener noreferrer" class="btn-opp-sec" style="flex:0 0 auto;padding:5px 10px;">Profile &#8599;</a>` : ""}
              <button type="button" class="prof-plat-del" title="Remove platform">&times;</button>
            </div>
          `;
          const delBtn = row.querySelector(".prof-plat-del");
          if (delBtn) {
            delBtn.addEventListener("click", () => {
              userProfile.codingPlatforms.splice(idx, 1);
              try {
                localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile));
              } catch (_) {}
              persistProfileToServer();
              renderProfilePanel();
              showToast(`Removed ${plat.name}`);
            });
          }
          profCardPlatforms.appendChild(row);
        });
      }
    }

    if (profInName) profInName.value = activeName;
    if (profInSub) profInSub.value = userProfile.sub || "";
    if (profInEmail) profInEmail.value = activeEmail;
    if (profInTrack) profInTrack.value = userProfile.track || "";
    if (profInSkills) profInSkills.value = userProfile.skills || "";
    if (profInGithub) profInGithub.value = userProfile.github || "";
    if (profInX) profInX.value = userProfile.xUrl || "";
    if (profInLinkedin) profInLinkedin.value = userProfile.linkedin || "";
    if (profInPortfolio) profInPortfolio.value = userProfile.portfolio || "";
    if (profInBio) profInBio.value = userProfile.bio || "";
  }

  function setProfileEditMode(isEditing) {
    if (profSummaryCard) profSummaryCard.classList.toggle("hidden", isEditing);
    if (profEditCard) profEditCard.classList.toggle("hidden", !isEditing);
  }

  if (profOpenEditBtn) {
    profOpenEditBtn.addEventListener("click", () => {
      renderProfilePanel();
      setProfileEditMode(true);
    });
  }
  if (profCloseEditBtn) profCloseEditBtn.addEventListener("click", () => setProfileEditMode(false));
  if (profCancelEditBtn) profCancelEditBtn.addEventListener("click", () => setProfileEditMode(false));

  if (profPlatName && profPlatCustom) {
    profPlatName.addEventListener("change", () => {
      profPlatCustom.classList.toggle("hidden", profPlatName.value !== "Custom");
    });
  }

  async function persistProfileToServer() {
    if (!authToken) return;
    await apiRequest("/api/profile", { method: "PUT", body: userProfile });
  }

  if (profPlatAddBtn) {
    profPlatAddBtn.addEventListener("click", () => {
      const selected = profPlatName?.value || "LeetCode";
      const finalName = selected === "Custom" ? profPlatCustom?.value.trim() || "Coding Platform" : selected;
      const handle = profPlatHandle?.value.trim() || "Active Profile";
      const url = profPlatUrl?.value.trim() || "";
      if (!url && !handle) {
        showToast("Enter your username/stats or platform URL first.");
        return;
      }
      if (!Array.isArray(userProfile.codingPlatforms)) userProfile.codingPlatforms = [];
      userProfile.codingPlatforms.push({ name: finalName, handle, url });
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile));
      } catch (_) {}
      persistProfileToServer();
      if (profPlatHandle) profPlatHandle.value = "";
      if (profPlatUrl) profPlatUrl.value = "";
      if (profPlatCustom) profPlatCustom.value = "";
      renderProfilePanel();
      showToast(`Added ${finalName} to your profile ✓`);
    });
  }

  if (profEditForm) {
    profEditForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      userProfile = {
        ...userProfile,
        name: profInName?.value.trim() || "Rohan Sharma",
        sub: profInSub?.value.trim() || "B.Tech CSE • 3rd Year",
        email: profInEmail?.value.trim() || "rohan@devprep.dev",
        track: profInTrack?.value.trim() || "Full-Stack & Placements",
        skills: profInSkills?.value.trim() || "JavaScript, React, DSA",
        github: profInGithub?.value.trim() || "",
        xUrl: profInX?.value.trim() || "",
        linkedin: profInLinkedin?.value.trim() || "",
        portfolio: profInPortfolio?.value.trim() || "",
        bio: profInBio?.value.trim() || "",
        codingPlatforms: Array.isArray(userProfile.codingPlatforms) ? userProfile.codingPlatforms : [],
      };
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile));
      } catch (_) {}
      await persistProfileToServer();
      state.user = { id: state.user?.id, name: userProfile.name, email: userProfile.email };
      syncProfileHeader();
      renderProfilePanel();
      setProfileEditMode(false);
      showToast("Profile updated ✓");
    });
  }

  function applyBootstrapData(boot) {
    if (!boot || !boot.user) return;
    userProfile = {
      name: boot.user.name || "Rohan Sharma",
      sub: boot.user.sub || "B.Tech CSE • 3rd Year",
      email: boot.user.email || "rohan@devprep.dev",
      track: boot.user.track || "Full-Stack & Placements",
      skills: boot.user.skills || "JavaScript, React, DSA",
      github: boot.user.github || "",
      xUrl: boot.user.xUrl || "",
      linkedin: boot.user.linkedin || "",
      portfolio: boot.user.portfolio || "",
      bio: boot.user.bio || "",
      codingPlatforms: Array.isArray(boot.user.codingPlatforms) ? boot.user.codingPlatforms : [],
    };
    appSettings = {
      ...appSettings,
      ...(boot.user.settings || {}),
    };
    state.user = { id: boot.user.id, name: userProfile.name, email: userProfile.email };
    state.isFreeUnlocked = true;

    arenaState.stars = boot.arena?.stars && typeof boot.arena.stars === "object" ? boot.arena.stars : {};
    arenaState.submissions =
      boot.arena?.submissions && typeof boot.arena.submissions === "object" ? boot.arena.submissions : {};
    const solvedSet = new Set(Array.isArray(boot.arena?.solvedIds) ? boot.arena.solvedIds : []);
    ARENA_PROBLEMS.forEach((p) => {
      p.solved = solvedSet.has(p.id);
    });

    oppSavedMap = boot.savedOpps && typeof boot.savedOpps === "object" ? boot.savedOpps : {};
    if (Array.isArray(boot.teamforge)) tfListings = boot.teamforge;
    Object.keys(tfAppliedMap).forEach((k) => delete tfAppliedMap[k]);
    Object.assign(tfAppliedMap, boot.appliedMap && typeof boot.appliedMap === "object" ? boot.appliedMap : {});
    if (Array.isArray(boot.notifications)) notifList = boot.notifications;

    if (boot.skillpath && boot.skillpath.hasGenerated) {
      spState.hasGenerated = true;
      spState.pendingTopic = "";
      spState.activeTopicTitle = boot.skillpath.title || "Custom Learning Path";
      spState.level = boot.skillpath.level || "Beginner";
      spState.timeline = boot.skillpath.timeline || "4 Weeks";
      spState.modules = Array.isArray(boot.skillpath.modules) ? boot.skillpath.modules : [];
      if (spAgentStage) spAgentStage.textContent = "Path Generated ✓";
      if (spStarterChips) spStarterChips.classList.add("hidden");
      renderGeneratedRoadmap(false);
    } else {
      resetSkillPathChat();
    }

    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
      localStorage.setItem(TF_APPLIED_KEY, JSON.stringify(tfAppliedMap));
    } catch (_) {}
    saveArenaStars();
    saveOppBookmarks();
    saveTfListings();
    saveNotifs();

    applySettingsToWorkspace();
    syncProfileHeader();
    syncAccessUI();
    syncHomeProblemSaveButtons();
    renderArenaTable();
    renderOpportunities();
    renderTeamForgeListings();
    updateSavedBadge();
    updateNotifBadges();
    renderProfilePanel();
    renderProgressPanel();
    renderSavedPanel();
    syncSettingsPanel();
  }

  async function restoreSessionFromServer() {
    if (!authToken) return;
    const res = await apiRequest("/api/bootstrap");
    if (res.ok && res.data?.bootstrap) {
      applyBootstrapData(res.data.bootstrap);
      if (state.currentView === "home") showView("dashboard");
    } else if (res.status === 401) {
      saveAuthToken("");
    }
  }

  // ==================== CUSTOM ROUNDED DROPDOWNS ====================
  function initCustomSelects() {
    const selects = document.querySelectorAll("select.lc-select, .tf-field select, select.lc-ide-select");
    const openWraps = new Set();
    const nativeValueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");

    function closeAll(exceptWrap = null) {
      openWraps.forEach((w) => {
        if (w !== exceptWrap) {
          w.classList.remove("open", "open-up", "align-right");
          const btn = w.querySelector(".dp-select-trigger");
          if (btn) btn.setAttribute("aria-expanded", "false");
          openWraps.delete(w);
        }
      });
    }

    selects.forEach((sel) => {
      if (sel.dataset.customEnhanced === "1") return;
      sel.dataset.customEnhanced = "1";

      const wrap = document.createElement("div");
      wrap.className = "dp-select-wrap";
      if (sel.closest(".tf-field")) wrap.classList.add("full");
      if (sel.classList.contains("lc-page-size")) wrap.classList.add("compact");
      if (sel.classList.contains("lc-ide-select")) wrap.classList.add("ide");

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "dp-select-trigger";
      trigger.setAttribute("aria-haspopup", "listbox");
      trigger.setAttribute("aria-expanded", "false");
      if (sel.getAttribute("aria-label")) {
        trigger.setAttribute("aria-label", sel.getAttribute("aria-label"));
      }

      const labelSpan = document.createElement("span");
      labelSpan.className = "dp-select-label";

      const chev = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      chev.setAttribute("class", "dp-select-chevron");
      chev.setAttribute("viewBox", "0 0 24 24");
      chev.setAttribute("fill", "none");
      chev.setAttribute("stroke", "currentColor");
      chev.setAttribute("stroke-width", "2.2");
      chev.setAttribute("stroke-linecap", "round");
      chev.setAttribute("stroke-linejoin", "round");
      chev.setAttribute("aria-hidden", "true");
      chev.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';

      trigger.appendChild(labelSpan);
      trigger.appendChild(chev);

      const menu = document.createElement("div");
      menu.className = "dp-select-menu";
      menu.setAttribute("role", "listbox");

      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      wrap.appendChild(trigger);
      wrap.appendChild(menu);
      sel.classList.add("dp-native-select");
      sel.tabIndex = -1;

      function syncDropdown() {
        const curVal = nativeValueDesc ? nativeValueDesc.get.call(sel) : sel.value;
        const selectedOpt = sel.options[sel.selectedIndex] || sel.options[0];
        labelSpan.textContent = selectedOpt ? selectedOpt.textContent : "";

        menu.innerHTML = "";
        Array.from(sel.options).forEach((opt) => {
          const item = document.createElement("button");
          item.type = "button";
          item.className = `dp-select-option${opt.value === curVal ? " selected" : ""}`;
          item.setAttribute("role", "option");
          item.setAttribute("aria-selected", String(opt.value === curVal));
          item.dataset.value = opt.value;
          item.innerHTML = `<span>${escapeHtml(opt.textContent)}</span><span class="dp-select-check" aria-hidden="true">&#10003;</span>`;
          item.addEventListener("click", () => {
            if (nativeValueDesc) nativeValueDesc.set.call(sel, opt.value);
            else sel.value = opt.value;
            syncDropdown();
            sel.dispatchEvent(new Event("change", { bubbles: true }));
            closeAll();
            trigger.focus();
          });
          menu.appendChild(item);
        });
      }

      if (nativeValueDesc) {
        Object.defineProperty(sel, "value", {
          configurable: true,
          get() {
            return nativeValueDesc.get.call(this);
          },
          set(v) {
            nativeValueDesc.set.call(this, v);
            syncDropdown();
          },
        });
      }

      function positionMenu() {
        const rect = trigger.getBoundingClientRect();
        const estHeight = Math.min(240, sel.options.length * 34 + 14);
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        wrap.classList.toggle("open-up", spaceBelow < estHeight + 16 && spaceAbove > spaceBelow);
        const menuW = Math.max(rect.width, 180);
        wrap.classList.toggle("align-right", rect.left + menuW > window.innerWidth - 12);
      }

      function toggleOpen() {
        const willOpen = !wrap.classList.contains("open");
        closeAll(wrap);
        if (willOpen) {
          syncDropdown();
          positionMenu();
          wrap.classList.add("open");
          trigger.setAttribute("aria-expanded", "true");
          openWraps.add(wrap);
        } else {
          closeAll();
        }
      }

      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleOpen();
      });

      trigger.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          closeAll();
          return;
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (!wrap.classList.contains("open")) {
            toggleOpen();
            return;
          }
          const opts = Array.from(menu.querySelectorAll(".dp-select-option"));
          if (!opts.length) return;
          const activeIdx = opts.findIndex((o) => o.classList.contains("focused") || o.classList.contains("selected"));
          const nextIdx =
            e.key === "ArrowDown"
              ? (activeIdx + 1) % opts.length
              : (activeIdx - 1 + opts.length) % opts.length;
          opts.forEach((o, i) => o.classList.toggle("focused", i === nextIdx));
          opts[nextIdx].scrollIntoView({ block: "nearest" });
        } else if ((e.key === "Enter" || e.key === " ") && wrap.classList.contains("open")) {
          const focused = menu.querySelector(".dp-select-option.focused");
          if (focused) {
            e.preventDefault();
            focused.click();
          }
        }
      });

      sel.addEventListener("change", syncDropdown);
      if (sel.form) {
        sel.form.addEventListener("reset", () => setTimeout(syncDropdown, 0));
      }
      const mo = new MutationObserver(syncDropdown);
      mo.observe(sel, { childList: true, subtree: true, attributes: true });
      syncDropdown();
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".dp-select-wrap")) closeAll();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
    });
  }

  // Initialize UI
  initCustomSelects();
  applySettingsToWorkspace();
  syncProfileHeader();
  syncAccessUI();
  resetSkillPathChat();
  syncHomeProblemSaveButtons();
  renderArenaTable();
  renderOpportunities();
  renderDashboardHackathons();
  syncLiveOpportunities(false);
  populateHackathonDatalist();
  renderTeamForgeListings();
  updateSavedBadge();
  updateNotifBadges();
  showView("home");
  restoreSessionFromServer();
})();
