/*  ============================================================
 *  DIGITAL HABIT TRACKER — app.js
 *  ============================================================
 *  Sections:
 *    1.  Constants & Default Data
 *    2.  State Management (load / save / localStorage)
 *    3.  Utility Functions
 *    4.  Initialization
 *    5.  Selectors / Dropdowns
 *    6.  Grid Building
 *    7.  Cell Interaction (toggle, coins)
 *    8.  Chart – Daily Progress Bar Chart
 *    9.  Chart – Overall Progress Ring
 *   10.  Chart – Overview Donut
 *   11.  Chart – Weekly Area Chart
 *   12.  Week Tabs
 *   13.  Progress Table
 *   14.  Top 10 Habits
 *   15.  Daily / Weekly Stats
 *   16.  Streaks
 *   17.  Achievements
 *   18.  Confetti
 *   19.  Reward Shop
 *   20.  Theme Toggle
 *   21.  Sound Effects (Web Audio API)
 *   22.  Heatmap
 *   23.  Notes Modal
 *   24.  Export
 *   25.  Predictive Analytics
 *   26.  Modal Helpers
 *   27.  Event Listeners
 *  ============================================================ */

/* ─────────────────────────────────────────────
   1. CONSTANTS & DEFAULT DATA
   ───────────────────────────────────────────── */

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

const DAY_LETTERS = ['M','T','W','T','F','S','S'];

const DIFFICULTY_COINS = { easy: 1, medium: 2, hard: 3 };

const DEFAULT_HABITS = [
  { name: 'Wake up at 6 am',                   goal: 25, difficulty: 'easy'   },
  { name: 'Make bed',                           goal: 25, difficulty: 'easy'   },
  { name: 'Complete morning skin care routine', goal: 25, difficulty: 'medium' },
  { name: 'Meditate',                           goal: 20, difficulty: 'medium' },
  { name: 'Read',                               goal: 25, difficulty: 'easy'   },
  { name: 'Go to the gym',                      goal: 20, difficulty: 'hard'   },
  { name: 'Take a break',                       goal: 25, difficulty: 'easy'   },
  { name: 'Eat healthy food',                   goal: 25, difficulty: 'medium' },
  { name: 'Drink 2L of water',                  goal: 25, difficulty: 'easy'   },
  { name: 'Get 8 hours of sleep',               goal: 25, difficulty: 'easy'   },
];

const ACHIEVEMENT_DEFS = {
  '7day_warrior':  { label: '7-Day Warrior',  emoji: '⚔️',  desc: '7+ day streak on any habit' },
  'perfect_week':  { label: 'Perfect Week',   emoji: '🌟',  desc: 'All habits checked for 7 consecutive days' },
  'perfect_month': { label: 'Perfect Month',  emoji: '👑',  desc: '100 % completion for the month' },
  'iron_will':     { label: 'Iron Will',      emoji: '🏋️', desc: '30-day streak on a hard habit' },
  'early_bird':    { label: 'The Early Bird', emoji: '🌅',  desc: 'Wake up / morning habit done for 15+ days' },
  'the_machine':   { label: 'The Machine',    emoji: '🤖',  desc: 'Complete 100+ total habits' },
  'the_comeback':  { label: 'The Comeback',   emoji: '🔥',  desc: 'Maintain a 10-day streak after missing entries' },
  'shopaholic':    { label: 'Shopaholic',      emoji: '🛒',  desc: '5+ rewards redeemed' },
};

const ACCENT   = '#6c63ff';
const ACCENT2  = '#ff6584';
const GREEN    = '#27ae60';
const GRAY_BG  = '#e0e0e0';
const DARK_BG  = '#1e1e2f';

/* ─────────────────────────────────────────────
   2. STATE MANAGEMENT (Server API)
   ───────────────────────────────────────────── */

let STATE = {
  currentMonth: new Date().getMonth(),
  currentYear:  new Date().getFullYear(),
  darkMode:     false,
  soundEnabled: true,
  coins:        0,
  medals:       { bronze: 0, silver: 0, gold: 0, honor: 0 },
  activeWeekTab: 0,
};

let habits       = [];
let notes        = {};
let rewards      = [];
let achievements = {};
let examScores   = [];
let wishlistItems= [];
let currentUser  = null;

function getAuthHeaders(extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  const token = localStorage.getItem('auth_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['x-auth-token'] = token;
  }
  return headers;
}

function getApiUrl(path) {
  // Capacitor wraps local assets in 'capacitor://localhost' or 'http://localhost' (no custom port)
  const isCapacitor = window.location.origin.startsWith('capacitor://') || 
                      (window.location.origin.startsWith('http://localhost') && !window.location.port);
  if (isCapacitor) {
    // Fallback to hosted Vercel deployment URL
    const HOSTED_URL = 'https://habitflow-pro.vercel.app';
    return `${HOSTED_URL}${path}`;
  }
  return path;
}

async function apiGet(url) {
  const res = await fetch(getApiUrl(url), { headers: getAuthHeaders() });
  if (res.status === 401) {
    window.location.href = 'login.html';
    throw new Error('Not authenticated');
  }
  return res.json();
}

async function apiPost(url, data) {
  const res = await fetch(getApiUrl(url), {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (res.status === 401) {
    window.location.href = 'login.html';
    throw new Error('Not authenticated');
  }
  return res.json();
}



function habitsKey(m, y) { return `habits_${y}_${m}`; }
function notesKey(m, y)  { return `notes_${y}_${m}`; }

async function checkAuth() {
  try {
    const data = await apiGet('/auth/me');
    if (data.user) {
      currentUser = data.user;
      return true;
    }
  } catch (e) {
    // Will redirect
  }
  return false;
}

async function loadState() {
  try {
    const data = await apiGet(`/api/data?month=${STATE.currentMonth}&year=${STATE.currentYear}`);
    
    if (data.settings) {
      STATE.coins = data.settings.coins || 0;
      STATE.medals = data.settings.medals || { bronze: 0, silver: 0, gold: 0, honor: 0 };
      STATE.darkMode = data.settings.darkMode || false;
      STATE.soundEnabled = data.settings.soundEnabled !== false;
      achievements = data.settings.achievements || {};
      STATE.isMasterPlanOwner = !!data.settings.isMasterPlanOwner;
    }

    if (data.habits && Array.isArray(data.habits) && data.habits.length > 0) {
      habits = data.habits;
    } else {
      // New month or brand new user
      if (data.settings && data.settings.hasAnyData) {
        // Carry over existing habits from memory but reset daily checks
        habits = habits.map((h) => ({
          id: h.id || generateId(),
          name: h.name,
          goal: h.goal,
          difficulty: h.difficulty,
          checks: {},
        }));
      } else {
        // Brand new user: clean slate so they can type everything themselves
        habits = [];
      }
    }

    notes = data.notes || {};


    rewards = data.rewards || [];
    examScores = data.examScores || [];
    wishlistItems = data.wishlistItems || [];

    if (!achievements || Object.keys(achievements).length === 0) {
      resetAchievements();
    }
    updateMedalsDisplay();
  } catch (err) {
    console.error('Failed to load data:', err);
    habits = DEFAULT_HABITS.map(h => ({
      id: generateId(),
      name: h.name,
      goal: h.goal,
      difficulty: h.difficulty,
      checks: {},
    }));
    notes = {};
    rewards = [];
    resetAchievements();
  }
}

function resetAchievements() {
  achievements = {};
  Object.keys(ACHIEVEMENT_DEFS).forEach(k => {
    achievements[k] = { unlocked: false, date: null };
  });
}

const saveApiManager = (function() {
  let timer;
  async function performSave() {
    try {
      await apiPost('/api/save', {
        month: STATE.currentMonth,
        year: STATE.currentYear,
        habits,
        notes,
        settings: {
          coins: STATE.coins,
          medals: STATE.medals,
          darkMode: STATE.darkMode,
          soundEnabled: STATE.soundEnabled,
          achievements,
        },
        rewards,
        examScores,
        wishlistItems,
      });
    } catch (err) {
      console.error('Failed to save to cloud database:', err);
    }
  }

  return {
    debounce: function() {
      clearTimeout(timer);
      timer = setTimeout(performSave, 500);
    },
    flush: async function() {
      clearTimeout(timer);
      await performSave();
    }
  };
})();

function saveState(immediate = true) {
  if (immediate) {
    saveApiManager.flush();
  } else {
    saveApiManager.debounce();
  }
}

// Mobile lifecycle sync: Save immediately when user switches apps or closes tab on mobile
window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveApiManager.flush();
  }
});
window.addEventListener('pagehide', () => {
  saveApiManager.flush();
});


/* ─────────────────────────────────────────────
   3. UTILITY FUNCTIONS
   ───────────────────────────────────────────── */

function getDaysInMonth(month, year) {
  return new Date(year, month + 1, 0).getDate();
}

/** Returns weekday for day 1 of the month, 0 = Monday … 6 = Sunday */
function getFirstDayOfMonth(month, year) {
  const d = new Date(year, month, 1).getDay(); // 0=Sun
  return d === 0 ? 6 : d - 1; // convert to Mon=0
}

/** dayIndex is 0-based (day 1 = index 0). Returns week 0-4. */
function getWeekForDay(dayIndex) {
  return Math.min(Math.floor(dayIndex / 7), 4);
}

