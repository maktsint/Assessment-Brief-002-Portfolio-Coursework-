Auth.guard();
initChrome("dashboard");

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const searchStatus = document.getElementById("searchStatus");

const watchlistEl = document.getElementById("watchlist");
const listStatus = document.getElementById("listStatus");
const emptyHint = document.getElementById("emptyHint");

const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const editRating = document.getElementById("editRating");
const editReview = document.getElementById("editReview");
const editWatched = document.getElementById("editWatched");
const editCancel = document.getElementById("editCancel");

let watchlist = [];
let lastSearch = [];
let editingId = null;

function posterStyle(url) {
  return url ? `background-image:url('${escapeHtml(url)}')` : "";
}

function renderSearchResults() {
  searchResults.innerHTML = "";
  if (!lastSearch.length) return;

  const savedIds = new Set(watchlist.map((m) => m.imdb_id).filter(Boolean));

  for (const item of lastSearch) {
    const alreadySaved = savedIds.has(item.imdb_id);
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="poster" style="${posterStyle(item.poster_url)}">
        ${item.poster_url ? "" : "No poster"}
      </div>
      <div class="body">
        <h3>${escapeHtml(item.title)}</h3>
        <div class="meta">
          ${escapeHtml(item.year || "")}${item.media_type ? " &middot; " + escapeHtml(item.media_type) : ""}
        </div>
        <div class="actions">
          <button type="button" ${alreadySaved ? "disabled" : ""}>
            ${alreadySaved ? "In list" : "Add to list"}
          </button>
        </div>
      </div>`;
    card.querySelector("button").addEventListener("click", () => addToWatchlist(item));
    searchResults.appendChild(card);
  }
}

function renderWatchlist() {
  watchlistEl.innerHTML = "";
  emptyHint.hidden = watchlist.length !== 0;

  for (const movie of watchlist) {
    const card = document.createElement("article");
    card.className = "card";
    const ratingPart = movie.rating ? ` &middot; Rated ${movie.rating}/10` : "";
    const watchedPart = movie.watched ? " &middot; Watched" : "";
    card.innerHTML = `
      <div class="poster" style="${posterStyle(movie.poster_url)}">
        ${movie.poster_url ? "" : "No poster"}
      </div>
      <div class="body">
        <h3>${escapeHtml(movie.title)}</h3>
        <div class="meta">
          ${escapeHtml(movie.year || "")}${movie.media_type ? " &middot; " + escapeHtml(movie.media_type) : ""}${ratingPart}${watchedPart}
        </div>
        ${movie.review ? `<p class="review">${escapeHtml(movie.review)}</p>` : ""}
        <div class="actions">
          <button type="button" class="secondary" data-action="edit">Rate / Review</button>
          <button type="button" class="danger" data-action="delete">Remove from List</button>
        </div>
      </div>`;
    card.querySelector('[data-action="edit"]').addEventListener("click", () => openEdit(movie));
    card.querySelector('[data-action="delete"]').addEventListener("click", () => removeMovie(movie));
    watchlistEl.appendChild(card);
  }
}

async function loadWatchlist() {
  try {
    const data = await Api.list();
    watchlist = data.movies || [];
    renderWatchlist();
  } catch (err) {
    setNotice(listStatus, err.message);
  }
}

async function addToWatchlist(item) {
  try {
    const data = await Api.add(item);
    watchlist.unshift(data.movie);
    renderWatchlist();
    renderSearchResults();
    showToast(`Added "${data.movie.title}" to your watchlist.`);
  } catch (err) {
    showToast(err.message, "error", 4000);
  }
}

async function removeMovie(movie) {
  const ok = await confirmDialog({
    title: "Remove from watchlist",
    message: `Are you sure you want to remove "${movie.title}" from your list? This cannot be undone.`,
    confirmText: "Remove",
    cancelText: "Cancel",
    danger: true,
  });
  if (!ok) return;
  try {
    await Api.remove(movie.id);
    watchlist = watchlist.filter((m) => m.id !== movie.id);
    renderWatchlist();
    renderSearchResults();
    showToast(`Removed "${movie.title}" from your list.`);
  } catch (err) {
    showToast(err.message, "error", 4000);
  }
}

function openEdit(movie) {
  editingId = movie.id;
  editRating.value = movie.rating || "";
  editReview.value = movie.review || "";
  editWatched.checked = Boolean(movie.watched);
  editModal.classList.add("open");
  editRating.focus();
}

function closeEdit() {
  editingId = null;
  editModal.classList.remove("open");
}

editCancel.addEventListener("click", closeEdit);
editModal.addEventListener("click", (e) => { if (e.target === editModal) closeEdit(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && editModal.classList.contains("open")) closeEdit();
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (editingId == null) return;

  const payload = {
    rating: editRating.value ? Number(editRating.value) : null,
    review: editReview.value,
    watched: editWatched.checked,
  };

  try {
    const data = await Api.update(editingId, payload);
    watchlist = watchlist.map((m) => (m.id === editingId ? data.movie : m));
    renderWatchlist();
    closeEdit();
    showToast(`Updated "${data.movie.title}".`);
  } catch (err) {
    showToast(err.message, "error", 4000);
  }
});

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const q = searchInput.value.trim();
  if (!q) return;
  setNotice(searchStatus, "Searching...", "info");
  try {
    const data = await Api.search(q);
    lastSearch = data.results || [];
    if (!lastSearch.length) {
      setNotice(searchStatus, "No matches. Try a different title.", "error");
    } else {
      setNotice(searchStatus, null);
    }
    renderSearchResults();
  } catch (err) {
    setNotice(searchStatus, err.message);
    lastSearch = [];
    renderSearchResults();
  }
});

loadWatchlist();
