/**
 * LIFE DASHBOARD — app.js
 * Single JS file (constraint: only 1 JS file inside js/)
 *
 * Features:
 *  - Clock & date + dynamic greeting
 *  - Custom user name (LocalStorage) [Challenge]
 *  - Focus timer / Pomodoro (configurable duration) [Challenge]
 *  - To-Do list: add, edit, check, delete, sort, prevent duplicates
 *  - Quick Links: add, open, delete (LocalStorage)
 *  - Light / Dark mode toggle [Challenge]
 */

/* ============================================================
   HELPERS
   ============================================================ */

function lsGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function showToast(msg, duration = 2500) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), duration);
}

function toggleHidden(el) {
  el.classList.toggle('hidden');
}

/* ============================================================
   SVG ICON HELPERS (replaces emoji throughout)
   ============================================================ */

const ICONS = {
  check: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  edit:  `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  close: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
};

/* ============================================================
   1. CLOCK & GREETING
   ============================================================ */

const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];

function updateClock() {
  const now  = new Date();
  const h    = String(now.getHours()).padStart(2, '0');
  const m    = String(now.getMinutes()).padStart(2, '0');
  const s    = String(now.getSeconds()).padStart(2, '0');
  const day  = DAYS[now.getDay()];
  const date = now.getDate();
  const mon  = MONTHS[now.getMonth()];
  const year = now.getFullYear();

  document.getElementById('clock-time').textContent = `${h}:${m}:${s}`;
  document.getElementById('clock-date').textContent = `${day}, ${date} ${mon} ${year}`;

  const hour = now.getHours();
  let greet;
  if      (hour >= 5  && hour < 12) greet = 'Good morning';
  else if (hour >= 12 && hour < 17) greet = 'Good afternoon';
  else if (hour >= 17 && hour < 21) greet = 'Good evening';
  else                               greet = 'Good night';

  document.getElementById('greeting-msg').textContent = greet;
}

/* ============================================================
   2. CUSTOM NAME
   ============================================================ */

let userName = lsGet('user_name', '');

function renderGreetingName() {
  const el   = document.getElementById('greeting-name');
  const name = userName.trim();
  el.textContent = name ? `Hello, ${name}` : 'Hello, Friend';
}

function initNameModal() {
  const modal     = document.getElementById('name-modal');
  const input     = document.getElementById('name-input');
  const btnOpen   = document.getElementById('btn-name');
  const btnCancel = document.getElementById('btn-modal-cancel');
  const btnSave   = document.getElementById('btn-modal-save');

  function openModal() {
    input.value = userName;
    modal.classList.remove('hidden');
    setTimeout(() => input.focus(), 80);
  }

  function closeModal() {
    modal.classList.add('hidden');
  }

  function saveName() {
    const val = input.value.trim();
    userName  = val;
    lsSet('user_name', val);
    renderGreetingName();
    closeModal();
    showToast(val ? `Welcome, ${val}!` : 'Name cleared.');
  }

  btnOpen.addEventListener('click', openModal);
  btnCancel.addEventListener('click', closeModal);
  btnSave.addEventListener('click', saveName);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  saveName();
    if (e.key === 'Escape') closeModal();
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

/* ============================================================
   3. LIGHT / DARK MODE
   ============================================================ */

let isDark = lsGet('theme_dark', true);

function applyTheme() {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  document.getElementById('icon-moon').classList.toggle('hidden', !isDark);
  document.getElementById('icon-sun').classList.toggle('hidden', isDark);
}

function initThemeToggle() {
  applyTheme();
  document.getElementById('btn-theme').addEventListener('click', () => {
    isDark = !isDark;
    lsSet('theme_dark', isDark);
    applyTheme();
    showToast(isDark ? 'Dark mode on' : 'Light mode on');
  });
}

/* ============================================================
   4. FOCUS TIMER (Pomodoro — configurable)
   ============================================================ */

let timerDuration  = lsGet('timer_duration', 25);
let timerTotal     = timerDuration * 60;
let timerRemaining = timerTotal;
let timerInterval  = null;
let timerRunning   = false;

const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // r = 96

function formatTime(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateRing() {
  const progress = timerRemaining / timerTotal;
  const offset   = RING_CIRCUMFERENCE * (1 - progress);
  document.getElementById('ring-progress').style.strokeDashoffset = offset;
}

function renderTimer() {
  document.getElementById('timer-time').textContent = formatTime(timerRemaining);
  updateRing();
}

function setTimerButtons(running) {
  const btnStart = document.getElementById('btn-start');
  const btnStop  = document.getElementById('btn-stop');
  if (running) {
    btnStart.classList.add('hidden');
    btnStop.classList.remove('hidden');
  } else {
    btnStart.classList.remove('hidden');
    btnStop.classList.add('hidden');
  }
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  setTimerButtons(true);
  timerInterval = setInterval(() => {
    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      setTimerButtons(false);
      showToast("Time's up! Great focus session.", 4000);
      document.getElementById('timer-label').textContent = 'DONE';
      return;
    }
    timerRemaining--;
    renderTimer();
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  setTimerButtons(false);
}

function resetTimer() {
  stopTimer();
  timerRemaining = timerTotal;
  document.getElementById('timer-label').textContent = 'FOCUS';
  renderTimer();
}

function applyTimerDuration(minutes) {
  const mins = parseInt(minutes, 10);
  if (isNaN(mins) || mins < 1 || mins > 120) {
    showToast('Please enter 1 to 120 minutes.');
    return;
  }
  timerDuration = mins;
  timerTotal    = mins * 60;
  lsSet('timer_duration', mins);
  resetTimer();
  showToast(`Timer set to ${mins} minutes.`);
}

function initTimer() {
  // Inject SVG gradient into timer ring
  const svg  = document.querySelector('.timer-ring');
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = `
    <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%"   stop-color="#7c3aed"/>
      <stop offset="100%" stop-color="#0ea5e9"/>
    </linearGradient>`;
  svg.prepend(defs);
  document.getElementById('ring-progress').setAttribute('stroke', 'url(#ringGradient)');
  document.getElementById('ring-progress').style.strokeDasharray = RING_CIRCUMFERENCE;

  document.getElementById('timer-duration-input').value = timerDuration;
  renderTimer();

  document.getElementById('btn-start').addEventListener('click', startTimer);
  document.getElementById('btn-stop').addEventListener('click', stopTimer);
  document.getElementById('btn-reset').addEventListener('click', () => {
    resetTimer();
    showToast('Timer reset.');
  });

  const settingsBtn   = document.getElementById('btn-timer-settings');
  const settingsPanel = document.getElementById('timer-settings-panel');

  settingsBtn.addEventListener('click', () => {
    const hidden = settingsPanel.classList.contains('hidden');
    toggleHidden(settingsPanel);
    settingsBtn.setAttribute('aria-expanded', String(!hidden));
  });

  document.getElementById('btn-timer-apply').addEventListener('click', () => {
    const val = document.getElementById('timer-duration-input').value;
    applyTimerDuration(val);
    settingsPanel.classList.add('hidden');
    settingsBtn.setAttribute('aria-expanded', 'false');
  });

  document.getElementById('timer-duration-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      applyTimerDuration(e.target.value);
      settingsPanel.classList.add('hidden');
      settingsBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ============================================================
   5. TO-DO LIST
   ============================================================ */

/** @type {{ id: string, text: string, done: boolean }[]} */
let todos = lsGet('todos', []);
let sortAscending = true;

function saveTodos() { lsSet('todos', todos); }

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function updateTodoCount() {
  const active = todos.filter(t => !t.done).length;
  document.getElementById('todo-count').textContent = active;
}

function renderTodos() {
  const list  = document.getElementById('todo-list');
  const empty = document.getElementById('todo-empty');

  list.innerHTML = '';

  if (todos.length === 0) {
    empty.classList.remove('hidden');
    updateTodoCount();
    return;
  }

  empty.classList.add('hidden');

  todos.forEach((todo) => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' done' : ''}`;
    li.dataset.id = todo.id;

    li.innerHTML = `
      <button class="todo-check" data-action="check" aria-label="${todo.done ? 'Uncheck' : 'Check'} task" title="Toggle done">
        ${todo.done ? ICONS.check : ''}
      </button>
      <span class="todo-text">${escapeHtml(todo.text)}</span>
      <div class="task-actions">
        <button class="task-btn edit" data-action="edit" aria-label="Edit task" title="Edit">${ICONS.edit}</button>
        <button class="task-btn delete" data-action="delete" aria-label="Delete task" title="Delete">${ICONS.trash}</button>
      </div>`;

    list.appendChild(li);
  });

  updateTodoCount();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    showToast('Task cannot be empty.');
    return false;
  }

  const duplicate = todos.some(
    t => t.text.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    showToast('This task already exists.');
    return false;
  }

  todos.push({ id: genId(), text: trimmed, done: false });
  saveTodos();
  renderTodos();
  showToast('Task added.');
  return true;
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
  showToast('Task deleted.');
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.done = !todo.done;
    saveTodos();
    renderTodos();
  }
}

