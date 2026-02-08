const grid = document.getElementById("jobsGrid");
const apiError = document.getElementById("apiError");

const search = document.getElementById("search");
const statusFilter = document.getElementById("statusFilter");
const categoryFilter = document.getElementById("categoryFilter");

const detailsModal = new bootstrap.Modal(document.getElementById("detailsModal"));
const detailsTitle = document.getElementById("detailsTitle");
const detailsBody = document.getElementById("detailsBody");
const applyJobBtn = document.getElementById("applyJobBtn");

let allJobs = [];
let selectedJob = null;

function isLoggedIn() {
  return !!localStorage.getItem("currentUser");
}

function goSignup(nextUrl) {
  window.location.href = `signup.html?next=${encodeURIComponent(nextUrl)}`;
}

function getOpenJobId() {
  const p = new URLSearchParams(window.location.search);
  return p.get("openJobId");
}

function openDetails(job) {
  selectedJob = job;

  detailsTitle.textContent = selectedJob.title;

  detailsBody.innerHTML = `
    <p><strong>Location:</strong> ${escapeHTML(selectedJob.location || "—")}</p>
    <p><strong>Category:</strong> ${escapeHTML(selectedJob.category || "—")}</p>
    <p><strong>Status:</strong> ${escapeHTML(selectedJob.status || "—")}</p>
    <hr>
    <p><strong>Description:</strong><br>${escapeHTML(selectedJob.description || "—")}</p>
    <p><strong>Contact:</strong> ${escapeHTML(selectedJob.contact || "—")}</p>
  `;

  detailsModal.show();
}

// Load jobs
async function loadJobs() {
  apiError.classList.add("d-none");
  try {
    allJobs = await apiGetJobs();
    renderJobs(allJobs);

    // auto open modal after signup/login return
    const openId = getOpenJobId();
    if (openId) {
      const job = allJobs.find(j => String(j.id) === String(openId));
      if (job) openDetails(job);

      // clean URL param
      const url = new URL(window.location.href);
      url.searchParams.delete("openJobId");
      window.history.replaceState({}, "", url.toString());
    }
  } catch {
    apiError.classList.remove("d-none");
  }
}

// Render jobs
function renderJobs(list) {
  const q = search.value.toLowerCase().trim();
  const st = statusFilter.value;
  const cat = categoryFilter.value;

  const filtered = list.filter(job => {
    const matchesSearch =
      !q ||
      (job.title || "").toLowerCase().includes(q) ||
      (job.location || "").toLowerCase().includes(q);

    const matchesStatus = st === "all" || job.status === st;
    const matchesCat = cat === "all" || job.category === cat;

    return matchesSearch && matchesStatus && matchesCat;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-12"><div class="alert alert-info">No jobs found.</div></div>`;
    return;
  }

  grid.innerHTML = filtered.map(job => `
    <div class="col-md-6 col-lg-4">
      <div class="card shadow-sm h-100">
        <div class="card-body">
          <h5 class="fw-bold">${escapeHTML(job.title || "")}</h5>
          <p class="text-secondary mb-1"><i class="bi bi-geo-alt me-1"></i>${escapeHTML(job.location || "")}</p>
          <p class="mb-2">
            <span class="badge bg-primary">${escapeHTML(job.category || "Other")}</span>
            <span class="badge bg-success ms-1">${escapeHTML(job.status || "Open")}</span>
          </p>
          <p class="small text-secondary mb-0">${escapeHTML((job.description || "").slice(0, 80))}...</p>
        </div>
        <div class="card-footer bg-white border-0">
          <button class="btn btn-outline-primary w-100" data-id="${job.id}">View Details</button>
        </div>
      </div>
    </div>
  `).join("");
}

// View details (REQUIRE REGISTER FIRST)
grid.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-id]");
  if (!btn) return;

  const id = btn.dataset.id;

  if (!isLoggedIn()) {
    // go signup then return to jobs and open modal
    goSignup(`jobs.html?openJobId=${encodeURIComponent(id)}`);
    return;
  }

  const job = allJobs.find(j => String(j.id) === String(id));
  if (!job) return;

  openDetails(job);
});

// Apply
applyJobBtn.addEventListener("click", () => {
  if (!selectedJob) return;

  const target = `apply.html?jobId=${encodeURIComponent(selectedJob.id)}`;

  if (!isLoggedIn()) {
    detailsModal.hide();
    goSignup(target);
    return;
  }

  window.location.href = target;
});

// Filters
[search, statusFilter, categoryFilter].forEach(el => {
  el.addEventListener("input", () => renderJobs(allJobs));
  el.addEventListener("change", () => renderJobs(allJobs));
});

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

loadJobs();