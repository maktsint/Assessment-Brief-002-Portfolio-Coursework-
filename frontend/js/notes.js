Auth.guard();
initChrome("notes");

const newNoteBtn = document.getElementById("newNoteBtn");
const notesList = document.getElementById("notesList");
const notesStatus = document.getElementById("notesStatus");
const emptyNotes = document.getElementById("emptyNotes");

const noteModal = document.getElementById("noteModal");
const noteModalTitle = document.getElementById("noteModalTitle");
const noteForm = document.getElementById("noteForm");
const noteTitle = document.getElementById("noteTitle");
const noteRelated = document.getElementById("noteRelated");
const noteBody = document.getElementById("noteBody");
const noteCancel = document.getElementById("noteCancel");
const noteSave = document.getElementById("noteSave");

let notes = [];
let editingId = null;

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function renderNotes() {
  notesList.innerHTML = "";
  emptyNotes.hidden = notes.length !== 0;

  for (const note of notes) {
    const card = document.createElement("article");
    card.className = "note-card";
    const badge = note.related_movie_title
      ? `<span class="badge">${escapeHtml(note.related_movie_title)}</span>`
      : "";
    card.innerHTML = `
      <header class="note-head">
        <h3>${escapeHtml(note.title)}</h3>
        ${badge}
      </header>
      <p class="note-body">${escapeHtml(note.body)}</p>
      <footer class="note-foot">
        <span class="muted note-stamp">Updated ${escapeHtml(formatDate(note.updated_at))}</span>
        <div class="note-actions">
          <button type="button" class="secondary" data-action="edit">Edit</button>
          <button type="button" class="danger" data-action="delete">Delete</button>
        </div>
      </footer>`;
    card.querySelector('[data-action="edit"]').addEventListener("click", () => openEdit(note));
    card.querySelector('[data-action="delete"]').addEventListener("click", () => removeNote(note));
    notesList.appendChild(card);
  }
}

function openNew() {
  editingId = null;
  noteModalTitle.textContent = "New note";
  noteForm.reset();
  noteModal.classList.add("open");
  noteTitle.focus();
}

function openEdit(note) {
  editingId = note.id;
  noteModalTitle.textContent = "Edit note";
  noteTitle.value = note.title;
  noteRelated.value = note.related_movie_title || "";
  noteBody.value = note.body;
  noteModal.classList.add("open");
  noteTitle.focus();
}

function closeModal() {
  editingId = null;
  noteModal.classList.remove("open");
}

newNoteBtn.addEventListener("click", openNew);
noteCancel.addEventListener("click", closeModal);
noteModal.addEventListener("click", (event) => {
  if (event.target === noteModal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && noteModal.classList.contains("open")) closeModal();
});

noteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    title: noteTitle.value.trim(),
    body: noteBody.value.trim(),
    related_movie_title: noteRelated.value.trim() || null,
  };

  noteSave.disabled = true;
  try {
    if (editingId == null) {
      const data = await Api.noteCreate(payload);
      notes.unshift(data.note);
      showToast(`Created "${data.note.title}".`);
    } else {
      const data = await Api.noteUpdate(editingId, payload);
      notes = notes.map((n) => (n.id === editingId ? data.note : n));
      notes.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
      showToast(`Updated "${data.note.title}".`);
    }
    renderNotes();
    closeModal();
  } catch (err) {
    showToast(err.message, "error", 4000);
  } finally {
    noteSave.disabled = false;
  }
});

async function removeNote(note) {
  const ok = await confirmDialog({
    title: "Delete note",
    message: `Delete "${note.title}"? This cannot be undone.`,
    confirmText: "Delete",
    cancelText: "Cancel",
    danger: true,
  });
  if (!ok) return;
  try {
    await Api.noteDelete(note.id);
    notes = notes.filter((n) => n.id !== note.id);
    renderNotes();
    showToast(`Deleted "${note.title}".`);
  } catch (err) {
    showToast(err.message, "error", 4000);
  }
}

async function loadNotes() {
  try {
    const data = await Api.noteList();
    notes = data.notes || [];
    renderNotes();
  } catch (err) {
    setNotice(notesStatus, err.message);
  }
}

loadNotes();
