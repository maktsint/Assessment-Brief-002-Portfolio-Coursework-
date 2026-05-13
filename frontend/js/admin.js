Auth.guard();
initChrome("admin");

if (!Auth.user() || !Auth.user().is_admin) {
  window.location.replace("/index.html");
}

const tableBody = document.getElementById("usersTableBody");
const emptyHint = document.getElementById("emptyUsers");
const adminStatus = document.getElementById("adminStatus");

const passwordModal = document.getElementById("passwordModal");
const passwordModalSubtitle = document.getElementById("passwordModalSubtitle");
const passwordForm = document.getElementById("passwordForm");
const newPassword = document.getElementById("newPassword");
const passwordCancel = document.getElementById("passwordCancel");
const passwordSave = document.getElementById("passwordSave");

let users = [];
let resettingUserId = null;

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function renderUsers() {
  tableBody.innerHTML = "";
  emptyHint.hidden = users.length !== 0;

  const me = Auth.user();
  for (const u of users) {
    const isSelf = me && me.id === u.id;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${u.id}</td>
      <td><strong>${escapeHtml(u.username)}</strong>${isSelf ? ' <span class="badge subtle">you</span>' : ""}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${u.is_admin ? '<span class="badge admin-badge">Admin</span>' : '<span class="muted">User</span>'}</td>
      <td>${escapeHtml(formatDate(u.created_at))}</td>
      <td class="num">${u.movies_count}</td>
      <td class="num">${u.notes_count}</td>
      <td class="actions">
        <button type="button" class="secondary" data-action="reset">Reset password</button>
        <button type="button" class="danger" data-action="delete" ${isSelf ? "disabled title='You cannot delete your own account.'" : ""}>Delete</button>
      </td>`;
    tr.querySelector('[data-action="reset"]').addEventListener("click", () => openPasswordReset(u));
    const deleteBtn = tr.querySelector('[data-action="delete"]');
    if (!isSelf) deleteBtn.addEventListener("click", () => removeUser(u));
    tableBody.appendChild(tr);
  }
}

function openPasswordReset(user) {
  resettingUserId = user.id;
  passwordModalSubtitle.textContent = `Set a new password for ${user.username}.`;
  passwordForm.reset();
  passwordModal.classList.add("open");
  newPassword.focus();
}

function closePasswordModal() {
  resettingUserId = null;
  passwordModal.classList.remove("open");
}

passwordCancel.addEventListener("click", closePasswordModal);
passwordModal.addEventListener("click", (event) => {
  if (event.target === passwordModal) closePasswordModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && passwordModal.classList.contains("open")) closePasswordModal();
});

passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (resettingUserId == null) return;
  passwordSave.disabled = true;
  try {
    await Api.adminResetPassword(resettingUserId, newPassword.value);
    showToast("Password updated successfully.");
    closePasswordModal();
  } catch (err) {
    showToast(err.message, "error", 4000);
  } finally {
    passwordSave.disabled = false;
  }
});

async function removeUser(user) {
  const ok = await confirmDialog({
    title: "Delete user",
    message: `Permanently delete "${user.username}" along with all of their movies and notes? This cannot be undone.`,
    confirmText: "Delete",
    cancelText: "Cancel",
    danger: true,
  });
  if (!ok) return;
  try {
    await Api.adminDeleteUser(user.id);
    users = users.filter((u) => u.id !== user.id);
    renderUsers();
    showToast(`Deleted "${user.username}".`);
  } catch (err) {
    showToast(err.message, "error", 4000);
  }
}

async function loadUsers() {
  try {
    const data = await Api.adminListUsers();
    users = data.users || [];
    renderUsers();
  } catch (err) {
    setNotice(adminStatus, err.message);
  }
}

loadUsers();
