// auth.js
(() => {
  "use strict";

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem("currentUser");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function isLoggedIn() {
    return !!getCurrentUser();
  }

  function setNavState() {
    const browseLi = document.getElementById("navBrowseJobs");
    const loginLi = document.getElementById("navLoginBtn");
    const logoutLi = document.getElementById("navLogoutBtn");

    const loggedIn = isLoggedIn();

    // Browse Jobs: only visible when logged in
    if (browseLi) browseLi.classList.toggle("d-none", !loggedIn);

    // Login visible only when logged out
    if (loginLi) loginLi.classList.toggle("d-none", loggedIn);

    // Logout visible only when logged in
    if (logoutLi) logoutLi.classList.toggle("d-none", !loggedIn);

    // Bind logout click once
    if (logoutLi && loggedIn) {
      const btn = logoutLi.querySelector("button");
      if (btn && !btn.dataset.bound) {
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => {
          localStorage.removeItem("currentUser");
          // optional: you can also clear other auth-related keys here
          window.location.href = "index.html";
        });
      }
    }
  }

  // OPTIONAL GUARD: use on protected pages if you want
  // Example in jobs.html: <script>requireAuth();</script>
  window.requireAuth = function requireAuth() {
    if (!isLoggedIn()) {
      const next = encodeURIComponent(window.location.pathname.split("/").pop() || "index.html");
      window.location.href = `login.html?next=${next}`;
    }
  };

  document.addEventListener("DOMContentLoaded", setNavState);

  // Also re-check when user comes back to tab
  window.addEventListener("focus", setNavState);
})();