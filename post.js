const form = document.getElementById("jobForm");
const msg = document.getElementById("msg");
const apiError = document.getElementById("apiError");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  apiError.classList.add("d-none");
  msg.textContent = "Posting...";

  const payload = {
    title: document.getElementById("title").value.trim(),
    category: document.getElementById("category").value,
    location: document.getElementById("location").value.trim(),
    payAmount: Number(document.getElementById("payAmount").value),
    payType: document.getElementById("payType").value,
    description: document.getElementById("description").value.trim(),
    contact: document.getElementById("contact").value.trim(),
    urgent: document.getElementById("urgent").checked,
    status: "Open",
    createdAt: new Date().toISOString()
  };

  try {
    await apiCreateJob(payload);
    msg.textContent = "✅ Job posted!";
    form.reset();
    setTimeout(() => (window.location.href = "jobs.html"), 700);
  } catch {
    msg.textContent = "";
    apiError.classList.remove("d-none");
  }
});