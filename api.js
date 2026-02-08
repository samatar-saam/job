// js/api.js

const BASE_URL = "http://localhost:3007";

// ✅ MUST match your db.json key: "jobs"
const RESOURCE = "jobs";
const API_URL = `${BASE_URL}/${RESOURCE}`;

// ✅ NEW: Applications endpoint
const APPLICATIONS_URL = `${BASE_URL}/applications`;

async function handleResponse(res) {
  // json-server returns empty body on DELETE sometimes
  if (res.status === 204) return true;

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}

  if (!res.ok) {
    const msg = (data && (data.message || JSON.stringify(data))) || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

// -------------------- JOBS --------------------
async function apiGetJobs() {
  const res = await fetch(API_URL);
  return handleResponse(res);
}

async function apiGetJob(id) {
  const res = await fetch(`${API_URL}/${id}`);
  return handleResponse(res);
}

async function apiCreateJob(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

async function apiUpdateJob(id, payload) {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

async function apiDeleteJob(id) {
  const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
  return handleResponse(res);
}

// -------------------- APPLICATIONS --------------------

// Create application (user submits)
async function apiCreateApplication(payload) {
  const res = await fetch(APPLICATIONS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

// Prevent duplicate: same jobId + same userEmail
async function apiGetApplicationsByJobAndEmail(jobId, userEmail) {
  const res = await fetch(
    `${APPLICATIONS_URL}?jobId=${encodeURIComponent(jobId)}&userEmail=${encodeURIComponent(userEmail)}`
  );
  return handleResponse(res);
}

// Admin: list all applications
async function apiGetApplications() {
  const res = await fetch(APPLICATIONS_URL);
  return handleResponse(res);
}

// Admin: approve/reject application
async function apiUpdateApplication(id, payload) {
  const res = await fetch(`${APPLICATIONS_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  return handleResponse(res);
}