function enterEditMode(id, li) {
  const todo     = todos.find(t => t.id === id);
  if (!todo) return;

  const textSpan = li.querySelector('.todo-text');
  const actions  = li.querySelector('.task-actions');
  const original = todo.text;

  const input = document.createElement('input');
  input.className  = 'todo-edit-input';
  input.type       = 'text';
  input.value      = todo.text;
  input.maxLength  = 100;
  textSpan.replaceWith(input);

  actions.innerHTML = `
    <button class="task-btn save"   data-action="save"   aria-label="Save edit"   title="Save">${ICONS.check}</button>
    <button class="task-btn delete" data-action="cancel" aria-label="Cancel edit" title="Cancel">${ICONS.close}</button>`;

  input.focus();
  input.select();

  function saveEdit() {
    const newText = input.value.trim();
    if (!newText) { showToast('Task cannot be empty.'); return; }

    const dup = todos.some(
      t => t.id !== id && t.text.toLowerCase() === newText.toLowerCase()
    );
    if (dup) { showToast('This task already exists.'); return; }

    todo.text = newText;
    saveTodos();
    renderTodos();
    showToast('Task updated.');
  }

  function cancelEdit() {
    todo.text = original;
    renderTodos();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  saveEdit();
    if (e.key === 'Escape') cancelEdit();
  });

  actions.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'save')   saveEdit();
    if (btn.dataset.action === 'cancel') cancelEdit();
  });
}

