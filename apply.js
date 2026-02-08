// apply.js
(() => {
  "use strict";

  // ===== CONFIG =====
  const BASE_URL = "http://localhost:3007";
  const JOBS_URL = `${BASE_URL}/jobs`;
  const APPLICATIONS_URL = `${BASE_URL}/applications`;

  // ===== ELEMENTS =====
  const form = document.querySelector("#formApply");
  const btnSubmit = document.querySelector("#btnSubmit");

  const jobLoading = document.querySelector("#jobLoading");
  const jobCard = document.querySelector("#jobCard");
  const jobTitleEl = document.querySelector("#jobTitle");
  const jobMetaEl = document.querySelector("#jobMeta");
  const jobCategoryEl = document.querySelector("#jobCategory");
  const jobStatusEl = document.querySelector("#jobStatus");
  const jobBackLink = document.querySelector("#jobBackLink");

  const duplicateBox = document.querySelector("#duplicateBox");
  const pageError = document.querySelector("#pageError");

  // ===== HELPERS =====
  function toast(message, type = "success") {
    const host = document.querySelector("#toastHost");
    if (!host) return alert(message);

    const id = `t_${Date.now()}`;
    const html = `
      <div class="toast align-items-center text-bg-${type} border-0 mb-2" id="${id}" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="d-flex">
          <div class="toast-body">${escapeHtml(message)}</div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
      </div>
    `;
    host.insertAdjacentHTML("beforeend", html);
    const el = document.getElementById(id);
    const t = new bootstrap.Toast(el, { delay: 2500 });
    t.show();
    el.addEventListener("hidden.bs.toast", () => el.remove());
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
  }

  function show(el) { el?.classList.remove("d-none"); }
  function hide(el) { el?.classList.add("d-none"); }

  async function handleResponse(res) {
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch {}
    if (!res.ok) throw new Error((data && data.message) || `Request failed (${res.status})`);
    return data;
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem("currentUser");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function requireAuth() {
    const u = getCurrentUser();
    if (!u) {
      const next = encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search);
      window.location.href = `login.html?next=${next}`;
      return false;
    }
    return true;
  }

  // ===== API =====
  async function getJob(jobId) {
    const res = await fetch(`${JOBS_URL}/${jobId}`);
    return await handleResponse(res);
  }

  async function hasDuplicate(jobId, email) {
    const res = await fetch(
      `${APPLICATIONS_URL}?jobId=${encodeURIComponent(jobId)}&email=${encodeURIComponent(email)}`
    );
    const data = await handleResponse(res);
    return Array.isArray(data) && data.length > 0;
  }

  async function createApplication(payload) {
    const res = await fetch(APPLICATIONS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await handleResponse(res);
  }

  // Optional: update job status after applying
  async function updateJobStatus(jobId, newStatus) {
    const res = await fetch(`${JOBS_URL}/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus })
    });
    return await handleResponse(res);
  }

  // ===== UI =====
  function renderJob(job) {
    jobTitleEl.textContent = job.title || "Untitled job";

    const loc = job.location ? `• ${job.location}` : "";
    const pay = job.pay ? `• KES ${job.pay}` : "";
    jobMetaEl.textContent = `${(job.employer || job.postedBy || "Community")} ${loc} ${pay}`.trim();

    jobCategoryEl.textContent = job.category || "General";
    jobStatusEl.textContent = job.status || "Open";

    // Back link keeps search params simple
    jobBackLink.href = "jobs.html";

    hide(jobLoading);
    show(jobCard);
  }

  function fillFromUser() {
    const user = getCurrentUser();
    if (!user) return;
    const emailInput = form.querySelector('input[name="email"]');
    const nameInput = form.querySelector('input[name="fullName"]');

    if (emailInput && user.email) emailInput.value = user.email;
    if (nameInput && user.fullName) nameInput.value = user.fullName;
  }

  // ===== INIT =====
  async function init() {
    if (!requireAuth()) return;

    const jobId = getParam("jobId");
    if (!jobId) {
      show(pageError);
      hide(jobLoading);
      return;
    }

    try {
      const job = await getJob(jobId);
      renderJob(job);
      fillFromUser();
    } catch (err) {
      console.error(err);
      show(pageError);
      hide(jobLoading);
    }
  }

  // ===== SUBMIT =====
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    hide(duplicateBox);
    hide(pageError);

    const jobId = getParam("jobId");
    if (!jobId) {
      show(pageError);
      return;
    }

    btnSubmit.disabled = true;
    const oldText = btnSubmit.textContent;
    btnSubmit.textContent = "Submitting...";

    try {
      const fd = new FormData(form);

      const payload = {
        jobId: Number(jobId),
        fullName: (fd.get("fullName") || "").toString().trim(),
        phone: (fd.get("phone") || "").toString().trim(),
        email: (fd.get("email") || "").toString().trim().toLowerCase(),
        resumeUrl: (fd.get("resumeUrl") || "").toString().trim(),
        coverLetter: (fd.get("coverLetter") || "").toString().trim(),
        status: "Submitted",
        createdAt: new Date().toISOString()
      };

      // basic validation
      if (!payload.fullName || !payload.phone || !payload.email || !payload.resumeUrl) {
        toast("Please fill all required fields.", "danger");
        return;
      }

      const dup = await hasDuplicate(jobId, payload.email);
      if (dup) {
        show(duplicateBox);
        toast("You already applied for this job.", "warning");
        return;
      }

      await createApplication(payload);

      // Optional: mark job as Taken after application
      try {
        await updateJobStatus(jobId, "Taken");
      } catch (err) {
        // not fatal if jobs endpoint differs
        console.warn("Could not update job status:", err);
      }

      toast("Application submitted successfully!", "success");

      // Redirect to jobs
      window.location.href = "jobs.html";
    } catch (err) {
      console.error(err);
      toast(err.message || "Failed to submit application", "danger");
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.textContent = oldText || "Submit Application";
    }
  });

  document.addEventListener("DOMContentLoaded", init);
})();