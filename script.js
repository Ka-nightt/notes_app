// ── Storage ───────────────────────────────────────────────────────
function loadNotes() {
  try {
    return JSON.parse(localStorage.getItem("notely-notes")) || [];
  } catch {
    return [];
  }
}
function saveNotes() {
  localStorage.setItem("notely-notes", JSON.stringify(notes));
}

// ── State ─────────────────────────────────────────────────────────
let notes = loadNotes();
let activeNote = null;
let activeSubject = "all";
let activeFilter = "all";
let searchQuery = "";

// ── DOM helpers ───────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

const notesGrid = $("notesGrid");
const emptyState = $("emptyState");
const editorPanel = $("editorPanel");
const mainEl = document.querySelector(".main");

// ── Theme ─────────────────────────────────────────────────────────
const themeToggle = $("themeToggle");
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  themeToggle.textContent = t === "dark" ? "☀️" : "🌙";
}
applyTheme(localStorage.getItem("notely-theme") || "light");
themeToggle.addEventListener("click", () => {
  const next =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "light"
      : "dark";
  applyTheme(next);
  localStorage.setItem("notely-theme", next);
});

// ── Sidebar filters ───────────────────────────────────────────────
document.querySelectorAll(".subject-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".subject-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeSubject = btn.dataset.subject;
    renderNotes();
  });
});

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".filter-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderNotes();
  });
});

// ── Search ────────────────────────────────────────────────────────
$("searchInput").addEventListener("input", (e) => {
  searchQuery = e.target.value.toLowerCase();
  renderNotes();
});

// ── New Note ──────────────────────────────────────────────────────
$("newNoteBtn").addEventListener("click", () => {
  const note = {
    id: Date.now(),
    title: "",
    body: "",
    subject: "Other",
    color: "default",
    starred: false,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  };
  notes.unshift(note);
  saveNotes();
  renderNotes();
  openEditor(note.id);
});

// ── Render Notes ──────────────────────────────────────────────────
function getFiltered() {
  let list = [...notes];

  if (activeSubject !== "all")
    list = list.filter((n) => n.subject === activeSubject);
  if (activeFilter === "starred") list = list.filter((n) => n.starred);
  if (activeFilter === "recent")
    list = list
      .sort((a, b) => new Date(b.updated) - new Date(a.updated))
      .slice(0, 10);
  if (searchQuery)
    list = list.filter(
      (n) =>
        n.title.toLowerCase().includes(searchQuery) ||
        n.body.toLowerCase().includes(searchQuery),
    );

  return list;
}

function renderNotes() {
  const list = getFiltered();
  updateCounts();
  updateStats();

  notesGrid.innerHTML = "";

  if (list.length === 0) {
    emptyState.style.display = "block";
    notesGrid.style.display = "none";
    return;
  }

  emptyState.style.display = "none";
  notesGrid.style.display = "grid";

  list.forEach((note, i) => {
    const card = document.createElement("div");
    card.className = `note-card color-${note.color} ${activeNote === note.id ? "selected" : ""}`;
    card.style.animationDelay = `${i * 30}ms`;

    const preview = note.body.replace(/<[^>]+>/g, "").slice(0, 120);
    const date = formatDate(note.updated);

    card.innerHTML = `
      <div class="note-top">
        <span class="note-subject">${note.subject}</span>
        <button class="note-star" data-id="${note.id}" title="Star">${note.starred ? "⭐" : "☆"}</button>
      </div>
      <div class="note-title">${note.title || "Untitled"}</div>
      <div class="note-preview">${preview || "No content yet…"}</div>
      <div class="note-date">${date}</div>
    `;

    card.addEventListener("click", () => openEditor(note.id));
    card.querySelector(".note-star").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleStar(note.id);
    });

    notesGrid.appendChild(card);
  });
}

function updateCounts() {
  const countMap = {
    All: notes.length,
    Mathematics: 0,
    Science: 0,
    English: 0,
    History: 0,
    Geography: 0,
    "Computer Science": 0,
    Other: 0,
  };
  notes.forEach((n) => {
    if (countMap[n.subject] !== undefined) countMap[n.subject]++;
  });

  $("countAll").textContent = countMap.All;
  $("countMath").textContent = countMap.Mathematics;
  $("countSci").textContent = countMap.Science;
  $("countEng").textContent = countMap.English;
  $("countHist").textContent = countMap.History;
  $("countGeo").textContent = countMap.Geography;
  $("countCS").textContent = countMap["Computer Science"];
  $("countOther").textContent = countMap.Other;
}