function showToast(message, icon = '✨') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.position = 'fixed';
    container.style.top = '24px';
    container.style.right = '24px';
    container.style.zIndex = '999999';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '10px';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'custom-toast';
  toast.style.background = '#111526';
  toast.style.border = '1px solid var(--border-glow)';
  toast.style.borderRadius = '12px';
  toast.style.padding = '14px 20px';
  toast.style.color = '#ffffff';
  toast.style.fontSize = '14px';
  toast.style.fontWeight = '600';
  toast.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5), 0 0 15px rgba(99, 102, 241, 0.3)';
  toast.style.display = 'flex';
  toast.style.alignItems = 'center';
  toast.style.gap = '10px';
  toast.style.animation = 'popIn 0.3s ease';
  toast.innerHTML = `<span style="font-size: 20px;">${icon}</span> <span>${message}</span>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function generateId() {
  return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function lerp(a, b, t) { return a + (b - a) * t; }

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

/* ─────────────────────────────────────────────
   4. INITIALIZATION
   ───────────────────────────────────────────── */

async function init() {
  const authed = await checkAuth();
  if (!authed) return;

  updateUserDisplay();
  await loadState();

  if (STATE.darkMode) {
    $('#app').classList.add('dark-mode');
  }

  populateSelectors();
  buildGrid();
  buildMobileTodayChecklist();
  buildWeekTabs();
  drawAllCharts();
  updateProgressTable();
  updateTopHabits();
  updateDailyStats();
  calculateStreaks();
  updateStreaksDisplay();
  checkAchievements();
  updateAchievementsDisplay();
  updateRewardShop();
  updateCoinDisplay();
  buildHeatmap();
  calculatePrediction();
  renderExamScores();
  renderWishlistItems();
  fetchLeaderboard();
  bindEvents();
  initMasterPlan();

  updateThemeButton();
  updateSoundButton();
  initRikoAssistant();
}

function updateUserDisplay() {
  const headerControls = document.querySelector('.header-controls');
  if (headerControls && currentUser && !document.getElementById('user-display-wrapper')) {
    const userEl = document.createElement('div');
    userEl.id = 'user-display-wrapper';
    userEl.style.display = 'inline-flex';
    userEl.style.alignItems = 'center';
    userEl.style.gap = '8px';
    userEl.style.marginRight = '12px';
    userEl.innerHTML = `
      <span style="font-size: 14px; font-weight: 600; color: var(--text-primary);">👤 ${currentUser.displayName || currentUser.username}</span>
      <button class="btn-icon" id="logout-btn" title="Logout" style="cursor: pointer;">🚪</button>
    `;
    headerControls.prepend(userEl);

    document.getElementById('logout-btn').addEventListener('click', async () => {
      try {
        await fetch('/auth/logout', { method: 'POST' });
      } catch (e) {}
      window.location.href = '/login.html';
    });
  }

  const mottoBanner = document.getElementById('motto-banner');
  const examLabel = document.getElementById('exam-tracker-label');
  const wishLabel = document.getElementById('wishlist-label');

  if (currentUser) {
    const isAsM = currentUser.username === 'AsM' || currentUser.email === 'agnives46@gmail.com';
    if (mottoBanner) mottoBanner.style.display = isAsM ? 'flex' : 'none';
    if (examLabel) examLabel.textContent = isAsM ? '📊 SSC MOCK ANALYTICS' : '📊 EXAM & GOAL ANALYTICS';
    if (wishLabel) wishLabel.textContent = isAsM ? '🏍️ NYX GARAGE PROGRESS' : '🎁 PERSONAL WISHLIST & SAVINGS';
    updateMottoBanner();
  }
}

function updateMottoBanner() {
  const textEl = document.getElementById('motto-text-display');
  const rulesEl = document.getElementById('motto-rules-display');
  
  if (textEl && STATE.motto) {
    textEl.textContent = STATE.motto;
  }
  if (rulesEl && STATE.rules && Array.isArray(STATE.rules) && STATE.rules.length > 0) {
    rulesEl.innerHTML = STATE.rules.map(r => `<span>${r}</span>`).join('');
  }
}

function drawAllCharts() {
  drawDailyProgressChart();
  drawOverallProgressRing();
  drawOverviewDonut();
  drawWeeklyAreaChart();
}

document.addEventListener('DOMContentLoaded', init);

/* ─────────────────────────────────────────────
   5. SELECTORS / DROPDOWNS
   ───────────────────────────────────────────── */

function populateSelectors() {
  const monthSel = $('#month-select');
  const yearSel  = $('#year-select');
  if (!monthSel || !yearSel) return;

  // Months
  monthSel.innerHTML = '';
  MONTH_NAMES.forEach((name, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = name;
    if (i === STATE.currentMonth) opt.selected = true;
    monthSel.appendChild(opt);
  });

  // Years (2020 – 2030)
  yearSel.innerHTML = '';
  for (let y = 2020; y <= 2030; y++) {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    if (y === STATE.currentYear) opt.selected = true;
    yearSel.appendChild(opt);
  }

  updateMonthDisplay();
}

function updateMonthDisplay() {
  const el = $('#month-display');
  if (el) el.textContent = `${MONTH_NAMES[STATE.currentMonth]} ${STATE.currentYear}`;
}

/* ─────────────────────────────────────────────
   6. GRID BUILDING
   ───────────────────────────────────────────── */

function buildMobileTodayChecklist() {
  const container = $('#mobile-today-container');
  const listEl = $('#mobile-today-list');
  if (!container || !listEl) return;

  const isMobile = window.innerWidth <= 768;
  if (!isMobile) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';
  listEl.innerHTML = '';

  const now = new Date();
  const isCurrentMonth = STATE.currentMonth === now.getMonth() && STATE.currentYear === now.getFullYear();
  
  if (!isCurrentMonth) {
    listEl.innerHTML = `<div style="font-size: 13px; color: var(--text-muted); text-align: center; padding: 12px; background: #181e36; border: 1px dashed var(--border); border-radius: 12px;">Checklist is only available for the current active month.</div>`;
    return;
  }

  const todayIndex = now.getDate() - 1;

  if (!habits || habits.length === 0) {
    listEl.innerHTML = `<div style="font-size: 13px; color: var(--text-muted); text-align: center; padding: 16px; background: #181e36; border: 1px dashed var(--border); border-radius: 12px;">No habits added yet. Click "+ Add Habit" to start!</div>`;
    return;
  }

  habits.forEach((habit, hi) => {
    const isChecked = !!(habit.checks && habit.checks[todayIndex]);
    const coinDelta = DIFFICULTY_COINS[habit.difficulty] || 1;

    const row = document.createElement('div');
    row.className = 'mobile-checklist-row';
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.justifyContent = 'space-between';
    row.style.background = isChecked ? 'rgba(16, 185, 129, 0.08)' : '#181e36';
    row.style.border = isChecked ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid #2a3458';
    row.style.padding = '12px 16px';
    row.style.borderRadius = '12px';
    row.style.transition = 'all 0.2s ease';
    row.style.marginBottom = '8px';

    row.innerHTML = `
      <div style="display: flex; align-items: center; gap: 14px; flex: 1;">
        <button class="mobile-check-btn ${isChecked ? 'checked' : ''}" data-index="${hi}" style="
          width: 44px; height: 44px; min-width: 44px; border-radius: 10px; border: 2px solid ${isChecked ? 'var(--success)' : '#4b5563'};
          background: ${isChecked ? 'var(--success)' : 'transparent'};
          color: #ffffff; font-size: 20px; font-weight: 900;
          cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        ">${isChecked ? '✓' : ''}</button>
        <div style="display: flex; flex-direction: column;">
          <span style="font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: ${isChecked ? 'line-through' : 'none'}; opacity: ${isChecked ? 0.6 : 1};">${habit.name}</span>
          <span style="font-size: 11px; font-weight: 700; color: var(--accent-light); margin-top: 2px;">
            ${habit.difficulty.toUpperCase()} • Streak: ${Object.values(habit.checks || {}).filter(Boolean).length}/${habit.goal} days
          </span>
        </div>
      </div>
      <div style="font-size: 12px; font-weight: 800; color: #f59e0b; background: rgba(245, 158, 11, 0.15); padding: 4px 10px; border-radius: 8px; border: 1px solid rgba(245, 158, 11, 0.3);">
        +${coinDelta}🪙
      </div>
    `;

    // Click handler for toggle checkbox
    const checkBtn = row.querySelector('.mobile-check-btn');
    checkBtn.addEventListener('click', () => {
      toggleCell(hi, todayIndex);
      buildMobileTodayChecklist(); // sync checkbox status in checklist view
    });

    listEl.appendChild(row);
  });
}

function buildGrid() {
  const thead = $('#grid-thead');
  const tbody = $('#grid-tbody');
  if (!thead || !tbody) return;

  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);

  // --- HEADER ---
  thead.innerHTML = '';

  // Row 1: Week group headers
  const weekRow = document.createElement('tr');
  weekRow.innerHTML = '<th class="corner-cell" colspan="3">Habit & Progress</th>';
  for (let w = 0; w < 5; w++) {
    const startDay = w * 7 + 1;
    const endDay   = Math.min((w + 1) * 7, daysInMonth);
    if (startDay > daysInMonth) break;
    const span = endDay - startDay + 1;
    weekRow.innerHTML += `<th colspan="${span}" class="week-header">Week ${w + 1}</th>`;
  }
  thead.appendChild(weekRow);

  // Row 2: Day-of-week letters
  const letterRow = document.createElement('tr');
  letterRow.innerHTML = '<th class="habit-header-name">Habit</th><th class="habit-header-pct">%</th><th class="habit-header-goal">Goal</th>';
  const firstDay = getFirstDayOfMonth(STATE.currentMonth, STATE.currentYear);
  for (let d = 0; d < daysInMonth; d++) {
    const dow = (firstDay + d) % 7; // 0=Mon
    letterRow.innerHTML += `<th class="day-letter">${DAY_LETTERS[dow]}</th>`;
  }
  thead.appendChild(letterRow);

  // Row 3: Day numbers (clickable for notes)
  const numRow = document.createElement('tr');
  numRow.innerHTML = '<th class="habit-header-name"></th><th class="habit-header-pct"></th><th class="habit-header-goal"></th>';
  const now = new Date();
  const isCurrentMonth = STATE.currentMonth === now.getMonth() && STATE.currentYear === now.getFullYear();
  const isFutureMonth = (STATE.currentYear > now.getFullYear()) ||
                        (STATE.currentYear === now.getFullYear() && STATE.currentMonth > now.getMonth());
  const todayIndex = now.getDate() - 1;

  for (let d = 0; d < daysInMonth; d++) {
    const hasNote = notes[d] && notes[d].trim().length > 0;
    const isToday = isCurrentMonth && d === todayIndex;
    numRow.innerHTML += `<th class="day-number ${hasNote ? 'has-note' : ''} ${isToday ? 'today-column' : ''}" data-day="${d}" title="${hasNote ? 'Has note — click to view' : 'Click to add note'}">${d + 1}</th>`;
  }
  thead.appendChild(numRow);

  // --- BODY (habit rows) ---
  tbody.innerHTML = '';

  habits.forEach((habit, hi) => {
    const tr = document.createElement('tr');

    // Name cell
    const nameTd = document.createElement('td');
    nameTd.className = 'habit-name-cell';
    nameTd.innerHTML = `
      <span class="habit-label">${habit.name}</span>
      <span class="difficulty-badge difficulty-${habit.difficulty}">${habit.difficulty}</span>
      <button class="edit-habit-btn" data-index="${hi}" title="Edit">✏️</button>
      <button class="delete-habit-btn" data-index="${hi}" title="Delete">🗑️</button>
    `;
    tr.appendChild(nameTd);

    const checked = habit.checks || {};
    const totalChecked = Object.values(checked).filter(Boolean).length;
    const pct = habit.goal > 0 ? Math.round((totalChecked / habit.goal) * 100) : 0;

    // Progress cells placed immediately next to Habit Name!
    const pctTd = document.createElement('td');
    pctTd.className = 'progress-pct';
    pctTd.textContent = `${Math.min(pct, 100)}%`;
    tr.appendChild(pctTd);

    const goalTd = document.createElement('td');
    goalTd.className = 'progress-goal';
    goalTd.textContent = `${totalChecked}/${habit.goal}`;
    tr.appendChild(goalTd);

    // Day cells follow after Progress columns
    for (let d = 0; d < daysInMonth; d++) {
      const td = document.createElement('td');
      const wk = getWeekForDay(d);
      const isToday = isCurrentMonth && d === todayIndex;
      const isFuture = isFutureMonth || (isCurrentMonth && d > todayIndex);
      td.className = `habit-cell week-${wk + 1} ${isToday ? 'today-column' : ''} ${isFuture ? 'future-locked-cell' : ''}`;
      td.dataset.habit = hi;
      td.dataset.day   = d;
      if (checked[d]) td.classList.add('checked');
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  });

  // Auto-scroll grid to today's date ONLY on initial load
  if (!window.hasAutoScrolledGrid) {
    window.hasAutoScrolledGrid = true;
    setTimeout(scrollToToday, 150);
  }
}

function scrollToDay1() {
  const gridWrapper = document.querySelector('.habit-grid-wrapper');
  if (gridWrapper) {
    gridWrapper.scrollTo({ left: 0, behavior: 'smooth' });
  }
}

function scrollToToday() {
  const now = new Date();
  if (STATE.currentMonth === now.getMonth() && STATE.currentYear === now.getFullYear()) {
    const todayNumCell = document.querySelector(`.day-number[data-day="${now.getDate() - 1}"]`);
    const gridWrapper = document.querySelector('.habit-grid-wrapper');
    if (todayNumCell && gridWrapper) {
      const cellLeft = todayNumCell.offsetLeft;
      const wrapperWidth = gridWrapper.clientWidth;
      gridWrapper.scrollTo({
        left: Math.max(0, cellLeft - (wrapperWidth / 2) + 20),
        behavior: 'smooth'
      });
    }
  } else {
    scrollToDay1();
  }
}

/* ─────────────────────────────────────────────
   7. CELL INTERACTION
   ───────────────────────────────────────────── */

function toggleCell(habitIndex, dayIndex) {
  const habit = habits[habitIndex];
  if (!habit) return;

  // 48-Hour Lock Validation
  const now = new Date();
  const cellDate = new Date(STATE.currentYear, STATE.currentMonth, dayIndex + 1, 23, 59, 59);
  const diffMs = now.getTime() - cellDate.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours > 48) {
    showToast('🔒 Locked — Cannot edit habit entries older than 48 hours!', 'error');
    playSound('uncheck');
    return;
  }

  // Future Day Lock Validation (Only unlock after 12:00 AM on that day)
  const isCurrentMonth = STATE.currentMonth === now.getMonth() && STATE.currentYear === now.getFullYear();
  const isFutureMonth = (STATE.currentYear > now.getFullYear()) || 
                        (STATE.currentYear === now.getFullYear() && STATE.currentMonth > now.getMonth());
  const todayIndex = now.getDate() - 1;

  if (isFutureMonth || (isCurrentMonth && dayIndex > todayIndex)) {
    showToast('🔒 Locked — You cannot check off habits for future days!', 'error');
    playSound('uncheck');
    return;
  }

  const wasChecked = !!habit.checks[dayIndex];
  habit.checks[dayIndex] = !wasChecked;

  // Coins
  const coinDelta = DIFFICULTY_COINS[habit.difficulty] || 1;
  if (!wasChecked) {
    STATE.coins += coinDelta;
    playSound('check');
  } else {
    STATE.coins = Math.max(0, STATE.coins - coinDelta);
    playSound('uncheck');
  }

  saveState();

  // Update UI
  buildGrid(); // rebuild grid (fast enough for this size)
  drawAllCharts();
  updateProgressTable();
  updateTopHabits();
  updateDailyStats();
  calculateStreaks();
  updateStreaksDisplay();
  checkAchievements();
  updateAchievementsDisplay();
  updateRewardShop();
  updateCoinDisplay();
  updateMedalsDisplay();
  calculatePrediction();
}

function updateCoinDisplay() {
  const el = $('#coin-count');
  if (el) el.textContent = STATE.coins;
}

function updateMedalsDisplay() {
  const b = $('#medal-bronze-count');
  const s = $('#medal-silver-count');
  const g = $('#medal-gold-count');
  const h = $('#medal-honor-count');
  if (b) b.textContent = STATE.medals?.bronze || 0;
  if (s) s.textContent = STATE.medals?.silver || 0;
  if (g) g.textContent = STATE.medals?.gold || 0;
  if (h) h.textContent = STATE.medals?.honor || 0;
}

/* ─────────────────────────────────────────────
   8. CHART – Daily Progress Bar Chart
   ───────────────────────────────────────────── */

function drawDailyProgressChart() {
  const canvas = $('#daily-progress-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width  = canvas.parentElement ? canvas.parentElement.clientWidth || 600 : 600;
  const H = canvas.height = 260;
  ctx.clearRect(0, 0, W, H);

  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const totalHabits = habits.length || 1;

  // Compute per-day completion %
  const data = [];
  for (let d = 0; d < daysInMonth; d++) {
    let count = 0;
    habits.forEach(h => { if (h.checks && h.checks[d]) count++; });
    data.push(count / totalHabits);
  }

  const pad = { top: 30, right: 20, bottom: 35, left: 45 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;
  const barW = Math.max(chartW / daysInMonth - 2, 3);

  const isDark = STATE.darkMode;
  const textColor = isDark ? '#ccc' : '#555';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';

  // Grid lines & Y labels
  ctx.font = '11px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  [0, 0.25, 0.5, 0.75, 1].forEach(v => {
    const y = pad.top + chartH * (1 - v);
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(W - pad.right, y);
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.fillText(`${Math.round(v * 100)}%`, pad.left - 6, y);
  });

  // Bars
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
  grad.addColorStop(0, ACCENT);
  grad.addColorStop(1, ACCENT2);

  data.forEach((val, i) => {
    const x = pad.left + (chartW / daysInMonth) * i + 1;
    const bh = val * chartH;
    const y  = pad.top + chartH - bh;

    ctx.fillStyle = grad;
    ctx.beginPath();
    const r = Math.min(barW / 2, 4);
    roundRect(ctx, x, y, barW, bh, r);
    ctx.fill();
  });

  // X labels (day numbers)
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '10px Inter, sans-serif';
  const step = daysInMonth > 20 ? 2 : 1;
  for (let d = 0; d < daysInMonth; d += step) {
    const x = pad.left + (chartW / daysInMonth) * d + barW / 2;
    ctx.fillText(d + 1, x, pad.top + chartH + 6);
  }
}

/** Helper: rounded rect */
function roundRect(ctx, x, y, w, h, r) {
  if (h <= 0) return;
  r = Math.min(r, h / 2, w / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

/* ─────────────────────────────────────────────
   9. CHART – Overall Progress Ring
   ───────────────────────────────────────────── */

function drawOverallProgressRing() {
  const canvas = $('#overall-progress-ring');
  if (!canvas) return;
  canvas.width = 160;
  canvas.height = 160;

  const total = habits.reduce((s, h) => s + h.goal, 0) || 1;
  const done  = habits.reduce((s, h) => s + Object.values(h.checks || {}).filter(Boolean).length, 0);
  const pct   = clamp(done / total, 0, 1);

  // Update text
  const compEl = $('#progress-completed');
  const totEl  = $('#progress-total');
  if (compEl) compEl.textContent = done;
  if (totEl)  totEl.textContent  = total;

  animateRing(canvas, pct, ACCENT, 600);
}

function animateRing(canvas, targetPct, color, duration) {
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = cx - 14;
  const lineW  = 12;
  const start  = -Math.PI / 2;
  let startTime = null;

  const bgColor = 'rgba(255, 255, 255, 0.08)';

  function frame(ts) {
    if (!startTime) startTime = ts;
    const elapsed = ts - startTime;
    const t = Math.min(elapsed / duration, 1);
    const val = easeOutCubic(t) * targetPct;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Foreground ring
    if (val > 0) {
      const endAngle = start + Math.PI * 2 * val;
      const grad = ctx.createConicGradient(start, cx, cy);
      grad.addColorStop(0, color);
      grad.addColorStop(val, ACCENT2);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start, endAngle);
      ctx.strokeStyle = grad;
      ctx.lineWidth = lineW;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Center text
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(val * 100)}%`, cx, cy);

    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ─────────────────────────────────────────────
   10. CHART – Overview Donut
   ───────────────────────────────────────────── */

function drawOverviewDonut() {
  const canvas = $('#overview-donut');
  if (!canvas) return;
  canvas.width = 150;
  canvas.height = 150;

  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const totalPossible = habits.length * daysInMonth || 1;
  const totalDone = habits.reduce((s, h) => s + Object.values(h.checks || {}).filter(Boolean).length, 0);
  const pct = clamp(totalDone / totalPossible, 0, 1);

  const compEl = $('#overview-completed');
  const totEl  = $('#overview-total');
  if (compEl) compEl.textContent = totalDone;
  if (totEl)  totEl.textContent  = totalPossible;

  animateRing(canvas, pct, GREEN, 600);
}

/* ─────────────────────────────────────────────
   11. CHART – Weekly Area Chart
   ───────────────────────────────────────────── */

function drawWeeklyAreaChart() {
  const canvas = $('#weekly-area-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width  = canvas.parentElement ? canvas.parentElement.clientWidth || 500 : 500;
  const H = canvas.height = 220;
  ctx.clearRect(0, 0, W, H);

  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const wk = STATE.activeWeekTab;
  const startD = wk * 7;
  const endD   = Math.min(startD + 7, daysInMonth);
  const weekDays = endD - startD;
  if (weekDays <= 0) return;

  const totalHabits = habits.length || 1;
  const data = [];
  for (let d = startD; d < endD; d++) {
    let count = 0;
    habits.forEach(h => { if (h.checks && h.checks[d]) count++; });
    data.push(count);
  }

  const pad = { top: 20, right: 20, bottom: 35, left: 40 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;
  const maxVal = totalHabits;
  const isDark = STATE.darkMode;
  const textColor = isDark ? '#ccc' : '#555';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';

  // Grid
  ctx.font = '11px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let v = 0; v <= maxVal; v += Math.max(1, Math.floor(maxVal / 4))) {
    const y = pad.top + chartH * (1 - v / maxVal);
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(W - pad.right, y);
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.fillText(v, pad.left - 6, y);
  }

  // Points
  const points = data.map((v, i) => ({
    x: pad.left + (chartW / (weekDays - 1 || 1)) * i,
    y: pad.top + chartH * (1 - v / maxVal),
  }));

  // Area fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
  grad.addColorStop(0, isDark ? 'rgba(108,99,255,0.35)' : 'rgba(108,99,255,0.25)');
  grad.addColorStop(1, 'rgba(108,99,255,0.02)');
  ctx.beginPath();
  ctx.moveTo(points[0].x, pad.top + chartH);
  points.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points[points.length - 1].x, pad.top + chartH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Dots
  points.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // X labels
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '11px Inter, sans-serif';
  points.forEach((p, i) => {
    ctx.fillText(`Day ${startD + i + 1}`, p.x, pad.top + chartH + 8);
  });
}

/* ─────────────────────────────────────────────
   12. WEEK TABS
   ───────────────────────────────────────────── */

function buildWeekTabs() {
  const container = $('#week-tabs');
  if (!container) return;
  container.innerHTML = '';

  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const numWeeks = Math.ceil(daysInMonth / 7);

  for (let w = 0; w < numWeeks; w++) {
    const btn = document.createElement('button');
    btn.className = 'tab-btn' + (w === STATE.activeWeekTab ? ' active' : '');
    btn.textContent = `Week ${w + 1}`;
    btn.dataset.week = w;
    container.appendChild(btn);
  }
}

function switchWeekTab(weekIndex) {
  STATE.activeWeekTab = weekIndex;

  // Update active class
  $$('#week-tabs .tab-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.week) === weekIndex);
  });

  drawWeeklyAreaChart();
  updateDailyStats();
  saveState();
}

/* ─────────────────────────────────────────────
   13. PROGRESS TABLE
   ───────────────────────────────────────────── */

function updateProgressTable() {
  const tbody = $('#progress-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  habits.forEach(habit => {
    const checked = Object.values(habit.checks || {}).filter(Boolean).length;
    const pct = habit.goal > 0 ? Math.min(Math.round((checked / habit.goal) * 100), 100) : 0;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="p-habit-name">${habit.name}</td>
      <td>${habit.goal}</td>
      <td>
        <div class="progress-bar-container">
          <div class="progress-bar-fill" style="width:${pct}%;background:${pct >= 100 ? GREEN : ACCENT}"></div>
        </div>
        <span class="progress-bar-label">${pct}%</span>
      </td>
      <td>${checked} / ${habit.goal}</td>
    `;
    tbody.appendChild(tr);
  });
}

/* ─────────────────────────────────────────────
   14. TOP 10 HABITS
   ───────────────────────────────────────────── */

function updateTopHabits() {
  const container = $('#top-habits-list');
  if (!container) return;
  container.innerHTML = '';

  const ranked = habits.map(h => {
    const checked = Object.values(h.checks || {}).filter(Boolean).length;
    const pct = h.goal > 0 ? (checked / h.goal) * 100 : 0;
    return { name: h.name, pct: Math.min(pct, 100) };
  }).sort((a, b) => b.pct - a.pct).slice(0, 10);

  ranked.forEach((item, i) => {
    const div = document.createElement('div');
    div.className = 'top-habit-item';
    div.innerHTML = `
      <span class="rank">${i + 1}.</span>
      <span class="top-name">${item.name}</span>
      <div class="top-bar-container">
        <div class="top-bar-fill" style="width:${item.pct}%"></div>
      </div>
      <span class="top-pct">${Math.round(item.pct)}%</span>
    `;
    container.appendChild(div);
  });
}

/* ─────────────────────────────────────────────
   15. DAILY / WEEKLY STATS
   ───────────────────────────────────────────── */

function updateDailyStats() {
  const wk = STATE.activeWeekTab;
  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const startD = wk * 7;
  const endD   = Math.min(startD + 7, daysInMonth);
  const weekDays = endD - startD;
  const totalHabits = habits.length || 1;

  let totalDone = 0;
  for (let d = startD; d < endD; d++) {
    habits.forEach(h => { if (h.checks && h.checks[d]) totalDone++; });
  }

  const dailyGoal   = totalHabits;
  const avgComplete = weekDays > 0 ? Math.round(totalDone / weekDays) : 0;
  const avgIncomplete = dailyGoal - avgComplete;
  const weeklyPct   = weekDays > 0 ? Math.round((totalDone / (totalHabits * weekDays)) * 100) : 0;

  const statsEl = $('#daily-stats');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="stat-box"><span class="stat-label">Daily Goal:</span> <span class="stat-value">${dailyGoal}</span></div>
      <div class="stat-box"><span class="stat-label">Avg Complete:</span> <span class="stat-value">${avgComplete}</span></div>
      <div class="stat-box"><span class="stat-label">Avg Incomplete:</span> <span class="stat-value">${avgIncomplete}</span></div>
    `;
  }

  const weeklyEl = $('#weekly-progress-stats');
  if (weeklyEl) {
    weeklyEl.innerHTML = `<div class="stat-box"><span class="stat-label">Weekly Progress:</span> <span class="stat-value">${weeklyPct}%</span></div>`;
  }
}

