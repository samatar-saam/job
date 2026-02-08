const BASE_URL = "http://localhost:3004";
const USERS_URL = `${BASE_URL}/users`;

const form = document.querySelector("#formSignup");
const btn = document.querySelector("#btnSubmit");
const loginLink = document.querySelector("#loginLink");

function toast(msg) { alert(msg); }

function getNext() {
  const params = new URLSearchParams(window.location.search);
  return params.get("next"); // e.g. apply.html?jobId=2
}

const next = getNext();

// keep login link with next
if (loginLink && next) {
  loginLink.href = `login.html?next=${encodeURIComponent(next)}`;
}

async function handleResponse(res) {
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) throw new Error((data && data.message) || `Request failed (${res.status})`);
  return data;
}

async function userExists(email) {
  const res = await fetch(`${USERS_URL}?email=${encodeURIComponent(email)}`);
  const data = await handleResponse(res);
  return Array.isArray(data) && data.length > 0;
}

async function createUser(payload) {
  const res = await fetch(USERS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  btn.disabled = true;
  btn.textContent = "Creating account...";

  try {
    const fd = new FormData(form);
    const fullName = (fd.get("fullName") || "").toString().trim();
    const email = (fd.get("email") || "").toString().trim().toLowerCase();
    const password = (fd.get("password") || "").toString();
    const role = (fd.get("role") || "user").toString();

    if (!fullName || !email || !password) {
      toast("Please fill all fields.");
      return;
    }

    if (await userExists(email)) {
      toast("Account already exists. Please login.");
      window.location.href = next ? `login.html?next=${encodeURIComponent(next)}` : "login.html";
      return;
    }

    const user = await createUser({ fullName, email, password, role, createdAt: new Date().toISOString() });

    localStorage.setItem("currentUser", JSON.stringify({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role
    }));

    toast("Account created! Logged in.");

    window.location.href = next ? next : "jobs.html";
  } catch (err) {
    toast(err.message || "Signup failed");
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.textContent = "Sign Up";
  }
});