function sortTodos() {
  todos.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return sortAscending
      ? a.text.localeCompare(b.text)
      : b.text.localeCompare(a.text);
  });
  const dir = sortAscending ? 'A to Z' : 'Z to A';
  sortAscending = !sortAscending;
  saveTodos();
  renderTodos();
  showToast(`Sorted ${dir}.`);
}

function initTodos() {
  renderTodos();

  const input  = document.getElementById('todo-input');
  const addBtn = document.getElementById('btn-add-todo');

  addBtn.addEventListener('click', () => {
    if (addTodo(input.value)) input.value = '';
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      if (addTodo(input.value)) input.value = '';
    }
  });

  document.getElementById('btn-sort').addEventListener('click', sortTodos);

  document.getElementById('todo-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const li = btn.closest('.todo-item');
    const id = li?.dataset.id;
    if (!id) return;

    const action = btn.dataset.action;
    if (action === 'check')  toggleTodo(id);
    if (action === 'delete') deleteTodo(id);
    if (action === 'edit')   enterEditMode(id, li);
  });
}

/* ============================================================
   6. QUICK LINKS
   ============================================================ */

/** @type {{ id: string, label: string, url: string }[]} */
let links = lsGet('quick_links', [
  { id: genId(), label: 'YouTube', url: 'https://youtube.com' },
  { id: genId(), label: 'GitHub',  url: 'https://github.com' },
  { id: genId(), label: 'Google',  url: 'https://google.com' },
]);

