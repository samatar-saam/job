// admintable.js
(() => {
  "use strict";

  // ===== CONFIG =====
  const BASE_URL = "http://localhost:3007";
  const APPLICATIONS_URL = `${BASE_URL}/applications`;

  // Admin session
  const ADMIN_KEY = "jobbridge_admin_session";
  const ADMIN_EMAIL = "samatarmohamed59@gmail.com";

  // ===== ELEMENTS =====
  const tbody = document.getElementById("appsTable");
  const emptyMsg = document.getElementById("emptyMsg");
  const apiError = document.getElementById("apiError");
  const countText = document.getElementById("countText");
  const searchInput = document.getElementById("searchInput");
  const filterStatus = document.getElementById("filterStatus");
  const btnRefresh = document.getElementById("btnRefresh");
  const btnAdminLogout = document.getElementById("btnAdminLogout");

  // ===== HELPERS =====
  function isAdminLoggedIn() {
    const raw = localStorage.getItem(ADMIN_KEY) || sessionStorage.getItem(ADMIN_KEY);
    if (!raw) return false;
    try {
      const s = JSON.parse(raw);
      return !!(s && s.role === "admin" && s.email === ADMIN_EMAIL);
    } catch {
      return false;
    }
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString();
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  async function handleResponse(res) {
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch {}
    if (!res.ok) throw new Error((data && data.message) || `Request failed (${res.status})`);
    return data;
  }

  function show(el) { el?.classList.remove("d-none"); }
  function hide(el) { el?.classList.add("d-none"); }

  function badge(status) {
    const s = (status || "Submitted").toString();
    if (s === "Approved") return `<span class="badge text-bg-success">Approved</span>`;
    if (s === "Rejected") return `<span class="badge text-bg-danger">Rejected</span>`;
    return `<span class="badge text-bg-secondary">Submitted</span>`;
  }

  // ===== API (GET + PATCH) =====
  // ✅ GET method to fetch applications
  async function getApplications() {
    const res = await fetch(APPLICATIONS_URL, { method: "GET" });
    return await handleResponse(res);
  }

  // ✅ PATCH to approve/reject
  async function updateApplicationStatus(appId, newStatus) {
    const res = await fetch(`${APPLICATIONS_URL}/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus })
    });
    return await handleResponse(res);
  }

  // ===== RENDER =====
  function renderRows(apps) {
    tbody.innerHTML = "";

    const statusFilter = filterStatus.value;
    const q = (searchInput.value || "").trim().toLowerCase();

    const filtered = (apps || [])
      .filter(a => {
        if (statusFilter !== "all" && (a.status || "Submitted") !== statusFilter) return false;

        if (!q) return true;
        const hay = [
          a.fullName, a.email, a.phone,
          String(a.jobId ?? ""), String(a.id ?? "")
        ].join(" ").toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    countText.textContent = `${filtered.length} application(s) shown`;

    if (filtered.length === 0) {
      show(emptyMsg);
      return;
    }
    hide(emptyMsg);

    for (const a of filtered) {
      const resumeLink = a.resumeUrl
        ? `<a class="text-decoration-none" href="${escapeHtml(a.resumeUrl)}" target="_blank" rel="noopener">Open</a>`
        : "—";

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>
          <div class="fw-semibold">${escapeHtml(a.fullName || "—")}</div>
          <div class="text-secondary small">${escapeHtml(a.coverLetter ? a.coverLetter.slice(0, 60) : "No cover letter")} ${a.coverLetter && a.coverLetter.length > 60 ? "..." : ""}</div>
        </td>
        <td>
          <div class="text-secondary small"><i class="bi bi-envelope me-1"></i>${escapeHtml(a.email || "—")}</div>
          <div class="text-secondary small"><i class="bi bi-telephone me-1"></i>${escapeHtml(a.phone || "—")}</div>
        </td>
        <td class="fw-semibold">#${escapeHtml(a.jobId ?? "—")}</td>
        <td>${resumeLink}</td>
        <td>${badge(a.status)}</td>
        <td class="text-secondary small">${escapeHtml(fmtDate(a.createdAt))}</td>
        <td class="text-end">
          <div class="btn-group">
            <button class="btn btn-sm btn-outline-success" data-action="approve" data-id="${a.id}">
              <i class="bi bi-check2-circle me-1"></i> Approve
            </button>
            <button class="btn btn-sm btn-outline-danger" data-action="reject" data-id="${a.id}">
              <i class="bi bi-x-circle me-1"></i> Reject
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(row);
    }
  }

  // ===== STATE =====
  let allApps = [];

  async function load() {
    hide(apiError);
    hide(emptyMsg);
    countText.textContent = "Loading applications...";

    try {
      const data = await getApplications();
      allApps = Array.isArray(data) ? data : [];
      renderRows(allApps);
    } catch (err) {
      console.error(err);
      show(apiError);
      countText.textContent = "Failed to load applications.";
    }
  }

  // Approve/Reject click handler (event delegation)
  tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action][data-id]");
    if (!btn) return;

    if (!isAdminLoggedIn()) {
      window.location.href = "adminlogin.html?next=" + encodeURIComponent("admintable.html");
      return;
    }

    const id = btn.getAttribute("data-id");
    const action = btn.getAttribute("data-action");
    const newStatus = action === "approve" ? "Approved" : "Rejected";

    // UI loading state
    btn.disabled = true;
    const oldHtml = btn.innerHTML;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>${newStatus}...`;

    try {
      await updateApplicationStatus(id, newStatus);

      // update local cache without refetch
      allApps = allApps.map(a => String(a.id) === String(id) ? { ...a, status: newStatus } : a);
      renderRows(allApps);
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to update application status.");
      btn.disabled = false;
      btn.innerHTML = oldHtml;
    }
  });

  // Search/filter
  searchInput.addEventListener("input", () => renderRows(allApps));
  filterStatus.addEventListener("change", () => renderRows(allApps));
  btnRefresh.addEventListener("click", load);

  // Logout
  btnAdminLogout.addEventListener("click", () => {
    localStorage.removeItem(ADMIN_KEY);
    sessionStorage.removeItem(ADMIN_KEY);
    window.location.href = "adminlogin.html";
  });

  document.addEventListener("DOMContentLoaded", load);
})();