/* ─────────────────────────────────────────────
   16. STREAKS
   ───────────────────────────────────────────── */

let streaksData = [];

function calculateStreaks() {
  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const today = new Date();
  const isCurrentMonth = (STATE.currentMonth === today.getMonth() && STATE.currentYear === today.getFullYear());
  const currentDay = isCurrentMonth ? today.getDate() - 1 : daysInMonth - 1; // 0-based

  streaksData = habits.map(h => {
    let currentStreak = 0;
    let longestStreak = 0;
    let streak = 0;

    // Calculate longest streak
    for (let d = 0; d < daysInMonth; d++) {
      if (h.checks && h.checks[d]) {
        streak++;
        if (streak > longestStreak) longestStreak = streak;
      } else {
        streak = 0;
      }
    }

    // Current streak (consecutive days ending at today or last day)
    currentStreak = 0;
    for (let d = currentDay; d >= 0; d--) {
      if (h.checks && h.checks[d]) {
        currentStreak++;
      } else {
        break;
      }
    }

    return {
      habitName: h.name,
      difficulty: h.difficulty,
      currentStreak,
      longestStreak,
    };
  });
}

function updateStreaksDisplay() {
  const container = $('#streaks-list');
  if (!container) return;
  container.innerHTML = '';

  if (streaksData.length === 0) {
    container.innerHTML = '<p class="empty-msg">No habits yet.</p>';
    return;
  }

  // Sort by current streak descending
  const sorted = [...streaksData].sort((a, b) => b.currentStreak - a.currentStreak);

  sorted.forEach(s => {
    const div = document.createElement('div');
    div.className = 'streak-item';
    const fire = s.currentStreak >= 3 ? '🔥' : '';
    div.innerHTML = `
      <span class="streak-name">${s.habitName}</span>
      <span class="streak-current">${fire} ${s.currentStreak} day${s.currentStreak !== 1 ? 's' : ''}</span>
      <span class="streak-longest">Best: ${s.longestStreak}</span>
    `;
    container.appendChild(div);
  });
}

/* ─────────────────────────────────────────────
   17. ACHIEVEMENTS
   ───────────────────────────────────────────── */

function checkAchievements() {
  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);

  // 7day_warrior: any habit has 7+ day streak
  if (!achievements['7day_warrior']?.unlocked) {
    if (streaksData.some(s => s.longestStreak >= 7)) {
      unlockAchievement('7day_warrior');
    }
  }

  // perfect_week: all habits checked for any 7 consecutive days
  if (!achievements['perfect_week']?.unlocked) {
    for (let start = 0; start <= daysInMonth - 7; start++) {
      let allPerfect = true;
      for (let d = start; d < start + 7 && allPerfect; d++) {
        for (const h of habits) {
          if (!(h.checks && h.checks[d])) { allPerfect = false; break; }
        }
      }
      if (allPerfect && habits.length > 0) {
        unlockAchievement('perfect_week');
        break;
      }
    }
  }

  // perfect_month: 100% completion
  if (!achievements['perfect_month']?.unlocked) {
    const totalPossible = habits.length * daysInMonth;
    const totalDone = habits.reduce((s, h) => s + Object.values(h.checks || {}).filter(Boolean).length, 0);
    if (totalPossible > 0 && totalDone >= totalPossible) {
      unlockAchievement('perfect_month');
    }
  }

  // iron_will: 30-day streak on a hard habit
  if (!achievements['iron_will']?.unlocked) {
    if (streaksData.some(s => s.difficulty === 'hard' && s.longestStreak >= 30)) {
      unlockAchievement('iron_will');
    }
  }

  // shopaholic: 5+ rewards redeemed
  if (!achievements['shopaholic']?.unlocked) {
    const redeemed = rewards.filter(r => r.redeemed).length;
    if (redeemed >= 5) {
      unlockAchievement('shopaholic');
    }
  }

  saveState();
}

function unlockAchievement(id) {
  if (achievements[id]?.unlocked) return;
  achievements[id] = { unlocked: true, date: new Date().toISOString() };
  playSound('achievement');
  triggerConfetti();
  saveState();
}

function updateAchievementsDisplay() {
  const container = $('#achievements-list');
  if (!container) return;
  container.innerHTML = '';

  Object.entries(ACHIEVEMENT_DEFS).forEach(([id, def]) => {
    const status = achievements[id] || { unlocked: false };
    const div = document.createElement('div');
    div.className = 'achievement-badge' + (status.unlocked ? ' unlocked' : ' locked');
    div.innerHTML = `
      <span class="ach-emoji">${def.emoji}</span>
      <span class="ach-label">${def.label}</span>
      <span class="ach-desc">${def.desc}</span>
      ${status.unlocked ? '<span class="ach-date">Unlocked ' + new Date(status.date).toLocaleDateString() + '</span>' : '<span class="ach-lock">🔒</span>'}
    `;
    container.appendChild(div);
  });
}

/* ─────────────────────────────────────────────
   18. CONFETTI
   ───────────────────────────────────────────── */

function triggerConfetti() {
  const container = $('#confetti-container');
  if (!container) return;
  container.style.display = 'block';

  const colors = ['#6c63ff', '#ff6584', '#27ae60', '#f1c40f', '#e67e22', '#3498db', '#e74c3c', '#9b59b6'];
  const count = 70 + Math.floor(Math.random() * 30);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.cssText = `
      left: ${Math.random() * 100}%;
      top: -10px;
      width: ${6 + Math.random() * 8}px;
      height: ${6 + Math.random() * 8}px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      animation: confetti-fall ${1.5 + Math.random() * 1.5}s ease-out forwards;
      animation-delay: ${Math.random() * 0.5}s;
      transform: rotate(${Math.random() * 360}deg);
      opacity: ${0.7 + Math.random() * 0.3};
    `;
    container.appendChild(piece);
  }

  // Inject keyframes once
  if (!document.getElementById('confetti-keyframes')) {
    const style = document.createElement('style');
    style.id = 'confetti-keyframes';
    style.textContent = `
      @keyframes confetti-fall {
        0%   { transform: translateY(0) rotate(0deg); opacity: 1; }
        100% { transform: translateY(100vh) rotate(${360 + Math.random() * 720}deg); opacity: 0; }
      }
      .confetti-piece { position: absolute; pointer-events: none; }
    `;
    document.head.appendChild(style);
  }

  setTimeout(() => {
    container.innerHTML = '';
    container.style.display = 'none';
  }, 3000);
}

/* ─────────────────────────────────────────────
   19. REWARD SHOP
   ───────────────────────────────────────────── */

function getMonthlyCompletion() {
  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const totalPossible = habits.length * daysInMonth || 1;
  const totalDone = habits.reduce((s, h) => s + Object.values(h.checks || {}).filter(Boolean).length, 0);
  return totalDone / totalPossible;
}

function updateRewardShop() {
  const completion = getMonthlyCompletion();
  const shopUnlocked = completion >= 0.75;

  const statusEl = $('#shop-status');
  if (statusEl) {
    statusEl.textContent = shopUnlocked
      ? '🔓 Shop Unlocked!'
      : `🔒 Locked — Reach 75% completion to unlock (currently ${Math.round(completion * 100)}%)`;
    statusEl.className = shopUnlocked ? 'shop-unlocked' : 'shop-locked';
  }

  // Rewards grid
  const grid = $('#rewards-grid');
  if (grid) {
    grid.innerHTML = '';
    rewards.forEach(r => {
      const reqM = r.requiredMedals || { bronze: 0, silver: 0, gold: 0, honor: 0 };
      const userM = STATE.medals || { bronze: 0, silver: 0, gold: 0, honor: 0 };
      const hasMedals = (userM.bronze >= (reqM.bronze||0)) &&
                        (userM.silver >= (reqM.silver||0)) &&
                        (userM.gold >= (reqM.gold||0)) &&
                        (userM.honor >= (reqM.honor||0));

      const canBuy = shopUnlocked && !r.redeemed && STATE.coins >= r.cost && hasMedals;
      
      let reqMedalsHTML = '';
      if (reqM.bronze > 0) reqMedalsHTML += `<span style="font-size:11px;background:rgba(217,119,6,0.2);color:#f59e0b;padding:2px 6px;border-radius:6px;border:1px solid #d97706;">🥉 x${reqM.bronze}</span> `;
      if (reqM.silver > 0) reqMedalsHTML += `<span style="font-size:11px;background:rgba(148,163,184,0.2);color:#cbd5e1;padding:2px 6px;border-radius:6px;border:1px solid #94a3b8;">🥈 x${reqM.silver}</span> `;
      if (reqM.gold > 0) reqMedalsHTML += `<span style="font-size:11px;background:rgba(234,179,8,0.2);color:#eab308;padding:2px 6px;border-radius:6px;border:1px solid #eab308;">🥇 x${reqM.gold}</span> `;
      if (reqM.honor > 0) reqMedalsHTML += `<span style="font-size:11px;background:rgba(168,85,247,0.2);color:#a855f7;padding:2px 6px;border-radius:6px;border:1px solid #a855f7;">🏅 x${reqM.honor}</span> `;

      const div = document.createElement('div');
      div.className = 'reward-item' + (r.redeemed ? ' redeemed' : '') + (!shopUnlocked || !hasMedals ? ' locked' : '');
      div.innerHTML = `
        <span class="reward-emoji">${r.emoji}</span>
        <span class="reward-name">${r.name}</span>
        <span class="reward-cost">🪙 ${r.cost}</span>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0;">${reqMedalsHTML}</div>
        ${r.redeemed
          ? '<span class="reward-status">✅ Redeemed</span>'
          : `<button class="buy-reward-btn" data-id="${r.id}" ${canBuy ? '' : 'disabled'}>${!hasMedals ? '🔒 Needs Medals' : shopUnlocked ? 'Claim Trophy' : '🔒 Shop Locked'}</button>`
        }
      `;
      grid.appendChild(div);
    });
  }

  // Redeemed list
  const redeemedList = $('#redeemed-list');
  if (redeemedList) {
    const redeemed = rewards.filter(r => r.redeemed);
    if (redeemed.length === 0) {
      redeemedList.innerHTML = '<p class="empty-msg">No rewards redeemed yet.</p>';
    } else {
      redeemedList.innerHTML = '';
      redeemed.forEach(r => {
        const div = document.createElement('div');
        div.className = 'redeemed-item';
        div.innerHTML = `${r.emoji} ${r.name} <span class="redeemed-date">${r.redeemedDate ? new Date(r.redeemedDate).toLocaleDateString() : ''}</span>`;
        redeemedList.appendChild(div);
      });
    }
  }
}

function buyReward(rewardId) {
  const reward = rewards.find(r => r.id === rewardId);
  if (!reward || reward.redeemed) return;
  if (STATE.coins < reward.cost) {
    showToast('🪙 Need more coins to unlock this trophy!', 'error');
    return;
  }
  if (getMonthlyCompletion() < 0.75) {
    showToast('🔒 Reach 75% monthly completion to unlock the shop!', 'error');
    return;
  }

  const reqM = reward.requiredMedals || { bronze: 0, silver: 0, gold: 0, honor: 0 };
  const userM = STATE.medals || { bronze: 0, silver: 0, gold: 0, honor: 0 };
  if ((userM.bronze < (reqM.bronze||0)) || (userM.silver < (reqM.silver||0)) || (userM.gold < (reqM.gold||0)) || (userM.honor < (reqM.honor||0))) {
    showToast('🔒 Trophy Locked — You need more Medals to earn this prestige trophy!', 'error');
    return;
  }

  STATE.coins -= reward.cost;
  reward.redeemed = true;
  reward.redeemedDate = new Date().toISOString();

  playSound('buy');
  triggerConfetti();
  saveState();
  updateCoinDisplay();
  updateRewardShop();
  checkAchievements();
  updateAchievementsDisplay();
  showToast(`🏆 Congratulations! You unlocked ${reward.name} guilt-free!`, 'success');
}

function addReward(name, cost, emoji) {
  rewards.push({
    id: generateId(),
    name,
    emoji: emoji || '🎁',
    cost: parseInt(cost) || 10,
    redeemed: false,
    redeemedDate: null,
  });
  saveState();
  updateRewardShop();
}

/* ─────────────────────────────────────────────
   20. THEME TOGGLE
   ───────────────────────────────────────────── */

function toggleTheme() {
  STATE.darkMode = !STATE.darkMode;
  $('#app').classList.toggle('dark-mode', STATE.darkMode);
  updateThemeButton();
  saveState();
  drawAllCharts();
  buildHeatmap();
}

function updateThemeButton() {
  const btn = $('#theme-toggle');
  if (btn) btn.textContent = STATE.darkMode ? '☀️ Light Theme' : '🌙 Dark Theme';
}

/* ─────────────────────────────────────────────
   21. SOUND EFFECTS (Web Audio API)
   ───────────────────────────────────────────── */

let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

function playTone(freq, duration, startDelay, type) {
  if (!STATE.soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime + startDelay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startDelay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startDelay);
    osc.stop(ctx.currentTime + startDelay + duration);
  } catch (_) { /* audio not available */ }
}

function playSound(type) {
  if (!STATE.soundEnabled) return;
  switch (type) {
    case 'check':
      playTone(880, 0.1, 0, 'sine');
      break;
    case 'uncheck':
      playTone(440, 0.08, 0, 'triangle');
      break;
    case 'achievement':
      playTone(440, 0.15, 0, 'sine');
      playTone(554, 0.15, 0.12, 'sine');
      playTone(659, 0.15, 0.24, 'sine');
      playTone(880, 0.25, 0.36, 'sine');
      break;
    case 'streak':
      playTone(660, 0.12, 0, 'square');
      playTone(880, 0.15, 0.1, 'square');
      break;
    case 'buy':
      playTone(523, 0.08, 0, 'square');
      playTone(659, 0.08, 0.07, 'square');
      playTone(784, 0.08, 0.14, 'square');
      playTone(1047, 0.15, 0.21, 'sine');
      break;
  }
}

function toggleSound() {
  STATE.soundEnabled = !STATE.soundEnabled;
  updateSoundButton();
  saveState();
}

function updateSoundButton() {
  const btn = $('#sound-toggle');
  if (btn) btn.textContent = STATE.soundEnabled ? '🔊' : '🔇';
}

/* ─────────────────────────────────────────────
   22. HEATMAP
   ───────────────────────────────────────────── */

function buildHeatmap() {
  const container = $('#heatmap-container');
  if (!container) return;
  container.innerHTML = '';

  const year = STATE.currentYear;
  const isDark = STATE.darkMode;

  // Colors
  const levels = isDark
    ? ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353']
    : ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];

  // Month labels
  const labelsDiv = document.createElement('div');
  labelsDiv.className = 'heatmap-months';
  MONTH_NAMES.forEach(m => {
    const span = document.createElement('span');
    span.className = 'heatmap-month-label';
    span.textContent = m.slice(0, 3);
    labelsDiv.appendChild(span);
  });
  container.appendChild(labelsDiv);

  const gridDiv = document.createElement('div');
  gridDiv.className = 'heatmap-grid';

  // Iterate over every day of the year
  for (let m = 0; m < 12; m++) {
    const dim = getDaysInMonth(m, year);

    // Load habits for that month
    let monthHabits = (m === STATE.currentMonth && year === STATE.currentYear) ? habits : null;


    for (let d = 0; d < dim; d++) {
      let pct = 0;
      if (monthHabits && monthHabits.length > 0) {
        let count = 0;
        monthHabits.forEach(h => { if (h.checks && h.checks[d]) count++; });
        pct = count / monthHabits.length;
      }

      let level;
      if (pct === 0) level = 0;
      else if (pct <= 0.25) level = 1;
      else if (pct <= 0.50) level = 2;
      else if (pct <= 0.75) level = 3;
      else level = 4;

      const cell = document.createElement('div');
      cell.className = 'heatmap-cell';
      cell.style.backgroundColor = levels[level];
      cell.title = `${MONTH_NAMES[m]} ${d + 1}, ${year} — ${Math.round(pct * 100)}%`;
      gridDiv.appendChild(cell);
    }
  }
  container.appendChild(gridDiv);
}

/* ─────────────────────────────────────────────
   23. NOTES MODAL
   ───────────────────────────────────────────── */

let activeNoteDay = null;

function openNotesModal(dayIndex) {
  activeNoteDay = dayIndex;
  const title = $('#notes-modal-title');
  if (title) title.textContent = `Notes — ${MONTH_NAMES[STATE.currentMonth]} ${dayIndex + 1}`;

  const textarea = $('#notes-textarea');
  if (textarea) textarea.value = notes[dayIndex] || '';

  openModal('notes-modal-overlay');
}

function saveNote(dayIndex, text) {
  if (text && text.trim().length > 0) {
    notes[dayIndex] = text.trim();
  } else {
    delete notes[dayIndex];
  }
  saveState();
  buildGrid(); // update note indicators
}

/* ─────────────────────────────────────────────
   24. EXPORT
   ───────────────────────────────────────────── */

