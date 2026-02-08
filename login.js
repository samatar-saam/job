const BASE_URL = "http://localhost:3007";
const USERS_URL = `${BASE_URL}/users`;

const form = document.querySelector("#formLogin");
const btn = document.querySelector("#btnLogin");
const signupLink = document.querySelector("#signupLink");

function toast(msg) { alert(msg); }

function getNext() {
  const params = new URLSearchParams(window.location.search);
  return params.get("next");
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem("currentUser");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// If already logged in, don’t stay on login page
const already = getCurrentUser();
if (already) {
  window.location.href = "index.html";
}

const next = getNext();
if (signupLink && next) {
  signupLink.href = `signup.html?next=${encodeURIComponent(next)}`;
}

async function handleResponse(res) {
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) throw new Error((data && data.message) || `Request failed (${res.status})`);
  return data;
}

async function findUser(email, password) {
  const res = await fetch(
    `${USERS_URL}?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`
  );
  const data = await handleResponse(res);
  return Array.isArray(data) ? data[0] : null;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  btn.disabled = true;
  const oldText = btn.textContent;
  btn.textContent = "Logging in...";

  try {
    const fd = new FormData(form);
    const email = (fd.get("email") || "").toString().trim().toLowerCase();
    const password = (fd.get("password") || "").toString();

    const user = await findUser(email, password);
    if (!user) {
      toast("Wrong email or password.");
      return;
    }

    localStorage.setItem("currentUser", JSON.stringify({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role
    }));

    toast("Logged in!");

    // Send them where they wanted to go, or jobs page
    window.location.href = next ? next : "jobs.html";
  } catch (err) {
    toast(err.message || "Login failed");
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.textContent = oldText || "Login";
  }
});