function saveLinks() { lsSet('quick_links', links); }

function getFaviconUrl(url) {
  try {
    const { origin } = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${origin}&sz=64`;
  } catch {
    return null;
  }
}

function getLinkInitial(label) {
  return label.trim().charAt(0).toUpperCase();
}

function renderLinks() {
  const grid  = document.getElementById('links-grid');
  const empty = document.getElementById('links-empty');

  grid.innerHTML = '';

  if (links.length === 0) {
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');

  links.forEach((link) => {
    const div = document.createElement('div');
    div.className  = 'link-item';
    div.dataset.id = link.id;
    div.setAttribute('role', 'button');
    div.setAttribute('tabindex', '0');
    div.setAttribute('aria-label', `Open ${link.label}`);

    const faviconUrl = getFaviconUrl(link.url);
    const iconHtml   = faviconUrl
      ? `<img class="link-favicon" src="${faviconUrl}" alt="" loading="lazy"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
         <div class="link-favicon-fallback" style="display:none">${escapeHtml(getLinkInitial(link.label))}</div>`
      : `<div class="link-favicon-fallback">${escapeHtml(getLinkInitial(link.label))}</div>`;

    div.innerHTML = `
      ${iconHtml}
      <span class="link-label" title="${escapeHtml(link.label)}">${escapeHtml(link.label)}</span>
      <button class="link-delete" data-action="delete-link" aria-label="Remove ${escapeHtml(link.label)}" title="Remove">
        ${ICONS.close}
      </button>`;

    div.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="delete-link"]')) return;
      window.open(link.url, '_blank', 'noopener,noreferrer');
    });

    div.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        window.open(link.url, '_blank', 'noopener,noreferrer');
      }
    });

    div.querySelector('.link-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteLink(link.id);
    });

    grid.appendChild(div);
  });
}

function deleteLink(id) {
  links = links.filter(l => l.id !== id);
  saveLinks();
  renderLinks();
  showToast('Link removed.');
}

function addLink(label, url) {
  const trimLabel = label.trim();
  const trimUrl   = url.trim();

  if (!trimLabel || !trimUrl) {
    showToast('Label and URL are required.');
    return false;
  }

  let finalUrl = trimUrl;
  if (!/^https?:\/\//i.test(finalUrl)) {
    finalUrl = 'https://' + finalUrl;
  }

  try {
    new URL(finalUrl);
  } catch {
    showToast('Invalid URL.');
    return false;
  }

  links.push({ id: genId(), label: trimLabel, url: finalUrl });
  saveLinks();
  renderLinks();
  showToast('Link added.');
  return true;
}

function initLinks() {
  renderLinks();

  const form      = document.getElementById('link-form');
  const btnToggle = document.getElementById('btn-add-link');
  const btnSave   = document.getElementById('btn-save-link');
  const nameInput = document.getElementById('link-name-input');
  const urlInput  = document.getElementById('link-url-input');

  btnToggle.addEventListener('click', () => {
    const hidden = form.classList.contains('hidden');
    toggleHidden(form);
    btnToggle.setAttribute('aria-expanded', String(hidden));
    if (hidden) nameInput.focus();
  });

  function submitLink() {
    if (addLink(nameInput.value, urlInput.value)) {
      nameInput.value = '';
      urlInput.value  = '';
      form.classList.add('hidden');
      btnToggle.setAttribute('aria-expanded', 'false');
    }
  }

  btnSave.addEventListener('click', submitLink);

  [nameInput, urlInput].forEach(inp => {
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter')  submitLink();
      if (e.key === 'Escape') {
        form.classList.add('hidden');
        btnToggle.setAttribute('aria-expanded', 'false');
      }
    });
  });
}

/* ============================================================
   INIT
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  updateClock();
  setInterval(updateClock, 1000);

  renderGreetingName();
  initNameModal();
  initThemeToggle();
  initTimer();
  initTodos();
  initLinks();
});