function exportAsImage() {
  const appEl = $('#app');
  if (!appEl) return;

  // Check for html2canvas
  if (typeof html2canvas === 'function') {
    html2canvas(appEl, { useCORS: true, scale: 2 }).then(canvas => {
      const link = document.createElement('a');
      link.download = `habit-tracker-${MONTH_NAMES[STATE.currentMonth]}-${STATE.currentYear}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }).catch(() => fallbackExport());
  } else {
    fallbackExport();
  }
}

function fallbackExport() {
  // Export data as JSON if html2canvas not available
  const data = {
    state: STATE,
    habits,
    notes,
    rewards,
    achievements,
    exportDate: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.download = `habit-tracker-${MONTH_NAMES[STATE.currentMonth]}-${STATE.currentYear}.json`;
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
}

/* ─────────────────────────────────────────────
   25. PREDICTIVE ANALYTICS
   ───────────────────────────────────────────── */

function calculatePrediction() {
  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  const today = new Date();
  const isCurrentMonth = (STATE.currentMonth === today.getMonth() && STATE.currentYear === today.getFullYear());
  const daysPassed = isCurrentMonth ? today.getDate() : daysInMonth;

  const results = habits.map(h => {
    const checked = Object.values(h.checks || {}).filter(Boolean).length;
    const remaining = h.goal - checked;

    if (remaining <= 0) {
      return { name: h.name, status: 'completed', projected: null, onTrack: true };
    }

    const rate = daysPassed > 0 ? checked / daysPassed : 0;
    const daysNeeded = rate > 0 ? Math.ceil(remaining / rate) : Infinity;
    const daysLeft = daysInMonth - daysPassed;

    return {
      name: h.name,
      status: 'in_progress',
      rate: Math.round(rate * 100) / 100,
      daysNeeded,
      daysLeft,
      projected: daysNeeded <= daysLeft,
      onTrack: daysNeeded <= daysLeft,
      projectedCompletion: rate > 0 ? Math.round(rate * daysInMonth) : checked,
    };
  });

  // Display prediction info alongside progress ring or in a tooltip
  const ringCanvas = $('#overall-progress-ring');
  if (ringCanvas) {
    const onTrackCount = results.filter(r => r.onTrack).length;
    ringCanvas.title = `${onTrackCount}/${habits.length} habits on track to meet their goals this month`;
  }

  return results;
}

/* ─────────────────────────────────────────────
   26. MODAL HELPERS
   ───────────────────────────────────────────── */

function openModal(overlayId) {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  overlay.removeAttribute('hidden');
  overlay.style.setProperty('display', 'flex', 'important');
  requestAnimationFrame(() => overlay.classList.add('visible'));
}

function closeModal(overlayId) {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  overlay.classList.remove('visible');
  overlay.setAttribute('hidden', 'true');
  overlay.style.setProperty('display', 'none', 'important');
}

function closeAllModals() {
  ['habit-modal-overlay', 'reward-modal-overlay', 'notes-modal-overlay', 'reflection-modal-overlay'].forEach(id => {
    closeModal(id);
  });
}

/* ─────────────────────────────────────────────
   27. EVENT LISTENERS
   ───────────────────────────────────────────── */

let editingHabitIndex = null;

function bindEvents() {
  // --- Mobile Section Navigation Bar ---
  const mobileNav = $('#mobile-nav-bar');
  if (mobileNav) {
    mobileNav.addEventListener('click', e => {
      const btn = e.target.closest('.mobile-nav-btn');
      if (!btn) return;
      $$('.mobile-nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const targetSec = btn.dataset.section;
      $$('[data-mobile-sec]').forEach(sec => {
        if (targetSec === 'all' || sec.dataset.mobileSec === targetSec) {
          sec.classList.remove('mobile-section-hidden');
        } else {
          sec.classList.add('mobile-section-hidden');
        }
      });
    });
  }

  // --- Month / Year selectors ---
  const monthSel = $('#month-select');
  const yearSel  = $('#year-select');


  if (monthSel) monthSel.addEventListener('change', () => {
    STATE.currentMonth = parseInt(monthSel.value);
    onMonthYearChange();
  });

  if (yearSel) yearSel.addEventListener('change', () => {
    STATE.currentYear = parseInt(yearSel.value);
    onMonthYearChange();
  });

  // --- Grid clicks (event delegation) ---
  const tbody = $('#grid-tbody');
  if (tbody) {
    tbody.addEventListener('click', e => {
      const cell = e.target.closest('.habit-cell');
      if (cell) {
        const hi = parseInt(cell.dataset.habit);
        const di = parseInt(cell.dataset.day);
        if (!isNaN(hi) && !isNaN(di)) toggleCell(hi, di);
        return;
      }
      // Edit button
      const editBtn = e.target.closest('.edit-habit-btn');
      if (editBtn) {
        editingHabitIndex = parseInt(editBtn.dataset.index);
        openHabitModal(editingHabitIndex);
        return;
      }
      // Delete button
      const delBtn = e.target.closest('.delete-habit-btn');
      if (delBtn) {
        const idx = parseInt(delBtn.dataset.index);
        if (confirm(`Delete "${habits[idx]?.name}"?`)) {
          habits.splice(idx, 1);
          saveState();
          refreshAll();
        }
        return;
      }
    });

    // Touch support
    tbody.addEventListener('touchend', e => {
      const cell = e.target.closest('.habit-cell');
      if (cell) {
        e.preventDefault();
        const hi = parseInt(cell.dataset.habit);
        const di = parseInt(cell.dataset.day);
        if (!isNaN(hi) && !isNaN(di)) toggleCell(hi, di);
      }
    }, { passive: false });
  }

  // --- Day number clicks (notes) ---
  const thead = $('#grid-thead');
  if (thead) {
    thead.addEventListener('click', e => {
      const dayNum = e.target.closest('.day-number');
      if (dayNum) {
        openNotesModal(parseInt(dayNum.dataset.day));
      }
    });
  }

  // --- Quick Jump Buttons ---
  const jumpDay1Btn = $('#jump-day1-btn');
  if (jumpDay1Btn) jumpDay1Btn.addEventListener('click', scrollToDay1);

  const jumpTodayBtn = $('#jump-today-btn');
  if (jumpTodayBtn) jumpTodayBtn.addEventListener('click', scrollToToday);

  // --- Week tabs ---
  const weekTabsEl = $('#week-tabs');
  if (weekTabsEl) {
    weekTabsEl.addEventListener('click', e => {
      const btn = e.target.closest('.tab-btn');
      if (btn) switchWeekTab(parseInt(btn.dataset.week));
    });
  }

  // --- Theme toggle ---
  const themeBtn = $('#theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  // --- Sound toggle ---
  const soundBtn = $('#sound-toggle');
  if (soundBtn) soundBtn.addEventListener('click', toggleSound);

  // --- Export ---
  const exportBtn = $('#export-btn');
  if (exportBtn) exportBtn.addEventListener('click', exportAsImage);

  // --- Add Habit ---
  const addHabitBtn = $('#add-habit-btn');
  if (addHabitBtn) addHabitBtn.addEventListener('click', () => {
    editingHabitIndex = null;
    openHabitModal();
  });

  // --- Habit Modal ---
  const habitClose  = $('#habit-modal-close');
  const habitCancel = $('#habit-modal-cancel');
  const habitSave   = $('#habit-modal-save');
  const habitOverlay = $('#habit-modal-overlay');

  if (habitClose)   habitClose.addEventListener('click', () => closeModal('habit-modal-overlay'));
  if (habitCancel)  habitCancel.addEventListener('click', () => closeModal('habit-modal-overlay'));
  if (habitOverlay) habitOverlay.addEventListener('click', e => {
    if (e.target === habitOverlay) closeModal('habit-modal-overlay');
  });
  if (habitSave) habitSave.addEventListener('click', saveHabitFromModal);

  // --- Add Reward ---
  const addRewardBtn = $('#add-reward-btn');
  if (addRewardBtn) addRewardBtn.addEventListener('click', () => openModal('reward-modal-overlay'));

  // --- Reward Modal ---
  const rewardClose  = $('#reward-modal-close');
  const rewardCancel = $('#reward-modal-cancel');
  const rewardSave   = $('#reward-modal-save');
  const rewardOverlay = $('#reward-modal-overlay');

  if (rewardClose)   rewardClose.addEventListener('click', () => closeModal('reward-modal-overlay'));
  if (rewardCancel)  rewardCancel.addEventListener('click', () => closeModal('reward-modal-overlay'));
  if (rewardOverlay) rewardOverlay.addEventListener('click', e => {
    if (e.target === rewardOverlay) closeModal('reward-modal-overlay');
  });
  if (rewardSave) rewardSave.addEventListener('click', saveRewardFromModal);

  // --- Notification Toggle ---
  const notifyBtn = $('#notify-toggle');
  if (notifyBtn) notifyBtn.addEventListener('click', toggleNotifications);

  // --- Notes Modal ---
  const notesClose  = $('#notes-modal-close');
  const notesCancel = $('#notes-modal-cancel');
  const notesSave   = $('#notes-modal-save');
  const notesOverlay = $('#notes-modal-overlay');

  if (notesClose)   notesClose.addEventListener('click', () => closeModal('notes-modal-overlay'));
  if (notesCancel)  notesCancel.addEventListener('click', () => closeModal('notes-modal-overlay'));
  if (notesOverlay) notesOverlay.addEventListener('click', e => {
    if (e.target === notesOverlay) closeModal('notes-modal-overlay');
  });
  if (notesSave) notesSave.addEventListener('click', () => {
    const textarea = $('#notes-textarea');
    if (activeNoteDay !== null && textarea) {
      saveNote(activeNoteDay, textarea.value);
    }
    closeModal('notes-modal-overlay');
  });

  // --- Reward buy buttons (delegation) ---
  const rewardsGrid = $('#rewards-grid');
  if (rewardsGrid) {
    rewardsGrid.addEventListener('click', e => {
      const btn = e.target.closest('.buy-reward-btn');
      if (btn && !btn.disabled) {
        buyReward(btn.dataset.id);
      }
    });
  }

  // --- Difficulty selector in habit modal ---
  const diffSel = $('#difficulty-selector');
  if (diffSel) {
    diffSel.addEventListener('click', e => {
      const opt = e.target.closest('[data-difficulty]');
      if (!opt) return;
      diffSel.querySelectorAll('[data-difficulty]').forEach(el => el.classList.remove('selected'));
      opt.classList.add('selected');
    });
  }

  // --- Keyboard (Escape to close modals) ---
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAllModals();
  });

  // --- Weekly Reflection Events ---
  const refBtn = $('#reflection-btn');
  if (refBtn) refBtn.addEventListener('click', () => openReflectionModal());

  const refClose = $('#reflection-modal-close');
  if (refClose) refClose.addEventListener('click', () => dismissReflectionModal());

  const refCancel = $('#reflection-modal-cancel');
  if (refCancel) refCancel.addEventListener('click', () => dismissReflectionModal());

  const refOverlay = $('#reflection-modal-overlay');
  if (refOverlay) refOverlay.addEventListener('click', e => {
    if (e.target === refOverlay) dismissReflectionModal();
  });

  const refSave = $('#reflection-modal-save');
  if (refSave) refSave.addEventListener('click', () => saveReflection());

  const moodSel = $('#mood-selector');
  if (moodSel) {
    moodSel.addEventListener('click', e => {
      const btn = e.target.closest('.mood-card-exec, .mood-card, .mood-btn');
      if (!btn) return;
      moodSel.querySelectorAll('.mood-card-exec, .mood-card, .mood-btn').forEach(b => {
        b.classList.remove('active', 'selected');
      });
      btn.classList.add('active', 'selected');
      moodSel.dataset.selectedMood = btn.dataset.mood;
    });
  }

  // --- Inline Motto Events ---
  const editMottoBtn = $('#edit-motto-btn');
  if (editMottoBtn) editMottoBtn.addEventListener('click', () => toggleInlineMottoEdit(true));

  const inlineCancel = $('#inline-motto-cancel');
  if (inlineCancel) inlineCancel.addEventListener('click', () => toggleInlineMottoEdit(false));

  const inlineSave = $('#inline-motto-save');
  if (inlineSave) inlineSave.addEventListener('click', () => saveInlineMotto());

  // --- Timer Events ---
  const tStart = $('#timer-start-btn');
  const tReset = $('#timer-reset-btn');
  if (tStart) tStart.addEventListener('click', toggleTimer);
  if (tReset) tReset.addEventListener('click', resetTimer);

  // --- Exam Scores Form ---
  const examForm = $('#exam-score-form');
  if (examForm) {
    examForm.addEventListener('submit', e => {
      e.preventDefault();
      const testName = $('#exam-name-input')?.value.trim();
      const score = parseFloat($('#exam-score-input')?.value) || 0;
      const accuracy = parseFloat($('#exam-accuracy-input')?.value) || 0;
      if (!testName) return;
      examScores.unshift({ testName, score, accuracy, date: new Date() });
      saveState();
      renderExamScores();
      $('#exam-name-input').value = '';
      $('#exam-score-input').value = '';
      $('#exam-accuracy-input').value = '';
    });
  }

  // --- Wishlist Form ---
  const wishForm = $('#wishlist-form');
  if (wishForm) {
    wishForm.addEventListener('submit', e => {
      e.preventDefault();
      const title = $('#wishlist-title-input')?.value.trim();
      const targetAmount = parseInt($('#wishlist-target-input')?.value) || 50;
      if (!title) return;
      wishlistItems.unshift({ title, targetAmount, currentAmount: 0 });
      saveState();
      renderWishlistItems();
      $('#wishlist-title-input').value = '';
      $('#wishlist-target-input').value = '';
    });
  }

  // --- Window resize → redraw charts & mobile checklist (debounced) ---
  window.addEventListener('resize', debounce(() => {
    drawAllCharts();
    buildMobileTodayChecklist();
  }, 300));
}

/* ─────────────────────────────────────────────
   FEATURE PACK LOGIC (Timer, Exams, Wishlist, Leaderboard)
   ───────────────────────────────────────────── */

let timerSeconds = 25 * 60;
let timerInterval = null;
let isTimerRunning = false;

function toggleTimer() {
  const btn = $('#timer-start-btn');
  if (isTimerRunning) {
    clearInterval(timerInterval);
    isTimerRunning = false;
    if (btn) btn.textContent = 'Start';
  } else {
    isTimerRunning = true;
    if (btn) btn.textContent = 'Pause';
    timerInterval = setInterval(() => {
      timerSeconds--;
      updateTimerDisplay();
      if (timerSeconds <= 0) {
        clearInterval(timerInterval);
        isTimerRunning = false;
        if (btn) btn.textContent = 'Start';
        timerSeconds = 25 * 60;
        updateTimerDisplay();
        STATE.coins += 5;
        updateCoinDisplay();
        saveState();
        playSound('achievement');
        triggerConfetti();
        showToast('Focus Session Complete! You earned +5 coins!', '🎉');
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  isTimerRunning = false;
  timerSeconds = 25 * 60;
  updateTimerDisplay();
  const btn = $('#timer-start-btn');
  if (btn) btn.textContent = 'Start';
}

function updateTimerDisplay() {
  const display = $('#timer-display');
  if (!display) return;
  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;
  display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function renderExamScores() {
  const container = $('#exam-scores-list');
  if (!container) return;
  if (!examScores || examScores.length === 0) {
    container.innerHTML = '<span style="color: var(--text-secondary); font-style: italic;">No mock scores logged yet.</span>';
    return;
  }
  container.innerHTML = examScores.map(s => `
    <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-secondary); padding: 6px 10px; border-radius: 6px;">
      <span style="font-weight: 600;">${s.testName}</span>
      <span style="color: var(--accent); font-weight: 700;">${s.score} pts <small style="color: var(--text-secondary);">(${s.accuracy}%)</small></span>
    </div>
  `).join('');
}

function renderWishlistItems() {
  const container = $('#wishlist-items-list');
  if (!container) return;
  if (!wishlistItems || wishlistItems.length === 0) {
    container.innerHTML = '<span style="color: var(--text-secondary); font-style: italic;">No wishlist items added yet.</span>';
    return;
  }
  container.innerHTML = wishlistItems.map(w => {
    const pct = Math.min(100, Math.round((STATE.coins / w.targetAmount) * 100));
    return `
      <div style="background: var(--bg-secondary); padding: 8px; border-radius: 8px;">
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
          <span style="font-weight: 600;">${w.title}</span>
          <span>🪙 ${STATE.coins}/${w.targetAmount} (${pct}%)</span>
        </div>
        <div style="width: 100%; height: 6px; background: rgba(0,0,0,0.1); border-radius: 3px; overflow: hidden;">
          <div style="width: ${pct}%; height: 100%; background: linear-gradient(90deg, #f59e0b, #ef4444);"></div>
        </div>
      </div>
    `;
  }).join('');
}

async function fetchLeaderboard() {
  const container = $('#leaderboard-list');
  if (!container) return;
  try {
    const data = await apiGet('/api/leaderboard');
    if (data.leaderboard && data.leaderboard.length > 0) {
      container.innerHTML = data.leaderboard.map((u, i) => `
        <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-secondary); padding: 8px 12px; border-radius: 8px;">
          <span><strong>#${i + 1}</strong> ${u.displayName || u.username}</span>
          <span style="font-weight: 700; color: #f59e0b;">🪙 ${u.coins || 0}</span>
        </div>
      `).join('');
    } else {
      container.innerHTML = '<span style="color: var(--text-secondary); font-style: italic;">Leaderboard updating...</span>';
    }
  } catch (e) {
    container.innerHTML = '<span style="color: var(--text-secondary); font-style: italic;">Leaderboard unavailable offline</span>';
  }
}

function toggleNotifications() {
  if (!('Notification' in window)) {
    showToast('Browser notifications are not supported by your browser.', '⚠️');
    return;
  }

  if (Notification.permission === 'granted') {
    new Notification('HabitFlow 📊', {
      body: 'Notifications are active! We will remind you to keep up your daily habits. 🔥',
      icon: '/manifest.json'
    });
    showToast('Notifications are active!', '🔔');
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification('HabitFlow 📊', {
          body: 'Notifications enabled! Keep up your awesome habit streak! 🔥'
        });
        showToast('Notifications enabled!', '🔔');
      }
    });
  } else {
    showToast('Notification permissions were blocked in browser settings.', '⚠️');
  }
}

let selectedReflectionMood = '😊';

function getCurrentWeekKey() {
  const today = new Date();
  return `${today.getFullYear()}_M${today.getMonth()}_W${Math.floor(today.getDate() / 7)}`;
}

function dismissReflectionModal() {
  localStorage.setItem('last_reflection_week', getCurrentWeekKey());
  closeModal('reflection-modal-overlay');
}

function openReflectionModal() {
  openModal('reflection-modal-overlay');
}

function saveReflection() {
  const moodSel = $('#mood-selector');
  const mood = moodSel?.dataset?.selectedMood || '😊';
  const status = $('#reflection-task-status')?.value || 'most';
  const notesText = $('#reflection-notes')?.value || '';

  // Award 10 coins for completing weekly reflection!
  STATE.coins += 10;
  updateCoinDisplay();
  saveState();
  playSound('achievement');
  triggerConfetti();

  dismissReflectionModal();
  showToast(`Reflection saved! You earned +10 coins!`, '🌟');
}

/* ------ Inline Motto Editor helpers ------ */

function toggleInlineMottoEdit(show) {
  const viewMode = $('#motto-view-mode');
  const editMode = $('#motto-edit-mode');
  const editBtn  = $('#edit-motto-btn');

  if (show) {
    const mottoInput = $('#inline-motto-input');
    const rulesInput = $('#inline-rules-input');
    if (mottoInput) mottoInput.value = STATE.motto || '';
    if (rulesInput) rulesInput.value = (STATE.rules || []).join('\n');
    if (viewMode) viewMode.style.display = 'none';
    if (editMode) editMode.style.display = 'flex';
    if (editBtn) editBtn.style.display = 'none';
  } else {
    if (viewMode) viewMode.style.display = 'flex';
    if (editMode) editMode.style.display = 'none';
    if (editBtn) editBtn.style.display = 'inline-block';
  }
}

function saveInlineMotto() {
  const mottoInput = $('#inline-motto-input');
  const rulesInput = $('#inline-rules-input');
  if (mottoInput) STATE.motto = mottoInput.value.trim();
  if (rulesInput) {
    STATE.rules = rulesInput.value.split('\n').map(r => r.trim()).filter(Boolean);
  }
  saveState();
  updateMottoBanner();
  toggleInlineMottoEdit(false);
  showToast('Motto & Rules saved successfully!', '🦇');
}

/* ------ Habit Modal helpers ------ */

function openHabitModal(editIndex) {
  const title = $('#habit-modal-title');
  const nameInput = $('#habit-name-input');
  const goalInput = $('#habit-goal-input');
  const diffSel   = $('#difficulty-selector');

  if (typeof editIndex === 'number' && habits[editIndex]) {
    // Editing
    const h = habits[editIndex];
    if (title) title.textContent = 'Edit Habit';
    if (nameInput) nameInput.value = h.name;
    if (goalInput) goalInput.value = h.goal;
    setDifficulty(diffSel, h.difficulty);
  } else {
    // Adding
    if (title) title.textContent = 'Add New Habit';
    if (nameInput) nameInput.value = '';
    if (goalInput) goalInput.value = 25;
    setDifficulty(diffSel, 'easy');
  }

  openModal('habit-modal-overlay');
}

function setDifficulty(container, diff) {
  if (!container) return;
  container.querySelectorAll('[data-difficulty]').forEach(el => {
    el.classList.toggle('selected', el.dataset.difficulty === diff);
  });
}

function getSelectedDifficulty() {
  const sel = document.querySelector('#difficulty-selector [data-difficulty].selected');
  return sel ? sel.dataset.difficulty : 'easy';
}

function saveHabitFromModal() {
  const name = ($('#habit-name-input')?.value || '').trim();
  const goal = parseInt($('#habit-goal-input')?.value) || 25;
  const diff = getSelectedDifficulty();

  if (!name) {
    showToast('Please enter a habit name.', '⚠️');
    return;
  }

  if (editingHabitIndex !== null && habits[editingHabitIndex]) {
    // Update existing
    habits[editingHabitIndex].name = name;
    habits[editingHabitIndex].goal = goal;
    habits[editingHabitIndex].difficulty = diff;
  } else {
    // Add new
    habits.push({
      id: generateId(),
      name,
      goal,
      difficulty: diff,
      checks: {},
    });
  }

  editingHabitIndex = null;
  closeModal('habit-modal-overlay');
  showToast('Habit saved successfully!', '✨');
  saveState();
  refreshAll();
}

function saveRewardFromModal() {
  const name  = ($('#reward-name-input')?.value || '').trim();
  const cost  = parseInt($('#reward-cost-input')?.value) || 10;
  const emoji = ($('#reward-emoji-input')?.value || '').trim() || '🎁';

  if (!name) {
    showToast('Please enter a reward name.', '⚠️');
    return;
  }

  addReward(name, cost, emoji);
  closeModal('reward-modal-overlay');

  // Clear inputs
  const nameInput = $('#reward-name-input');
  const costInput = $('#reward-cost-input');
  const emojiInput = $('#reward-emoji-input');
  if (nameInput) nameInput.value = '';
  if (costInput) costInput.value = 50;
  if (emojiInput) emojiInput.value = '';
}

/* ------ Month/Year change ------ */

async function onMonthYearChange() {
  await apiPost('/api/save', {
    month: STATE.currentMonth,
    year: STATE.currentYear,
    habits,
    notes,
    settings: { coins: STATE.coins, darkMode: STATE.darkMode, soundEnabled: STATE.soundEnabled, achievements },
    rewards,
  });

  const monthSel = $('#month-select');
  const yearSel = $('#year-select');
  if (monthSel) STATE.currentMonth = parseInt(monthSel.value);
  if (yearSel) STATE.currentYear = parseInt(yearSel.value);

  updateMonthDisplay();

  try {
    const data = await apiGet(`/api/data?month=${STATE.currentMonth}&year=${STATE.currentYear}`);
    if (data.habits && Array.isArray(data.habits) && data.habits.length > 0) {
      habits = data.habits;
    } else {
      // New month or brand new user
      if (data.settings && data.settings.hasAnyData) {
        // Carry over existing habits from memory but reset daily checks
        habits = habits.map((h) => ({
          id: h.id || generateId(),
          name: h.name,
          goal: h.goal,
          difficulty: h.difficulty,
          checks: {},
        }));
      } else {
        // Brand new user: clean slate so they can type everything themselves
        habits = [];
      }
    }
    notes = data.notes || {};
  } catch (err) {
    // Keep current memory state or clear
    notes = {};
  }

  STATE.activeWeekTab = 0;
  refreshAll();
}

function refreshAll() {
  buildGrid();
  buildMobileTodayChecklist();
  buildWeekTabs();
  drawAllCharts();
  updateProgressTable();
  updateTopHabits();
  updateDailyStats();
  calculateStreaks();
  updateStreaksDisplay();
  checkAchievements();
  updateAchievementsDisplay();
  updateRewardShop();
  updateCoinDisplay();
  buildHeatmap();
  calculatePrediction();
  updateSummaryStatBar();
}

const MOTIVATIONAL_QUOTES = [
  '"Consistency is what transforms average into excellence."',
  '"Every dog has a day. Work until yours arrives!"',
  '"Small daily improvements over time lead to stunning results."',
  '"Discipline is choosing between what you want now and what you want most."',
  '"Don\'t stop until you\'re proud."'
];

function updateSummaryStatBar() {
  const todayProgressEl = $('#summary-today-progress');
  const currentStreakEl = $('#summary-current-streak');
  const completionPctEl = $('#summary-completion-pct');
  const quoteEl = $('#summary-daily-quote');

  const todayIndex = new Date().getDate() - 1;
  let doneToday = 0;
  let totalHabits = habits ? habits.length : 0;

  if (habits) {
    habits.forEach(h => {
      if (h.checks && h.checks[todayIndex]) doneToday++;
    });
  }

  if (todayProgressEl) todayProgressEl.textContent = `${doneToday} / ${totalHabits} Done`;

  let maxStreak = 0;
  if (typeof calculateStreaks === 'function') {
    const streaksData = calculateStreaks();
    if (Array.isArray(streaksData)) {
      streaksData.forEach(s => {
        if (s.currentStreak > maxStreak) maxStreak = s.currentStreak;
      });
    }
  }
  if (currentStreakEl) currentStreakEl.textContent = `${maxStreak} Days`;

  let totalPossible = 0;
  let totalChecked = 0;
  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  if (habits) {
    habits.forEach(h => {
      totalPossible += daysInMonth;
      if (h.checks) {
        Object.keys(h.checks).forEach(k => {
          if (h.checks[k]) totalChecked++;
        });
      }
    });
  }
  const overallPct = totalPossible > 0 ? Math.round((totalChecked / totalPossible) * 100) : 0;
  if (completionPctEl) completionPctEl.textContent = `${overallPct}%`;

  if (quoteEl) {
    const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
    quoteEl.textContent = MOTIVATIONAL_QUOTES[dayOfYear % MOTIVATIONAL_QUOTES.length];
  }
}

/* ─────────────────────────────────────────────
   RIKO & REX (3D AVATAR & REAL METRICS ENGINE)
   ───────────────────────────────────────────── */

let currentCharacter = 'riko';

function initRikoAssistant() {
  const closeBtn    = $('#riko-close-btn');
  const speechCard  = $('#riko-speech-card');
  const roastBtn    = $('#riko-btn-roast');
  const adviceBtn   = $('#riko-btn-advice');
  const nyxBtn      = $('#riko-btn-nyx');
  const charSelect  = $('#char-voice-select');

  init3DAvatarCanvas();

  if (charSelect) {
    charSelect.addEventListener('change', (e) => {
      currentCharacter = e.target.value;
      const titleEl = $('#riko-char-title');
      if (titleEl) {
        titleEl.textContent = currentCharacter === 'rex' ? '⚔️ REX ANALYTICS' : '⚡ RIKO ANALYTICS';
      }
      generateSmartStatus();
    });
  }

  if (closeBtn && speechCard) {
    closeBtn.addEventListener('click', () => {
      speechCard.style.display = 'none';
    });
  }

  if (roastBtn)  roastBtn.addEventListener('click', generateSmartStatus);
  if (adviceBtn) adviceBtn.addEventListener('click', generateGrokInsight);
  if (nyxBtn)    nyxBtn.addEventListener('click', generateNyxCheck);

  generateSmartStatus();
}

function setRikoDialogue(msg) {
  const el = $('#riko-dialogue-text');
  if (!el) return;
  el.style.opacity = '0.4';
  setTimeout(() => {
    el.textContent = msg;
    el.style.opacity = '1';
  }, 120);
}

function generateSmartStatus() {
  const todayIndex = new Date().getDate() - 1;
  let doneToday = 0;
  let total = habits ? habits.length : 0;

  if (habits) {
    habits.forEach(h => {
      if (h.checks && h.checks[todayIndex]) doneToday++;
    });
  }
  const pct = total > 0 ? Math.round((doneToday / total) * 100) : 0;

  if (currentCharacter === 'rex') {
    setRikoDialogue(`⚔️ Tactical Metrics: ${doneToday}/${total} habits completed today (${pct}%). Current Habit Coins: ${STATE.coins || 0} 🪙.`);
  } else {
    setRikoDialogue(`📈 Daily Progress: You have completed ${doneToday} of ${total} planned habits today (${pct}% completion). Keep up your momentum!`);
  }
}

function generateGrokInsight() {
  let avgAccuracy = 0;
  if (STATE.examScores && STATE.examScores.length > 0) {
    const sum = STATE.examScores.reduce((acc, curr) => acc + (Number(curr.accuracy) || 0), 0);
    avgAccuracy = Math.round(sum / STATE.examScores.length);
  }

  const daysInMonth = getDaysInMonth(STATE.currentMonth, STATE.currentYear);
  let totalChecked = 0;
  let totalPossible = (habits ? habits.length : 1) * daysInMonth;

  if (habits) {
    habits.forEach(h => {
      if (h.checks) {
        Object.keys(h.checks).forEach(k => { if (h.checks[k]) totalChecked++; });
      }
    });
  }
  const monthlyPct = totalPossible > 0 ? Math.round((totalChecked / totalPossible) * 100) : 0;

  if (avgAccuracy > 0) {
    setRikoDialogue(`🧠 SSC Exam Focus: Your average SSC Mock accuracy is currently ${avgAccuracy}%. Overall habit adherence is ${monthlyPct}%. Consistency in morning revision is key!`);
  } else {
    setRikoDialogue(`🧠 Monthly Analytics: Overall habit adherence is currently at ${monthlyPct}%. Log your SSC mock scores in the Exam section to track your accuracy trends!`);
  }
}

function generateNyxCheck() {
  const b = STATE.medals?.bronze || 0;
  const s = STATE.medals?.silver || 0;
  const g = STATE.medals?.gold || 0;
  const coins = STATE.coins || 0;

  let nextReward = "FuelX Pro";
  let reqMedals = 10;
  let reqCoins = 500;

  if (STATE.rewards && STATE.rewards.length > 0) {
    const unpurchased = STATE.rewards.find(r => !r.unlocked);
    if (unpurchased) {
      nextReward = unpurchased.name;
      reqCoins = unpurchased.cost || 500;
      reqMedals = unpurchased.reqMedals || 10;
    }
  }

  setRikoDialogue(`🏍️ Nyx Roadmap: ${nextReward} requires ${reqMedals} Medals and ${reqCoins} Coins. You currently have 🥉 ${b} Bronze Medals and ${coins} Coins.`);
}

function setRikoDialogue(msg) {
  const el = $('#riko-dialogue-text');
  if (!el) return;
  el.style.opacity = '0.4';
  setTimeout(() => {
    el.textContent = msg;
    el.style.opacity = '1';
    speakRikoWithLipSync(msg);
  }, 120);
}

let isTalking = false;
let talkTimer = null;

function playRexRadioEffect() {
  if (!STATE.soundEnabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    // 1. High frequency squelch blip (radio link click)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
    
    // 2. White noise static blast (0.15 seconds)
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    filter.Q.value = 1.8;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.04, ctx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start();
  } catch (_) {}
}

function speakRikoWithLipSync(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  // Clean emojis out for speech synthesis
  const cleanText = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');
  const utterance = new SpeechSynthesisUtterance(cleanText);

  if (currentCharacter === 'rex') {
    playRexRadioEffect();
    utterance.pitch = 0.65; // Deep voice
    utterance.rate = 0.95;
  } else {
    utterance.pitch = 1.25;
    utterance.rate = 1.1;
  }

  utterance.onstart = () => { isTalking = true; };
  utterance.onend = () => { isTalking = false; };
  utterance.onerror = () => { isTalking = false; };

  window.speechSynthesis.speak(utterance);
}

/* Interactive 3D WebGL Avatar Canvas with Mouse Tracking & Lip Sync */
function init3DAvatarCanvas() {
  const canvas = document.getElementById('riko-vrm-canvas');
  if (!canvas) return;

  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let mouseX = 0;
    let mouseY = 0;

    window.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      mouseX = (e.clientX - cx) / (window.innerWidth / 2);
      mouseY = (e.clientY - cy) / (window.innerHeight / 2);
    });

    let angle = 0;
    let mouthMelt = 0;

    function renderFrame() {
      const W = canvas.width = 220;
      const H = canvas.height = 320;
      ctx.clearRect(0, 0, W, H);

      angle += 0.03;
      const headTiltX = mouseX * 25;
      const headTiltY = mouseY * 20;
      const centerY = H / 2 + Math.sin(angle) * 6 + headTiltY;
      const centerX = W / 2 + headTiltX;

      // Glow backdrop
      const grad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, 95);
      grad.addColorStop(0, currentCharacter === 'rex' ? 'rgba(99, 102, 241, 0.4)' : 'rgba(6, 182, 212, 0.4)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 95, 0, Math.PI * 2);
      ctx.fill();

      // Holographic Body & Head Structure
      ctx.save();
      ctx.translate(centerX, centerY);

      // Head Rotation towards Mouse
      ctx.rotate(mouseX * 0.2);

      // Body Shoulders
      ctx.strokeStyle = currentCharacter === 'rex' ? 'rgba(129, 140, 248, 0.5)' : 'rgba(34, 211, 238, 0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-50, 70);
      ctx.quadraticCurveTo(0, 40, 50, 70);
      ctx.stroke();

      // Head Shape
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = currentCharacter === 'rex' ? '#818cf8' : '#22d3ee';
      ctx.lineWidth = 3;
      ctx.shadowColor = currentCharacter === 'rex' ? '#6366f1' : '#06b6d4';
      ctx.shadowBlur = 18;

      ctx.beginPath();
      ctx.arc(0, -10, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Animated Eyes (tracking mouse)
      const eyeOffsetX = mouseX * 6;
      const eyeOffsetY = mouseY * 4;

      ctx.fillStyle = currentCharacter === 'rex' ? '#a5b4fc' : '#67e8f9';
      // Left Eye
      ctx.beginPath();
      ctx.arc(-16 + eyeOffsetX, -16 + eyeOffsetY, 7, 0, Math.PI * 2);
      ctx.fill();

      // Right Eye
      ctx.beginPath();
      ctx.arc(16 + eyeOffsetX, -16 + eyeOffsetY, 7, 0, Math.PI * 2);
      ctx.fill();

      // Eye Pupils
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(-16 + eyeOffsetX + mouseX * 2, -16 + eyeOffsetY + mouseY * 2, 3, 0, Math.PI * 2);
      ctx.arc(16 + eyeOffsetX + mouseX * 2, -16 + eyeOffsetY + mouseY * 2, 3, 0, Math.PI * 2);
      ctx.fill();

      // Animated Mouth (Lip Sync when talking!)
      if (isTalking) {
        mouthMelt += 0.25;
        const mouthOpen = Math.abs(Math.sin(mouthMelt)) * 12 + 4;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.ellipse(0, 12, 8, mouthOpen / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = currentCharacter === 'rex' ? '#a5b4fc' : '#67e8f9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 10, 8, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }

      ctx.restore();

      requestAnimationFrame(renderFrame);
    }
    renderFrame();
  } catch (e) {
    console.log('3D Canvas Init Error:', e);
  }
}

/* ─────────────────────────────────────────────
   OWNER-ONLY MASTER STUDY & REVISION COMMAND CENTER
   (Zero plan data lives client-side; server enforces owner email)
   ───────────────────────────────────────────── */

const MP_STATE = {
  plan: null,
  progress: {
    dailyChecks: {},
    phaseChecks: {},
    srChecks: {},
    mockLogs: [],
    mistakes: [],
    mistakeNotes: ''
  },
  activeTab: 'daily',
  selectedDate: getLocalDateKey(new Date()),
  collapsed: false,
  notesDirty: false,
  notesStatus: 'Synced ✓',
  notesTimer: null,
  phaseFilter: 'all',
  phaseSearch: '',
  mistakeSubject: 'ALL',
  mistakeSearch: '',
  mistakeUnreviewedOnly: false,
  mockPrefill: null,
  liveTickTimer: null,
};

function getLocalDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function shiftDateKey(dateKey, deltaDays) {
  const dt = parseLocalDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function daysUntilDate(isoDate) {
  const today = parseLocalDateKey(getLocalDateKey(new Date()));
  const target = parseLocalDateKey(isoDate);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function formatReadableDateKey(dateKey) {
  const dt = parseLocalDateKey(dateKey);
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatMinutesLeft(mins) {
  if (mins <= 0) return 'wrapping up';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

function formatHours(h) {
  return Number.isInteger(h) ? `${h}.0h` : `${h.toFixed(1)}h`;
}

async function initMasterPlan() {
  const container = document.getElementById('master-plan-section');
  if (!container || !STATE.isMasterPlanOwner) return;

  try {
    MP_STATE.collapsed = localStorage.getItem('mp_collapsed') === '1';
  } catch (_) {}

  await fetchMasterPlanData();
  if (!MP_STATE.plan) return;

  const mobileNav = document.getElementById('mobile-nav-bar');
  if (mobileNav && !mobileNav.querySelector('[data-section="masterplan"]')) {
    const btn = document.createElement('button');
    btn.className = 'mobile-nav-btn';
    btn.dataset.section = 'masterplan';
    btn.textContent = '🎯 Command';
    const firstBtn = mobileNav.querySelector('[data-section="all"]');
    if (firstBtn && firstBtn.nextSibling) {
      mobileNav.insertBefore(btn, firstBtn.nextSibling);
    } else {
      mobileNav.appendChild(btn);
    }
  }

  container.style.display = 'block';
  renderMasterPlan();

  if (MP_STATE.liveTickTimer) clearInterval(MP_STATE.liveTickTimer);
  MP_STATE.liveTickTimer = setInterval(() => {
    if (document.visibilityState === 'visible' && !MP_STATE.collapsed && MP_STATE.activeTab === 'daily') {
      const ae = document.activeElement;
      if (!ae || (ae.tagName !== 'INPUT' && ae.tagName !== 'TEXTAREA' && ae.tagName !== 'SELECT')) {
        renderMasterPlan();
      }
    }
  }, 60000);

  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushMasterPlanNotes();
    } else if (document.visibilityState === 'visible' && STATE.isMasterPlanOwner) {
      fetchMasterPlanData().then(() => {
        if (MP_STATE.plan) renderMasterPlan();
      });
    }
  });
  window.addEventListener('pagehide', () => {
    flushMasterPlanNotes();
  });
}

async function fetchMasterPlanData() {
  try {
    const res = await fetch(getApiUrl('/api/master-plan'), {
      headers: getAuthHeaders(),
      cache: 'no-store'
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (!data || !data.plan) return false;
    MP_STATE.plan = data.plan;
    const p = data.progress || {};
    MP_STATE.progress = {
      dailyChecks: p.dailyChecks || {},
      phaseChecks: p.phaseChecks || {},
      srChecks: p.srChecks || {},
      mockLogs: Array.isArray(p.mockLogs) ? p.mockLogs : [],
      mistakes: Array.isArray(p.mistakes) ? p.mistakes : [],
      mistakeNotes: MP_STATE.notesDirty ? MP_STATE.progress.mistakeNotes : (p.mistakeNotes || ''),
      updatedAt: p.updatedAt || null
    };
    return true;
  } catch (err) {
    console.error('Master plan fetch failed:', err);
    return false;
  }
}

function getPhaseCounts(phase) {
  let total = 0;
  let done = 0;
  const checks = MP_STATE.progress.phaseChecks || {};
  phase.groups.forEach(g => {
    g.items.forEach(item => {
      total++;
      if (checks[item.id]) done++;
    });
  });
  return { done, total };
}

function getAllPhaseCounts() {
  let done = 0;
  let total = 0;
  (MP_STATE.plan?.phases || []).forEach(p => {
    const c = getPhaseCounts(p);
    done += c.done;
    total += c.total;
  });
  return { done, total };
}

function getDailyCounts(dateKey) {
  const routine = MP_STATE.plan?.dailyRoutine || [];
  const total = routine.length;
  const dayMap = (MP_STATE.progress.dailyChecks && MP_STATE.progress.dailyChecks[dateKey]) || {};
  let done = 0;
  let studyHoursDone = 0;
  let studyHoursTotal = 0;
  let studyBlocksDone = 0;

  routine.forEach(item => {
    const hrs = Number(item.studyHours) || 0;
    studyHoursTotal += hrs;
    if (dayMap[item.id]) {
      done++;
      studyHoursDone += hrs;
      if (hrs > 0) studyBlocksDone++;
    }
  });
  return { done, total, studyHoursDone, studyHoursTotal, studyBlocksDone };
}

function getStudyStreak() {
  const todayKey = getLocalDateKey(new Date());
  let streak = 0;
  let cursor = todayKey;

  // If today hasn't started yet, start counting from yesterday so streak isn't broken at 8 AM
  if (getDailyCounts(cursor).studyBlocksDone === 0) {
    cursor = shiftDateKey(cursor, -1);
  }
  for (let i = 0; i < 365; i++) {
    if (getDailyCounts(cursor).studyBlocksDone > 0) {
      streak++;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

function getCurrentLiveBlock() {
  const routine = MP_STATE.plan?.dailyRoutine || [];
  const now = new Date();
  const minsNow = now.getHours() * 60 + now.getMinutes();
  for (const item of routine) {
    if (typeof item.startMin === 'number' && typeof item.endMin === 'number') {
      if (minsNow >= item.startMin && minsNow < item.endMin) {
        return { item, minsLeft: item.endMin - minsNow, isLive: true };
      }
    }
  }
  // Fallback: next upcoming block
  const upcoming = routine.find(item => typeof item.startMin === 'number' && item.startMin > minsNow);
  if (upcoming) {
    return { item: upcoming, minsLeft: upcoming.startMin - minsNow, isLive: false };
  }
  return null;
}

function getMockStats() {
  const logs = MP_STATE.progress.mockLogs || [];
  if (!logs.length) return { count: 0, avgScore: null, bestPct: null, avgAcc: null };
  let sumPct = 0;
  let bestPct = 0;
  let sumAcc = 0;
  logs.forEach(l => {
    const pct = l.maxScore ? (Number(l.score) / Number(l.maxScore)) * 100 : 0;
    sumPct += pct;
    if (pct > bestPct) bestPct = pct;
    sumAcc += Number(l.accuracy) || 0;
  });
  return {
    count: logs.length,
    avgScore: Math.round(sumPct / logs.length),
    bestPct: Math.round(bestPct),
    avgAcc: Math.round(sumAcc / logs.length)
  };
}

function findPhaseItemForDate(dateKey) {
  for (const phase of (MP_STATE.plan?.phases || [])) {
    for (const group of phase.groups) {
      for (const item of group.items) {
        if (item.isoDate === dateKey) {
          return { phase, item, exact: true };
        }
      }
    }
  }
  for (const phase of (MP_STATE.plan?.phases || [])) {
    for (const group of phase.groups) {
      for (const item of group.items) {
        if (item.startDate && item.endDate && dateKey >= item.startDate && dateKey <= item.endDate) {
          return { phase, item, exact: false };
        }
      }
    }
  }
  return null;
}

function getSpacedRepetitionQueue(dateKey) {
  const intervals = [
    { days: 3, tag: 'Day 3 Recall', hint: '10m recall without peeking' },
    { days: 7, tag: 'Day 7 MCQ', hint: '50–100 MCQs / review' },
    { days: 30, tag: 'Day 30 Scan', hint: 'Cumulative scan & Mistake Notebook' }
  ];
  const queue = [];
  intervals.forEach(iv => {
    const pastDate = shiftDateKey(dateKey, -iv.days);
    const matched = findPhaseItemForDate(pastDate);
    if (matched && matched.exact) {
      queue.push({
        srKey: `d${iv.days}_${matched.item.id}`,
        tag: iv.tag,
        hint: iv.hint,
        fromDate: matched.item.date,
        summary: [matched.item.col1, matched.item.col2].filter(Boolean).join(' • ')
      });
    }
  });
  return queue;
}

async function toggleMasterDailyItem(dateKey, itemId) {
  const todayKey = getLocalDateKey(new Date());
  if (dateKey > todayKey) {
    showToast(`🔒 Unlocks at 12:00 AM on ${formatReadableDateKey(dateKey)}`, '⏰');
    playSound('uncheck');
    return;
  }

  if (!MP_STATE.progress.dailyChecks[dateKey]) {
    MP_STATE.progress.dailyChecks[dateKey] = {};
  }
  const prev = !!MP_STATE.progress.dailyChecks[dateKey][itemId];
  const next = !prev;
  MP_STATE.progress.dailyChecks[dateKey][itemId] = next;
  playSound(next ? 'check' : 'uncheck');
  renderMasterPlan();

  try {
    const res = await fetch(getApiUrl('/api/master-plan/toggle-daily'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ dateKey, itemId, checked: next })
    });
    if (!res.ok) throw new Error('Save failed');
  } catch (err) {
    MP_STATE.progress.dailyChecks[dateKey][itemId] = prev;
    renderMasterPlan();
    showToast('Could not sync check — please check your connection.', '⚠️');
  }
}

async function toggleMasterPhaseItem(itemId) {
  const prev = !!(MP_STATE.progress.phaseChecks && MP_STATE.progress.phaseChecks[itemId]);
  const next = !prev;
  if (!MP_STATE.progress.phaseChecks) MP_STATE.progress.phaseChecks = {};
  MP_STATE.progress.phaseChecks[itemId] = next;
  playSound(next ? 'check' : 'uncheck');
  renderMasterPlan();

  try {
    const res = await fetch(getApiUrl('/api/master-plan/toggle-phase'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ itemId, checked: next })
    });
    if (!res.ok) throw new Error('Save failed');
  } catch (err) {
    MP_STATE.progress.phaseChecks[itemId] = prev;
    renderMasterPlan();
    showToast('Could not sync milestone — please check your connection.', '⚠️');
  }
}

async function toggleMasterSrItem(dateKey, srKey) {
  if (!MP_STATE.progress.srChecks) MP_STATE.progress.srChecks = {};
  if (!MP_STATE.progress.srChecks[dateKey]) MP_STATE.progress.srChecks[dateKey] = {};
  const prev = !!MP_STATE.progress.srChecks[dateKey][srKey];
  const next = !prev;
  MP_STATE.progress.srChecks[dateKey][srKey] = next;
  playSound(next ? 'check' : 'uncheck');
  renderMasterPlan();

  try {
    const res = await fetch(getApiUrl('/api/master-plan/toggle-sr'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ dateKey, srKey, checked: next })
    });
    if (!res.ok) throw new Error('Save failed');
  } catch (err) {
    MP_STATE.progress.srChecks[dateKey][srKey] = prev;
    renderMasterPlan();
    showToast('Could not sync revision item.', '⚠️');
  }
}

async function addMasterMockLog(payload) {
  try {
    const res = await fetch(getApiUrl('/api/master-plan/mock/add'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed');
    const data = await res.json();
    if (data.entry) {
      MP_STATE.progress.mockLogs.unshift(data.entry);
      MP_STATE.mockPrefill = null;
      playSound('achievement');
      showToast('Mock score logged & synced!', '📈');
      renderMasterPlan();
    }
  } catch (err) {
    showToast('Could not save mock score.', '⚠️');
  }
}

async function deleteMasterMockLog(id) {
  const prev = [...MP_STATE.progress.mockLogs];
  MP_STATE.progress.mockLogs = prev.filter(m => m.id !== id);
  renderMasterPlan();
  try {
    const res = await fetch(getApiUrl('/api/master-plan/mock/delete'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id })
    });
    if (!res.ok) throw new Error('Failed');
  } catch (err) {
    MP_STATE.progress.mockLogs = prev;
    renderMasterPlan();
    showToast('Could not delete mock log.', '⚠️');
  }
}

async function addMasterMistake(payload) {
  try {
    const res = await fetch(getApiUrl('/api/master-plan/mistake/add'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed');
    const data = await res.json();
    if (data.entry) {
      MP_STATE.progress.mistakes.unshift(data.entry);
      playSound('check');
      showToast('Mistake card saved!', '📓');
      renderMasterPlan();
    }
  } catch (err) {
    showToast('Could not save mistake card.', '⚠️');
  }
}

async function toggleMasterMistake(id) {
  const target = MP_STATE.progress.mistakes.find(m => m.id === id);
  if (!target) return;
  const prev = !!target.reviewed;
  const next = !prev;
  target.reviewed = next;
  playSound(next ? 'check' : 'uncheck');
  renderMasterPlan();
  try {
    const res = await fetch(getApiUrl('/api/master-plan/mistake/toggle'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id, reviewed: next })
    });
    if (!res.ok) throw new Error('Failed');
  } catch (err) {
    target.reviewed = prev;
    renderMasterPlan();
    showToast('Could not update mistake status.', '⚠️');
  }
}

async function deleteMasterMistake(id) {
  const prev = [...MP_STATE.progress.mistakes];
  MP_STATE.progress.mistakes = prev.filter(m => m.id !== id);
  renderMasterPlan();
  try {
    const res = await fetch(getApiUrl('/api/master-plan/mistake/delete'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id })
    });
    if (!res.ok) throw new Error('Failed');
  } catch (err) {
    MP_STATE.progress.mistakes = prev;
    renderMasterPlan();
    showToast('Could not delete mistake card.', '⚠️');
  }
}

function scheduleMasterPlanNotesSave(value) {
  MP_STATE.progress.mistakeNotes = value;
  MP_STATE.notesDirty = true;
  MP_STATE.notesStatus = 'Saving...';
  const statusEl = document.getElementById('mp-sync-status');
  if (statusEl) {
    statusEl.textContent = MP_STATE.notesStatus;
    statusEl.style.color = '#fbbf24';
  }
  clearTimeout(MP_STATE.notesTimer);
  MP_STATE.notesTimer = setTimeout(() => flushMasterPlanNotes(), 900);
}

async function flushMasterPlanNotes() {
  if (!MP_STATE.notesDirty || !STATE.isMasterPlanOwner) return;
  clearTimeout(MP_STATE.notesTimer);
  const textToSave = MP_STATE.progress.mistakeNotes || '';
  try {
    const res = await fetch(getApiUrl('/api/master-plan/notes'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ mistakeNotes: textToSave })
    });
    if (!res.ok) throw new Error('Save failed');
    MP_STATE.notesDirty = false;
    MP_STATE.notesStatus = 'Synced to cloud ✓';
    const statusEl = document.getElementById('mp-sync-status');
    if (statusEl) {
      statusEl.textContent = MP_STATE.notesStatus;
      statusEl.style.color = '#34d399';
    }
  } catch (err) {
    MP_STATE.notesStatus = 'Save failed — tap Save Notes';
    const statusEl = document.getElementById('mp-sync-status');
    if (statusEl) {
      statusEl.textContent = MP_STATE.notesStatus;
      statusEl.style.color = '#f87171';
    }
  }
}

function renderMasterPlan() {
  const container = document.getElementById('master-plan-section');
  const plan = MP_STATE.plan;
  if (!container || !plan) return;

  const todayKey = getLocalDateKey(new Date());
  const selectedCounts = getDailyCounts(MP_STATE.selectedDate);
  const todayCounts = getDailyCounts(todayKey);
  const dailyPct = selectedCounts.total ? Math.round((selectedCounts.done / selectedCounts.total) * 100) : 0;
  const hrsPct = todayCounts.studyHoursTotal ? Math.round((todayCounts.studyHoursDone / todayCounts.studyHoursTotal) * 100) : 0;
  const allPhases = getAllPhaseCounts();
  const phasePct = allPhases.total ? Math.round((allPhases.done / allPhases.total) * 100) : 0;
  const streak = getStudyStreak();
  const mockStats = getMockStats();
  const unreviewedMistakes = (MP_STATE.progress.mistakes || []).filter(m => !m.reviewed).length;

  const liveInfo = getCurrentLiveBlock();
  let liveBannerHtml = '';
  if (liveInfo) {
    const todayDayMap = (MP_STATE.progress.dailyChecks && MP_STATE.progress.dailyChecks[todayKey]) || {};
    const liveDone = !!todayDayMap[liveInfo.item.id];
    const modeShift = todayKey >= '2027-01-25'
      ? (liveInfo.item.postJan25 || liveInfo.item.action)
      : (liveInfo.item.preJan23 || liveInfo.item.action);
    liveBannerHtml = `
      <div class="mp-live-banner">
        <div class="mp-live-left">
          <span class="mp-live-kicker">
            ${liveInfo.isLive ? '<span class="mp-live-dot"></span> LIVE NOW' : '⏭ UP NEXT'}
            • ${escapeHtml(liveInfo.item.time)} (${escapeHtml(formatMinutesLeft(liveInfo.minsLeft))})
          </span>
          <div class="mp-live-title">${escapeHtml(liveInfo.item.block)}</div>
          <div class="mp-live-meta">${escapeHtml(modeShift)}</div>
        </div>
        <button type="button" class="mp-live-action ${liveDone ? 'done' : ''}" id="mp-live-toggle-btn" data-live-id="${escapeHtml(liveInfo.item.id)}">
          ${liveDone ? '✓ Completed Today' : '✓ Mark Done Now'}
        </button>
      </div>
    `;
  }

  const milestoneChips = (plan.milestones || []).map(ms => {
    const diff = daysUntilDate(ms.date);
    const label = diff > 0 ? `${diff}d left` : diff === 0 ? 'TODAY' : `${Math.abs(diff)}d ago`;
    const urgent = diff >= 0 && diff <= 30;
    return `<span class="mp-ms-chip ${urgent ? 'urgent' : ''}">${escapeHtml(ms.label)}: <strong>${escapeHtml(ms.display)} (${escapeHtml(label)})</strong></span>`;
  }).join('');

  const phaseTabButtons = (plan.phases || []).map(p => {
    const c = getPhaseCounts(p);
    const emoji = p.id === 'phase1' ? '⚡' : p.id === 'phase2' ? '📚' : p.id === 'phase3' ? '🔥' : '🏁';
    return `<button type="button" class="mp-tab-btn ${MP_STATE.activeTab === p.id ? 'active' : ''}" data-mp-tab="${escapeHtml(p.id)}">${emoji} ${escapeHtml(p.shortTitle)} (${c.done}/${c.total})</button>`;
  }).join('');

  let bodyHtml = '';
  if (!MP_STATE.collapsed) {
    let tabContentHtml = '';
    if (MP_STATE.activeTab === 'daily') {
      tabContentHtml = renderMasterDailyTab(plan, selectedCounts, dailyPct, todayKey);
    } else if (MP_STATE.activeTab === 'revision') {
      tabContentHtml = renderMasterRevisionTab(plan);
    } else if (MP_STATE.activeTab === 'mocks') {
      tabContentHtml = renderMasterMocksTab(mockStats);
    } else if (MP_STATE.activeTab === 'mistakes') {
      tabContentHtml = renderMasterMistakesTab(plan);
    } else {
      const activePhase = (plan.phases || []).find(p => p.id === MP_STATE.activeTab);
      if (activePhase) tabContentHtml = renderMasterPhaseTab(activePhase, todayKey);
    }

    bodyHtml = `
      ${liveBannerHtml}
      <div class="mp-stats-strip">
        <div class="mp-stat-pill">
          <span class="mp-stat-label">Study Hours Today</span>
          <span class="mp-stat-value">${formatHours(todayCounts.studyHoursDone)} / ${formatHours(todayCounts.studyHoursTotal)}</span>
          <div class="mp-progress-track"><div class="mp-progress-fill" style="width:${hrsPct}%;"></div></div>
        </div>
        <div class="mp-stat-pill">
          <span class="mp-stat-label">Study Streak</span>
          <span class="mp-stat-value">🔥 ${streak} day${streak === 1 ? '' : 's'}</span>
          <span class="mp-stat-sub">${todayCounts.done}/${todayCounts.total} routine blocks today</span>
        </div>
        <div class="mp-stat-pill">
          <span class="mp-stat-label">8-Month Roadmap</span>
          <span class="mp-stat-value">${allPhases.done} / ${allPhases.total} (${phasePct}%)</span>
          <div class="mp-progress-track"><div class="mp-progress-fill" style="width:${phasePct}%;"></div></div>
        </div>
        <div class="mp-stat-pill">
          <span class="mp-stat-label">Mock Average</span>
          <span class="mp-stat-value">${mockStats.avgScore !== null ? `${mockStats.avgScore}%` : '--'}</span>
          <span class="mp-stat-sub">${mockStats.count} logged${mockStats.bestPct !== null ? ` • Best ${mockStats.bestPct}%` : ''}</span>
        </div>
      </div>
      <div class="mp-milestone-strip">${milestoneChips}</div>
      <div class="mp-tabs" role="tablist">
        <button type="button" class="mp-tab-btn ${MP_STATE.activeTab === 'daily' ? 'active' : ''}" data-mp-tab="daily">⏰ Daily</button>
        ${phaseTabButtons}
        <button type="button" class="mp-tab-btn ${MP_STATE.activeTab === 'mocks' ? 'active' : ''}" data-mp-tab="mocks">📝 Mocks (${mockStats.count})</button>
        <button type="button" class="mp-tab-btn ${MP_STATE.activeTab === 'mistakes' ? 'active' : ''}" data-mp-tab="mistakes">📓 Mistakes (${unreviewedMistakes})</button>
        <button type="button" class="mp-tab-btn ${MP_STATE.activeTab === 'revision' ? 'active' : ''}" data-mp-tab="revision">🔁 Rules</button>
      </div>
      <div class="mp-tab-body">${tabContentHtml}</div>
    `;
  }

  container.innerHTML = `
    <div class="mp-header">
      <div class="mp-title-wrap">
        <span class="mp-eyebrow">${escapeHtml(plan.eyebrow)}</span>
        <h2 class="mp-title">${escapeHtml(plan.title)}</h2>
        <p class="mp-subtitle">${escapeHtml(plan.subtitle)}</p>
      </div>
      <button type="button" class="mp-collapse-btn" id="mp-collapse-btn">${MP_STATE.collapsed ? '▸ Expand Command' : '▾ Collapse'}</button>
    </div>
    ${bodyHtml}
  `;

  bindMasterPlanEvents(container);
}

function renderMasterDailyTab(plan, dailyCounts, dailyPct, todayKey) {
  const dateKey = MP_STATE.selectedDate;
  const isFutureDate = dateKey > todayKey;
  const dateObj = parseLocalDateKey(dateKey);
  const weekday = dateObj.getDay();
  const weekdayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
  const rotationToday = (plan.weekdayRotation && plan.weekdayRotation[weekday]) || 'Review';
  const isPostJan25 = dateKey >= '2027-01-25';
  const isRestDay = dateKey === '2027-01-24';

  const modeBadge = isRestDay
    ? '<span class="mp-badge mp-badge-prelims">😴 Rest Day before Phase 2</span>'
    : isPostJan25
      ? '<span class="mp-badge mp-badge-prelims">📚 Phase 2+ Mode: Prelims + Big 3</span>'
      : '<span class="mp-badge mp-badge-si">⚡ Phase 1 Mode: SI Mains Priority</span>';

  // 14-day mini consistency heatmap strip ending today (or selected date if past)
  const stripBoxes = [];
  for (let offset = 13; offset >= 0; offset--) {
    const dk = shiftDateKey(todayKey, -offset);
    const c = getDailyCounts(dk);
    const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
    const lvl = pct === 0 ? '' : pct < 45 ? 'lvl-1' : pct < 85 ? 'lvl-2' : 'lvl-3';
    const dObj = parseLocalDateKey(dk);
    const wShort = dObj.toLocaleDateString('en-US', { weekday: 'narrow' });
    stripBoxes.push(`
      <button type="button" class="mp-day-box ${lvl} ${dk === dateKey ? 'selected' : ''}" data-mp-jump-date="${dk}" title="${escapeHtml(formatReadableDateKey(dk))}: ${c.done}/${c.total} (${pct}%)">
        <span>${escapeHtml(wShort)}</span>
        <span class="mp-day-num">${dObj.getDate()}</span>
      </button>
    `);
  }

  // Syllabus Target card for selected date
  const matched = findPhaseItemForDate(dateKey);
  let targetCardHtml = '';
  if (matched) {
    const tChecked = !!(MP_STATE.progress.phaseChecks && MP_STATE.progress.phaseChecks[matched.item.id]);
    targetCardHtml = `
      <div class="mp-today-target">
        <button type="button" class="mp-check-btn ${tChecked ? 'checked' : ''}" data-mp-phase-id="${escapeHtml(matched.item.id)}" role="checkbox" aria-checked="${tChecked}">${tChecked ? '✓' : ''}</button>
        <div class="mp-today-target-body">
          <div class="mp-today-target-label">📅 ${matched.exact ? 'Today\'s Syllabus Target' : 'Active Week Focus'} — ${escapeHtml(matched.item.date)}</div>
          <div class="mp-today-target-grid">
            <div><strong style="color:#fda4af;">Focus:</strong> ${escapeHtml(matched.item.col1)}</div>
            ${matched.item.col2 ? `<div><strong style="color:#6ee7b7;">Prelims / Big 3:</strong> ${escapeHtml(matched.item.col2)}</div>` : ''}
            ${matched.item.col3 ? `<div><strong style="color:#d8b4fe;">Special:</strong> ${escapeHtml(matched.item.col3)}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  // Auto Spaced-Repetition Queue (Day 3 / 7 / 30)
  const srQueue = getSpacedRepetitionQueue(dateKey);
  let srHtml = '';
  if (srQueue.length > 0) {
    const srDayMap = (MP_STATE.progress.srChecks && MP_STATE.progress.srChecks[dateKey]) || {};
    const srItems = srQueue.map(sr => {
      const checked = !!srDayMap[sr.srKey];
      return `
        <div class="mp-sr-item">
          <button type="button" class="mp-check-btn ${checked ? 'checked' : ''}" style="width:30px !important;height:30px !important;min-width:30px !important;font-size:14px;" data-mp-sr-key="${escapeHtml(sr.srKey)}" role="checkbox" aria-checked="${checked}">${checked ? '✓' : ''}</button>
          <div style="flex:1;min-width:0;">
            <span class="mp-sr-tag">${escapeHtml(sr.tag)}</span>
            <span class="mp-row-text" style="margin-left:6px;${checked ? 'text-decoration:line-through;opacity:0.65;' : ''}"><strong>${escapeHtml(sr.fromDate)}:</strong> ${escapeHtml(sr.summary)}</span>
            <div class="mp-row-alt">${escapeHtml(sr.hint)}</div>
          </div>
        </div>
      `;
    }).join('');
    srHtml = `
      <div class="mp-sr-box">
        <div class="mp-today-target-label" style="color:#d8b4fe;margin-bottom:6px;">🧠 Auto Spaced-Repetition Queue (Day 3 → 7 → 30)</div>
        ${srItems}
      </div>
    `;
  }

  const now = new Date();
  const minsNow = now.getHours() * 60 + now.getMinutes();
  const dayMap = (MP_STATE.progress.dailyChecks && MP_STATE.progress.dailyChecks[dateKey]) || {};
  const rowsHtml = (plan.dailyRoutine || []).map(item => {
    const isChecked = !!dayMap[item.id];
    const isLiveNow = dateKey === todayKey && typeof item.startMin === 'number' && minsNow >= item.startMin && minsNow < item.endMin;
    let actionHtml = escapeHtml(item.action);
    if (item.preJan23 && item.postJan25) {
      if (isRestDay) {
        actionHtml = '<strong>Rest completely today before Phase 2 starts tomorrow.</strong>';
      } else if (isPostJan25) {
        actionHtml = `<strong>Active now:</strong> ${escapeHtml(item.postJan25)}<span class="mp-row-alt">Before Jan 23: ${escapeHtml(item.preJan23)}</span>`;
      } else {
        actionHtml = `<strong>Active now:</strong> ${escapeHtml(item.preJan23)}<span class="mp-row-alt">Jan 25+ shift: ${escapeHtml(item.postJan25)}</span>`;
      }
    } else if (item.isRotation) {
      actionHtml = `<strong>${escapeHtml(weekdayName)} focus: ${escapeHtml(rotationToday)}</strong><span class="mp-row-alt">${escapeHtml(item.action)}</span>`;
    }
    return `
      <div class="mp-row ${isChecked ? 'mp-checked' : ''} ${isLiveNow ? 'mp-row-live' : ''} ${isFutureDate ? 'mp-row-locked' : ''}">
        <button type="button" class="mp-check-btn ${isChecked ? 'checked' : ''}" data-mp-daily-id="${escapeHtml(item.id)}" role="checkbox" aria-checked="${isChecked}" aria-label="Toggle ${escapeHtml(item.block)}">${isFutureDate ? '🔒' : isChecked ? '✓' : ''}</button>
        <div class="mp-row-content">
          <span class="mp-time-pill"><span class="mp-cat-dot mp-cat-${escapeHtml(item.category || 'study')}"></span>${escapeHtml(item.time)}</span>
          <span class="mp-row-title">
            ${escapeHtml(item.block)}
            ${item.studyHours > 0 ? `<span class="mp-inline-pill mp-pill-hrs">${formatHours(item.studyHours)}</span>` : ''}
            ${isLiveNow ? '<span class="mp-inline-pill mp-pill-live">NOW</span>' : ''}
          </span>
          <span class="mp-row-text">${actionHtml}</span>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="mp-date-bar">
      <div class="mp-date-nav">
        <button type="button" class="mp-nav-btn" id="mp-prev-day" aria-label="Previous day">◀</button>
        <span class="mp-date-display">${escapeHtml(formatReadableDateKey(dateKey))}</span>
        <button type="button" class="mp-nav-btn" id="mp-next-day" aria-label="Next day">▶</button>
        <button type="button" class="mp-nav-btn" id="mp-today-btn">Today</button>
        <input type="date" id="mp-date-input" value="${escapeHtml(dateKey)}" aria-label="Jump to date">
      </div>
      <div class="mp-context-badges">
        ${isFutureDate ? '<span class="mp-badge mp-pill-lock">🔒 Preview — unlocks 12 AM</span>' : modeBadge}
        <span class="mp-badge mp-badge-rotation">🛡️ ${escapeHtml(weekdayName)}: ${escapeHtml(rotationToday)}</span>
      </div>
    </div>
    <div class="mp-14day-wrap">
      <div class="mp-progress-header" style="margin-bottom:0;">
        <span>Last 14 Days Consistency</span>
        <span style="color:#94a3b8;font-size:11px;">Tap any day to inspect or log</span>
      </div>
      <div class="mp-14day-strip">${stripBoxes.join('')}</div>
    </div>
    ${targetCardHtml}
    ${srHtml}
    <div class="mp-progress-header">
      <span>Daily Routine (${formatHours(dailyCounts.studyHoursDone)} / ${formatHours(dailyCounts.studyHoursTotal)} study)</span>
      <span>${dailyCounts.done} / ${dailyCounts.total} ticked (${dailyPct}%)</span>
    </div>
    <div class="mp-progress-track"><div class="mp-progress-fill" style="width:${dailyPct}%;"></div></div>
    <div class="mp-list">${rowsHtml}</div>
  `;
}

function renderMasterPhaseTab(phase, todayKey) {
  const counts = getPhaseCounts(phase);
  const pct = counts.total ? Math.round((counts.done / counts.total) * 100) : 0;
  const cols = phase.columns || [];
  const isThreeCol = cols.length === 3;
  const checks = MP_STATE.progress.phaseChecks || {};
  const q = MP_STATE.phaseSearch.trim().toLowerCase();
  const filter = MP_STATE.phaseFilter;

  const headHtml = `
    <div class="mp-phase-grid-head ${isThreeCol ? 'cols-3' : ''}">
      <div>✓</div>
      <div>${escapeHtml(cols[0] || '')}</div>
      <div>${escapeHtml(cols[1] || '')}</div>
      <div>${escapeHtml(cols[2] || '')}</div>
      ${!isThreeCol ? `<div>${escapeHtml(cols[3] || '')}</div>` : ''}
    </div>
  `;

  let shownCount = 0;
  const groupsHtml = phase.groups.map(group => {
    const filtered = group.items.filter(item => {
      const done = !!checks[item.id];
      if (filter === 'pending' && done) return false;
      if (filter === 'done' && !done) return false;
      if (filter === 'review' && item.type !== 'review' && item.type !== 'exam' && !item.isMock) return false;
      if (q) {
        const hay = `${item.date} ${item.col1} ${item.col2 || ''} ${item.col3 || ''} ${group.label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (!filtered.length) return '';
    shownCount += filtered.length;

    const itemsHtml = filtered.map(item => {
      const checked = !!checks[item.id];
      const isActiveNow = item.startDate && item.endDate && todayKey >= item.startDate && todayKey <= item.endDate;
      const typeCls = item.type === 'review' ? 'mp-row-review' : item.type === 'exam' ? 'mp-row-exam' : item.type === 'sunday' ? 'mp-row-sunday' : '';
      return `
        <div class="mp-row ${typeCls} ${checked ? 'mp-checked' : ''} ${isActiveNow ? 'mp-row-active-week' : ''}">
          <button type="button" class="mp-check-btn ${checked ? 'checked' : ''}" data-mp-phase-id="${escapeHtml(item.id)}" role="checkbox" aria-checked="${checked}" aria-label="Toggle ${escapeHtml(item.date)}">${checked ? '✓' : ''}</button>
          <div class="mp-phase-cols ${isThreeCol ? 'cols-3' : ''}">
            <div class="mp-phase-date">
              ${escapeHtml(item.date)}
              ${isActiveNow ? '<span class="mp-inline-pill mp-pill-active">ACTIVE</span>' : ''}
            </div>
            <div class="mp-row-text ${item.spanAll ? 'mp-phase-col-span' : ''}">
              <span class="mp-col-label">${escapeHtml(cols[1] || '')}</span>
              ${escapeHtml(item.col1)}
              ${item.isMock ? `<div><button type="button" class="mp-mock-log-btn" data-mp-log-mock="${escapeHtml(item.mockLabel || item.date)}" data-mp-mock-date="${escapeHtml(item.startDate || todayKey)}">📝 Log Mock Score</button></div>` : ''}
            </div>
            ${!item.spanAll ? `
              <div class="mp-row-text">
                <span class="mp-col-label">${escapeHtml(cols[2] || '')}</span>
                ${escapeHtml(item.col2 || '')}
              </div>
              ${!isThreeCol ? `
                <div class="mp-row-text">
                  <span class="mp-col-label">${escapeHtml(cols[3] || '')}</span>
                  ${escapeHtml(item.col3 || '')}
                </div>
              ` : ''}
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
    return `<div class="mp-group-header">${escapeHtml(group.label)}</div><div class="mp-list" style="margin-top:0;">${itemsHtml}</div>`;
  }).join('');

  return `
    <div style="margin-bottom:10px;">
      <div class="mp-row-title" style="font-size:15px; margin-bottom:4px;">${escapeHtml(phase.title)}</div>
      <div class="mp-row-text">${escapeHtml(phase.subtitle)}</div>
    </div>
    <div class="mp-progress-header">
      <span>Phase Completion</span>
      <span>${counts.done} / ${counts.total} completed (${pct}%)</span>
    </div>
    <div class="mp-progress-track" style="margin-bottom:12px;"><div class="mp-progress-fill" style="width:${pct}%;"></div></div>
    <div class="mp-toolbar">
      <input type="text" id="mp-phase-search" class="mp-search-input" placeholder="Search topic, Act, mock, or week..." value="${escapeHtml(MP_STATE.phaseSearch)}">
      <button type="button" class="mp-filter-btn ${filter === 'all' ? 'active' : ''}" data-mp-filter="all">All</button>
      <button type="button" class="mp-filter-btn ${filter === 'pending' ? 'active' : ''}" data-mp-filter="pending">Pending</button>
      <button type="button" class="mp-filter-btn ${filter === 'done' ? 'active' : ''}" data-mp-filter="done">Done</button>
      <button type="button" class="mp-filter-btn ${filter === 'review' ? 'active' : ''}" data-mp-filter="review">Reviews & Mocks</button>
    </div>
    ${shownCount > 0 ? `${headHtml}${groupsHtml}` : '<div class="mp-empty-state">No roadmap items match your current filter/search.</div>'}
  `;
}

function buildMockSvgChart(logs) {
  if (!logs || logs.length < 2) {
    return '<div class="mp-empty-state">Log at least 2 mocks to visualize your score trend line.</div>';
  }
  const ordered = [...logs].reverse();
  const W = 560;
  const H = 150;
  const pad = { top: 18, right: 20, bottom: 26, left: 36 };
  const cw = W - pad.left - pad.right;
  const ch = H - pad.top - pad.bottom;

  const points = ordered.map((l, idx) => {
    const pct = l.maxScore ? clamp((Number(l.score) / Number(l.maxScore)) * 100, 0, 100) : 0;
    const x = pad.left + (cw / (ordered.length - 1)) * idx;
    const y = pad.top + ch * (1 - pct / 100);
    return { x, y, pct: Math.round(pct), label: (l.date || '').slice(5) };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)},${pad.top + ch} L${points[0].x.toFixed(1)},${pad.top + ch} Z`;
  const gridLines = [0, 25, 50, 75, 100].map(v => {
    const y = pad.top + ch * (1 - v / 100);
    return `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="rgba(148,163,184,0.18)" stroke-width="1"/>
            <text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#94a3b8">${v}%</text>`;
  }).join('');
  const dots = points.map(p => `
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#38bdf8" stroke="#0f172a" stroke-width="1.5"/>
    <text x="${p.x.toFixed(1)}" y="${Math.max(12, p.y - 8).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc">${p.pct}%</text>
    <text x="${p.x.toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="9.5" fill="#94a3b8">${escapeHtml(p.label)}</text>
  `).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" class="mp-svg-chart" role="img" aria-label="Mock test score trend chart">
      <defs>
        <linearGradient id="mpAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaPath}" fill="url(#mpAreaGrad)"/>
      <path d="${linePath}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linejoin="round"/>
      ${dots}
    </svg>
  `;
}

function renderMasterMocksTab(mockStats) {
  const prefill = MP_STATE.mockPrefill || {};
  const todayKey = getLocalDateKey(new Date());
  const logs = MP_STATE.progress.mockLogs || [];

  const listHtml = logs.length
    ? logs.map(m => {
        const pct = m.maxScore ? Math.round((Number(m.score) / Number(m.maxScore)) * 100) : 0;
        const badgeColor = pct >= 75 ? '#34d399' : pct >= 55 ? '#fbbf24' : '#f87171';
        return `
          <div class="mp-log-card">
            <div style="flex:1;min-width:0;">
              <div class="mp-row-title">${escapeHtml(m.title)} <span class="mp-inline-pill" style="background:rgba(255,255,255,0.08);color:${badgeColor};border:1px solid ${badgeColor};">${escapeHtml(m.score)}/${escapeHtml(m.maxScore)} (${pct}%)</span></div>
              <div class="mp-row-alt">📅 ${escapeHtml(m.date)} • Accuracy: ${escapeHtml(m.accuracy)}%</div>
              ${m.weakAreas ? `<div class="mp-row-text" style="margin-top:4px;"><strong style="color:#fda4af;">Weak areas:</strong> ${escapeHtml(m.weakAreas)}</div>` : ''}
            </div>
            <button type="button" class="mp-del-btn" data-mp-del-mock="${escapeHtml(m.id)}">🗑</button>
          </div>
        `;
      }).join('')
    : '<div class="mp-empty-state">No mock tests logged yet. Use the form above (or tap "Log Mock Score" inside Phase 1–4) to start tracking your score trend.</div>';

  return `
    <div class="mp-stats-strip" style="margin-bottom:12px;">
      <div class="mp-stat-pill"><span class="mp-stat-label">Mocks Logged</span><span class="mp-stat-value">${mockStats.count}</span></div>
      <div class="mp-stat-pill"><span class="mp-stat-label">Average Score</span><span class="mp-stat-value">${mockStats.avgScore !== null ? `${mockStats.avgScore}%` : '--'}</span></div>
      <div class="mp-stat-pill"><span class="mp-stat-label">Best Score</span><span class="mp-stat-value">${mockStats.bestPct !== null ? `${mockStats.bestPct}%` : '--'}</span></div>
      <div class="mp-stat-pill"><span class="mp-stat-label">Avg Accuracy</span><span class="mp-stat-value">${mockStats.avgAcc !== null ? `${mockStats.avgAcc}%` : '--'}</span></div>
    </div>
    <div class="mp-form-card">
      <div class="mp-row-title">➕ Log Mock Test Result</div>
      <div class="mp-form-grid">
        <div class="mp-field" style="grid-column: span 2;">
          <label for="mp-mock-title">Mock Name</label>
          <input type="text" id="mp-mock-title" placeholder="e.g. Mock Test 1" value="${escapeHtml(prefill.title || '')}">
        </div>
        <div class="mp-field">
          <label for="mp-mock-score">Score</label>
          <input type="number" id="mp-mock-score" step="0.25" min="0" placeholder="72">
        </div>
        <div class="mp-field">
          <label for="mp-mock-max">Out Of</label>
          <input type="number" id="mp-mock-max" min="1" value="100">
        </div>
        <div class="mp-field">
          <label for="mp-mock-acc">Accuracy %</label>
          <input type="number" id="mp-mock-acc" min="0" max="100" placeholder="80">
        </div>
        <div class="mp-field">
          <label for="mp-mock-date">Date</label>
          <input type="date" id="mp-mock-date" value="${escapeHtml(prefill.date || todayKey)}">
        </div>
      </div>
      <div class="mp-field">
        <label for="mp-mock-weak">Weak Areas / Action Items</label>
        <input type="text" id="mp-mock-weak" placeholder="e.g. Key sections, arithmetic speed, weak topics">
      </div>
      <div><button type="button" class="mp-save-btn" id="mp-add-mock-btn">📈 Save Mock Result</button></div>
    </div>
    <div class="mp-chart-box">
      <div class="mp-progress-header"><span>Score Trend (%)</span></div>
      ${buildMockSvgChart(logs)}
    </div>
    <div class="mp-list">${listHtml}</div>
  `;
}

function renderMasterMistakesTab(plan) {
  const subjects = plan.mistakeSubjects || ['General'];
  const all = MP_STATE.progress.mistakes || [];
  const q = MP_STATE.mistakeSearch.trim().toLowerCase();

  const filtered = all.filter(m => {
    if (MP_STATE.mistakeSubject !== 'ALL' && m.subject !== MP_STATE.mistakeSubject) return false;
    if (MP_STATE.mistakeUnreviewedOnly && m.reviewed) return false;
    if (q) {
      const hay = `${m.subject} ${m.topic} ${m.correction}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const subjectOpts = subjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  const filterOpts = `<option value="ALL">All Subjects</option>` + subjects.map(s => `<option value="${escapeHtml(s)}" ${MP_STATE.mistakeSubject === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('');

  const cardsHtml = filtered.length
    ? filtered.map(m => `
        <div class="mp-log-card ${m.reviewed ? 'reviewed' : ''}">
          <button type="button" class="mp-check-btn ${m.reviewed ? 'checked' : ''}" data-mp-toggle-mistake="${escapeHtml(m.id)}" role="checkbox" aria-checked="${!!m.reviewed}" title="Mark reviewed">${m.reviewed ? '✓' : ''}</button>
          <div style="flex:1;min-width:0;">
            <div class="mp-row-title" style="${m.reviewed ? 'text-decoration:line-through;' : ''}">${escapeHtml(m.topic)}</div>
            <div class="mp-row-alt"><span class="mp-sr-tag">${escapeHtml(m.subject)}</span> • ${escapeHtml(m.date || '')}</div>
            ${m.correction ? `<div class="mp-row-text" style="margin-top:5px;">${escapeHtml(m.correction)}</div>` : ''}
          </div>
          <button type="button" class="mp-del-btn" data-mp-del-mistake="${escapeHtml(m.id)}">🗑</button>
        </div>
      `).join('')
    : '<div class="mp-empty-state">No mistake cards match your filter yet. Add missed sections, dates, or Maths/grammar traps above!</div>';

  return `
    <div class="mp-form-card">
      <div class="mp-row-title">➕ Add Mistake Card</div>
      <div class="mp-form-grid">
        <div class="mp-field">
          <label for="mp-mistake-subject">Subject</label>
          <select id="mp-mistake-subject">${subjectOpts}</select>
        </div>
        <div class="mp-field">
          <label for="mp-mistake-topic">Topic / Section / Question</label>
          <input type="text" id="mp-mistake-topic" placeholder="e.g. Section, date, or formula trap">
        </div>
      </div>
      <div class="mp-field">
        <label for="mp-mistake-correction">What I Missed / Correct Fact</label>
        <textarea id="mp-mistake-correction" rows="2" placeholder="Write the exact correct rule, date, section penalty, or shortcut..."></textarea>
      </div>
      <div><button type="button" class="mp-save-btn" id="mp-add-mistake-btn">📓 Add to Mistake Notebook</button></div>
    </div>
    <div class="mp-toolbar">
      <input type="text" id="mp-mistake-search" class="mp-search-input" placeholder="Search mistake cards..." value="${escapeHtml(MP_STATE.mistakeSearch)}">
      <select id="mp-mistake-filter-subject" style="width:auto !important;padding:7px 10px !important;font-size:12px !important;border-radius:10px !important;">${filterOpts}</select>
      <button type="button" class="mp-filter-btn ${MP_STATE.mistakeUnreviewedOnly ? 'active' : ''}" id="mp-mistake-unrev-btn">${MP_STATE.mistakeUnreviewedOnly ? '✓ Unreviewed Only' : 'Unreviewed Only'}</button>
    </div>
    <div class="mp-list" style="margin-bottom:16px;">${cardsHtml}</div>
    <div class="mp-notes-wrap">
      <div class="mp-row-title" style="font-size:13.5px;">📝 Freeform Scratchpad (Auto-Synced)</div>
      <textarea id="mp-mistake-notes" placeholder="Quick rough notes, formulas, daily reminders...">${escapeHtml(MP_STATE.progress.mistakeNotes || '')}</textarea>
      <div class="mp-notes-footer">
        <span class="mp-sync-status" id="mp-sync-status">${escapeHtml(MP_STATE.notesStatus)}</span>
        <button type="button" class="mp-save-btn" id="mp-save-notes-btn">💾 Save Scratchpad</button>
      </div>
    </div>
  `;
}

function renderMasterRevisionTab(plan) {
  const cards = (plan.revisionLayers || []).map(r => `
    <div class="mp-revision-card">
      <div class="mp-row-title" style="font-size:14.5px;">${escapeHtml(r.layer)}</div>
      <span class="mp-revision-when">⏱ ${escapeHtml(r.when)}</span>
      <div class="mp-row-text">${escapeHtml(r.method)}</div>
    </div>
  `).join('');

  return `
    <div class="mp-strategy-box">
      <strong>Core Strategy:</strong> ${escapeHtml(plan.coreStrategy)}
    </div>
    <div class="mp-progress-header">
      <span>The 4-Layer Revision System (Non-Negotiable Rules)</span>
    </div>
    <div class="mp-revision-grid">${cards}</div>
  `;
}

function bindMasterPlanEvents(container) {
  const collapseBtn = container.querySelector('#mp-collapse-btn');
  if (collapseBtn) collapseBtn.addEventListener('click', () => {
    MP_STATE.collapsed = !MP_STATE.collapsed;
    try { localStorage.setItem('mp_collapsed', MP_STATE.collapsed ? '1' : '0'); } catch (_) {}
    renderMasterPlan();
  });

  const liveBtn = container.querySelector('#mp-live-toggle-btn');
  if (liveBtn) liveBtn.addEventListener('click', () => {
    toggleMasterDailyItem(getLocalDateKey(new Date()), liveBtn.dataset.liveId);
  });

  container.querySelectorAll('[data-mp-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      MP_STATE.activeTab = btn.dataset.mpTab;
      renderMasterPlan();
    });
  });

  container.querySelectorAll('[data-mp-jump-date]').forEach(btn => {
    btn.addEventListener('click', () => {
      MP_STATE.selectedDate = btn.dataset.mpJumpDate;
      renderMasterPlan();
    });
  });

  container.querySelectorAll('[data-mp-daily-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleMasterDailyItem(MP_STATE.selectedDate, btn.dataset.mpDailyId);
    });
  });

  container.querySelectorAll('[data-mp-phase-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleMasterPhaseItem(btn.dataset.mpPhaseId);
    });
  });

  container.querySelectorAll('[data-mp-sr-key]').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleMasterSrItem(MP_STATE.selectedDate, btn.dataset.mpSrKey);
    });
  });

  container.querySelectorAll('[data-mp-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      MP_STATE.phaseFilter = btn.dataset.mpFilter;
      renderMasterPlan();
    });
  });

  const phaseSearch = container.querySelector('#mp-phase-search');
  if (phaseSearch) phaseSearch.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    MP_STATE.phaseSearch = e.target.value;
    renderMasterPlan();
    const nextEl = container.querySelector('#mp-phase-search');
    if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
  });

  container.querySelectorAll('[data-mp-log-mock]').forEach(btn => {
    btn.addEventListener('click', () => {
      MP_STATE.mockPrefill = { title: btn.dataset.mpLogMock, date: btn.dataset.mpMockDate };
      MP_STATE.activeTab = 'mocks';
      renderMasterPlan();
    });
  });

  const prevBtn = container.querySelector('#mp-prev-day');
  if (prevBtn) prevBtn.addEventListener('click', () => {
    MP_STATE.selectedDate = shiftDateKey(MP_STATE.selectedDate, -1);
    renderMasterPlan();
  });

  const nextBtn = container.querySelector('#mp-next-day');
  if (nextBtn) nextBtn.addEventListener('click', () => {
    MP_STATE.selectedDate = shiftDateKey(MP_STATE.selectedDate, 1);
    renderMasterPlan();
  });

  const todayBtn = container.querySelector('#mp-today-btn');
  if (todayBtn) todayBtn.addEventListener('click', () => {
    MP_STATE.selectedDate = getLocalDateKey(new Date());
    renderMasterPlan();
  });

  const dateInput = container.querySelector('#mp-date-input');
  if (dateInput) dateInput.addEventListener('change', (e) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
      MP_STATE.selectedDate = e.target.value;
      renderMasterPlan();
    }
  });

  const addMockBtn = container.querySelector('#mp-add-mock-btn');
  if (addMockBtn) addMockBtn.addEventListener('click', () => {
    const title = (container.querySelector('#mp-mock-title')?.value || '').trim();
    const score = parseFloat(container.querySelector('#mp-mock-score')?.value || '0');
    const maxScore = parseFloat(container.querySelector('#mp-mock-max')?.value || '100');
    const accuracy = parseFloat(container.querySelector('#mp-mock-acc')?.value || '0');
    const date = container.querySelector('#mp-mock-date')?.value || getLocalDateKey(new Date());
    const weakAreas = (container.querySelector('#mp-mock-weak')?.value || '').trim();
    if (!title) {
      showToast('Please enter a mock test name.', '⚠️');
      return;
    }
    addMasterMockLog({ title, score, maxScore, accuracy, date, weakAreas });
  });

  container.querySelectorAll('[data-mp-del-mock]').forEach(btn => {
    btn.addEventListener('click', () => deleteMasterMockLog(btn.dataset.mpDelMock));
  });

  const addMistakeBtn = container.querySelector('#mp-add-mistake-btn');
  if (addMistakeBtn) addMistakeBtn.addEventListener('click', () => {
    const subject = container.querySelector('#mp-mistake-subject')?.value || 'General';
    const topic = (container.querySelector('#mp-mistake-topic')?.value || '').trim();
    const correction = (container.querySelector('#mp-mistake-correction')?.value || '').trim();
    if (!topic && !correction) {
      showToast('Enter a topic or correction first.', '⚠️');
      return;
    }
    addMasterMistake({ subject, topic, correction, date: getLocalDateKey(new Date()) });
  });

  container.querySelectorAll('[data-mp-toggle-mistake]').forEach(btn => {
    btn.addEventListener('click', () => toggleMasterMistake(btn.dataset.mpToggleMistake));
  });

  container.querySelectorAll('[data-mp-del-mistake]').forEach(btn => {
    btn.addEventListener('click', () => deleteMasterMistake(btn.dataset.mpDelMistake));
  });

  const mSearch = container.querySelector('#mp-mistake-search');
  if (mSearch) mSearch.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    MP_STATE.mistakeSearch = e.target.value;
    renderMasterPlan();
    const nextEl = container.querySelector('#mp-mistake-search');
    if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
  });

  const mFilterSub = container.querySelector('#mp-mistake-filter-subject');
  if (mFilterSub) mFilterSub.addEventListener('change', (e) => {
    MP_STATE.mistakeSubject = e.target.value;
    renderMasterPlan();
  });

  const mUnrev = container.querySelector('#mp-mistake-unrev-btn');
  if (mUnrev) mUnrev.addEventListener('click', () => {
    MP_STATE.mistakeUnreviewedOnly = !MP_STATE.mistakeUnreviewedOnly;
    renderMasterPlan();
  });

  const notesArea = container.querySelector('#mp-mistake-notes');
  if (notesArea) notesArea.addEventListener('input', (e) => {
    scheduleMasterPlanNotesSave(e.target.value);
  });

  const saveNotesBtn = container.querySelector('#mp-save-notes-btn');
  if (saveNotesBtn) saveNotesBtn.addEventListener('click', () => {
    if (notesArea) MP_STATE.progress.mistakeNotes = notesArea.value;
    MP_STATE.notesDirty = true;
    flushMasterPlanNotes();
  });
}

/* ─────────────────────────────────────────────
   END OF app.js
   ───────────────────────────────────────────── */
