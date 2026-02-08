// adminlogin.js
(() => {
  "use strict";

  // ✅ ONLY ADMIN CREDENTIALS
  const ADMIN_EMAIL = "samatarmohamed59@gmail.com";
  const ADMIN_PASSWORD = "samatar2839";

  const STORAGE_KEY = "jobbridge_admin_session";

  function getNext() {
    return new URLSearchParams(window.location.search).get("next");
  }

  function setSession(remember) {
    const session = {
      role: "admin",
      email: ADMIN_EMAIL,
      loggedInAt: new Date().toISOString()
    };

    if (remember) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      sessionStorage.removeItem(STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  function isAdminLoggedIn() {
    const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return false;

    try {
      const s = JSON.parse(raw);
      return !!(s && s.role === "admin" && s.email === ADMIN_EMAIL);
    } catch {
      return false;
    }
  }

  // ✅ If already logged in, go straight to admin.html
  if (isAdminLoggedIn()) {
    const next = getNext();
    window.location.href = next ? next : "admin.html";
    return;
  }

  const form = document.getElementById("adminLoginForm");
  const emailEl = document.getElementById("adminEmail");
  const passEl = document.getElementById("adminPassword");
  const errEl = document.getElementById("adminError");
  const btn = document.getElementById("btnAdminLogin");
  const rememberEl = document.getElementById("rememberAdmin");
  const togglePassBtn = document.getElementById("togglePass");

  togglePassBtn?.addEventListener("click", () => {
    const isPwd = passEl.type === "password";
    passEl.type = isPwd ? "text" : "password";
    togglePassBtn.innerHTML = isPwd ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errEl.classList.add("d-none");

    const email = (emailEl.value || "").trim().toLowerCase();
    const password = (passEl.value || "").toString();

    btn.disabled = true;
    const oldHTML = btn.innerHTML;
    btn.innerHTML =
      '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Logging in...';

    setTimeout(() => {
      const ok = email === ADMIN_EMAIL && password === ADMIN_PASSWORD;

      if (!ok) {
        errEl.classList.remove("d-none");
        btn.disabled = false;
        btn.innerHTML = oldHTML;
        return;
      }

      setSession(!!rememberEl.checked);

      const next = getNext();
      window.location.href = next ? next : "admin.html";
    }, 250);
  });
})();