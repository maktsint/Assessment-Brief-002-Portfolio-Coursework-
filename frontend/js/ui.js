const TOAST_ICONS = { success: "✓", error: "!", info: "i" };

const toastContainer = document.getElementById("toastContainer");
const userMenu = document.getElementById("userMenu");
const userMenuTrigger = document.getElementById("userMenuTrigger");
const userMenuDropdown = document.getElementById("userMenuDropdown");
const userChip = document.getElementById("userChip");
const userAvatar = document.getElementById("userAvatar");
const logoutBtn = document.getElementById("logoutBtn");

const confirmModal = document.getElementById("confirmModal");
const confirmTitleEl = document.getElementById("confirmTitle");
const confirmMessageEl = document.getElementById("confirmMessage");
const confirmOkBtn = document.getElementById("confirmOk");
const confirmCancelBtn = document.getElementById("confirmCancel");

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function setNotice(el, message, kind = "error") {
  if (!el) return;
  if (!message) { el.hidden = true; el.textContent = ""; return; }
  el.textContent = message;
  el.className = `notice ${kind}`;
  el.hidden = false;
}

function showToast(message, kind = "success", duration = 3000) {
  if (!toastContainer) return;
  const toast = document.createElement("div");
  toast.className = `toast ${kind}`;
  toast.setAttribute("role", kind === "error" ? "alert" : "status");
  toast.innerHTML = `<span class="toast-icon">${TOAST_ICONS[kind] || ""}</span><span></span>`;
  toast.querySelector("span:last-child").textContent = message;
  toastContainer.appendChild(toast);

  const remove = () => {
    toast.classList.add("leaving");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
  };
  setTimeout(remove, duration);
  toast.addEventListener("click", remove);
}

function confirmDialog({
  title = "Confirm",
  message = "",
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    confirmTitleEl.textContent = title;
    confirmMessageEl.textContent = message;
    confirmOkBtn.textContent = confirmText;
    confirmCancelBtn.textContent = cancelText;
    confirmOkBtn.classList.toggle("danger", danger);
    confirmOkBtn.classList.toggle("secondary", !danger);
    confirmModal.classList.add("open");
    confirmOkBtn.focus();

    const cleanup = (result) => {
      confirmModal.classList.remove("open");
      confirmOkBtn.removeEventListener("click", onOk);
      confirmCancelBtn.removeEventListener("click", onCancel);
      confirmModal.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onBackdrop = (event) => { if (event.target === confirmModal) cleanup(false); };
    const onKey = (event) => {
      if (event.key === "Escape") cleanup(false);
      else if (event.key === "Enter" && event.target && event.target.tagName !== "TEXTAREA") cleanup(true);
    };

    confirmOkBtn.addEventListener("click", onOk);
    confirmCancelBtn.addEventListener("click", onCancel);
    confirmModal.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
  });
}

if (userMenuTrigger && userMenuDropdown && userMenu) {
  const isOpen = () => userMenuDropdown.classList.contains("open");
  const setOpen = (open) => {
    userMenuDropdown.classList.toggle("open", open);
    userMenuTrigger.setAttribute("aria-expanded", String(open));
  };
  userMenuTrigger.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(!isOpen());
  });
  document.addEventListener("click", (event) => {
    if (isOpen() && !userMenu.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) setOpen(false);
  });
}

if (logoutBtn) logoutBtn.addEventListener("click", () => Auth.logout());

function initChrome(activeNav) {
  const user = Auth.user();
  if (user) {
    if (userChip) userChip.textContent = user.username;
    if (userAvatar) userAvatar.textContent = (user.username || "U").charAt(0).toUpperCase();
  }
  if (user && user.is_admin) {
    document.querySelectorAll(".admin-only").forEach((el) => el.classList.add("visible"));
  }
  if (activeNav) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.dataset.nav === activeNav);
    });
  }
}
