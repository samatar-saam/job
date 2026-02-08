// js/home.js

const statTotal = document.getElementById("statTotal");
const statOpen = document.getElementById("statOpen");
const statTaken = document.getElementById("statTaken");
const statCompleted = document.getElementById("statCompleted");
const latestList = document.getElementById("latestList");
const apiError = document.getElementById("apiError");

function setText(el, value) {
  if (el) el.textContent = value;
}

// normalize status like "Open" / "open " / "OPEN" -> "open"
function normStatus(s) {
  return String(s || "").trim().toLowerCase();
}

function normDate(d) {
  const t = Date.parse(d);
  return Number.isFinite(t) ? t : 0;
}

function renderLatest(list) {
  if (!latestList) return;

  const latest = list
    .slice()
    .sort((a, b) => normDate(b.createdAt) - normDate(a.createdAt))
    .slice(0, 4);

  if (latest.length === 0) {
    latestList.innerHTML = `<div class="text-secondary small">No jobs posted yet.</div>`;
    return;
  }

  latestList.innerHTML = latest.map(job => {
    const urgentBadge = job.urgent
      ? `<span class="badge bg-danger ms-2">Urgent</span>`
      : "";

    const status = job.status || "Open";
    const statusLower = normStatus(status);

    const statusClass =
      statusLower === "open" ? "bg-success" :
      statusLower === "taken" ? "bg-warning text-dark" :
      "bg-secondary";

    return `
      <div class="p-3 rounded-4 border bg-light mb-2">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div class="fw-semibold">
            ${job.title || "Untitled job"} ${urgentBadge}
          </div>
          <span class="badge ${statusClass}">${status}</span>
        </div>
        <div class="text-secondary small mt-1">
          ${(job.location || "No location")} • ${(job.category || "Other")}
        </div>
        <div class="text-secondary small">
          Pay: KES ${job.payAmount ?? "N/A"} (${job.payType ?? "Fixed"}) •
          ${job.createdAt ? new Date(job.createdAt).toLocaleString() : "Just now"}
        </div>
      </div>
    `;
  }).join("");
}

async function loadDashboard() {
  apiError?.classList.add("d-none");

  try {
    // apiGetJobs() must return an array from json-server
    const data = await apiGetJobs();

    // Sometimes devs return {jobs:[...]} by mistake — handle both
    const list = Array.isArray(data) ? data : (Array.isArray(data?.jobs) ? data.jobs : []);

    const total = list.length;

    const openCount = list.filter(j => normStatus(j.status) === "open").length;
    const takenCount = list.filter(j => normStatus(j.status) === "taken").length;
    const completedCount = list.filter(j => normStatus(j.status) === "completed").length;

    setText(statTotal, total);
    setText(statOpen, openCount);
    setText(statTaken, takenCount);
    setText(statCompleted, completedCount);

    renderLatest(list);

    // Helpful debug (you can remove later)
    console.log("Dashboard loaded jobs:", list);

  } catch (err) {
    console.error("Dashboard error:", err);

    setText(statTotal, 0);
    setText(statOpen, 0);
    setText(statTaken, 0);
    setText(statCompleted, 0);
    if (latestList) latestList.innerHTML = "";

    apiError?.classList.remove("d-none");
  }
}

loadDashboard();