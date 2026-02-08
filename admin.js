const tableBody = document.getElementById("jobsTable");
const emptyMsg = document.getElementById("emptyMsg");
const apiError = document.getElementById("apiError");

const editModal = new bootstrap.Modal(document.getElementById("editModal"));

async function loadAdminJobs() {
  apiError.classList.add("d-none");

  try {
    const jobs = await apiGetJobs();

    if (jobs.length === 0) {
      emptyMsg.classList.remove("d-none");
      tableBody.innerHTML = "";
      return;
    }

    emptyMsg.classList.add("d-none");

    tableBody.innerHTML = jobs.map(job => `
      <tr>
        <td>
          <strong>${job.title}</strong>
          ${job.urgent ? `<span class="badge text-bg-danger ms-1">Urgent</span>` : ""}
        </td>
        <td>${job.category}</td>
        <td>${job.location}</td>
        <td>KES ${job.payAmount} (${job.payType})</td>
        <td>
          <span class="badge ${
            job.status === "Open" ? "text-bg-success" :
            job.status === "Taken" ? "text-bg-warning text-dark" :
            "text-bg-secondary"
          }">
            ${job.status}
          </span>
        </td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1"
            onclick="openEdit(${job.id})">
            Edit
          </button>
          <button class="btn btn-sm btn-outline-danger"
            onclick="deleteJob(${job.id})">
            Delete
          </button>
        </td>
      </tr>
    `).join("");

  } catch {
    apiError.classList.remove("d-none");
  }
}

async function openEdit(id) {
  const job = await apiGetJob(id);

  document.getElementById("editId").value = job.id;
  document.getElementById("editTitle").value = job.title;
  document.getElementById("editCategory").value = job.category;
  document.getElementById("editLocation").value = job.location;
  document.getElementById("editStatus").value = job.status;
  document.getElementById("editPayAmount").value = job.payAmount;
  document.getElementById("editPayType").value = job.payType;
  document.getElementById("editDescription").value = job.description;
  document.getElementById("editContact").value = job.contact;

  editModal.show();
}

document.getElementById("saveChanges").addEventListener("click", async () => {
  const id = document.getElementById("editId").value;

  const payload = {
    title: document.getElementById("editTitle").value,
    category: document.getElementById("editCategory").value,
    location: document.getElementById("editLocation").value,
    status: document.getElementById("editStatus").value,
    payAmount: Number(document.getElementById("editPayAmount").value),
    payType: document.getElementById("editPayType").value,
    description: document.getElementById("editDescription").value,
    contact: document.getElementById("editContact").value,
    updatedAt: new Date().toISOString()
  };

  await apiUpdateJob(id, payload);
  editModal.hide();
  loadAdminJobs();
});

async function deleteJob(id) {
  if (!confirm("Are you sure you want to delete this job?")) return;
  await apiDeleteJob(id);
  loadAdminJobs();
}

loadAdminJobs();