function updateStats() {
  $("totalNotes").textContent = notes.length;
  $("starredNotes").textContent = notes.filter((n) => n.starred).length;
}

// ── Open Editor ───────────────────────────────────────────────────
function openEditor(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;

  activeNote = id;

  $("editorTitle").value = note.title;
  $("editorBody").innerHTML = note.body;
  $("editorSubject").value = note.subject;
  $("editorColor").value = note.color;
  $("editorDate").textContent = `Last edited ${formatDate(note.updated)}`;
  $("starBtn").textContent = note.starred ? "⭐" : "☆";
  $("starBtn").className = `icon-btn star-btn ${note.starred ? "starred" : ""}`;

  updateWordCount();
  editorPanel.classList.add("open");
  mainEl.classList.add("editor-open");
  renderNotes();
}

function closeEditor() {
  editorPanel.classList.remove("open");
  mainEl.classList.remove("editor-open");
  activeNote = null;
  renderNotes();
}

$("closeEditor").addEventListener("click", closeEditor);

// ── Save ──────────────────────────────────────────────────────────
$("saveBtn").addEventListener("click", saveCurrentNote);

function saveCurrentNote() {
  if (!activeNote) return;
  const note = notes.find((n) => n.id === activeNote);
  if (!note) return;

  note.title = $("editorTitle").value.trim() || "Untitled";
  note.body = $("editorBody").innerHTML;
  note.subject = $("editorSubject").value;
  note.color = $("editorColor").value;
  note.updated = new Date().toISOString();

  $("editorDate").textContent = `Last edited ${formatDate(note.updated)}`;
  saveNotes();
  renderNotes();

  // Flash save button
  const btn = $("saveBtn");
  btn.textContent = "✓ Saved!";
  setTimeout(() => (btn.textContent = "Save"), 1500);
}

// Auto-save on typing
$("editorBody").addEventListener("input", () => {
  updateWordCount();
  debounce(saveCurrentNote, 1000);
});
$("editorTitle").addEventListener("input", () =>
  debounce(saveCurrentNote, 800),
);
$("editorSubject").addEventListener("change", saveCurrentNote);
$("editorColor").addEventListener("change", saveCurrentNote);

// ── Star ──────────────────────────────────────────────────────────
$("starBtn").addEventListener("click", () => {
  if (!activeNote) return;
  toggleStar(activeNote);
  const note = notes.find((n) => n.id === activeNote);
  $("starBtn").textContent = note.starred ? "⭐" : "☆";
  $("starBtn").className = `icon-btn star-btn ${note.starred ? "starred" : ""}`;
});

function toggleStar(id) {
  const note = notes.find((n) => n.id === id);
  if (note) {
    note.starred = !note.starred;
    saveNotes();
    renderNotes();
  }
}

// ── Delete ────────────────────────────────────────────────────────
$("deleteNoteBtn").addEventListener("click", () => {
  if (!activeNote) return;
  if (!confirm("Delete this note? This cannot be undone.")) return;
  notes = notes.filter((n) => n.id !== activeNote);
  saveNotes();
  closeEditor();
});

// ── Rich Text Toolbar ─────────────────────────────────────────────
function fmt(command) {
  document.execCommand(command, false, null);
  $("editorBody").focus();
}

function insertDivider() {
  document.execCommand("insertHTML", false, "<hr>");
  $("editorBody").focus();
}

// ── Word Count ────────────────────────────────────────────────────
function updateWordCount() {
  const text = $("editorBody").innerText.trim();
  const words = text ? text.split(/\s+/).length : 0;
  $("wordCount").textContent = `${words} word${words !== 1 ? "s" : ""}`;
}

// ── Helpers ───────────────────────────────────────────────────────
function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

let debounceTimer;
function debounce(fn, delay) {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(fn, delay);
}

// ── Keyboard shortcuts ────────────────────────────────────────────
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "s") {
    e.preventDefault();
    saveCurrentNote();
  }
  if (e.key === "Escape" && activeNote) closeEditor();
});

// ── Init ──────────────────────────────────────────────────────────
renderNotes();
