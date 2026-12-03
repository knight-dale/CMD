const avatar = document.getElementById('profile-avatar-large');
const displayNameEl = document.getElementById('profile-display-name');
const emailEl = document.getElementById('profile-email');
const emailReadonlyEl = document.getElementById('profile-email-readonly');
const joinedEl = document.getElementById('profile-joined');
const form = document.getElementById('profile-form');
const nameInput = document.getElementById('profile-name');
const courseInput = document.getElementById('profile-course');
const yearInput = document.getElementById('profile-year');
const cancelBtn = document.getElementById('cancel-profile-btn');
const saveBtn = document.getElementById('save-profile-btn');

const statTotalPoints = document.getElementById('stat-total-points');
const statChallengePoints = document.getElementById('stat-challenge-points');
const statSubmissions = document.getElementById('stat-submissions');
const statRank = document.getElementById('stat-rank');
const pointsHistoryChart = document.getElementById('points-history-chart');
const pointsHistoryRange = document.getElementById('points-history-range');

let currentUser = null;
let originalName = '';
let originalCourse = '';
let originalYear = '';
let pointsHistoryRows = [];

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  if (type === 'success' || type === 'error') {
    container.querySelectorAll('.toast-msg.info').forEach((i) => i.remove());
  }
  const t = document.createElement('div');
  t.className = `toast-msg ${type}`;
  t.textContent = message;
  container.appendChild(t);
  void t.offsetWidth;
  t.classList.add('show');
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 220);
  }, 3000);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&', '<': '<', '>': '>', '"': '"', "'": "'" })[c]);
}

function formatDate(dateStr) {
  if (!dateStr) return 'Unknown';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

async function loadProfile() {
  if (!window.cmdSupabase) {
    showToast('Supabase client unconfigured', 'error');
    return;
  }

  const user = await window.cmdSupabase.getCurrentUser();
  if (!user) {
    window.location.href = 'auth.html';
    return;
  }

  currentUser = user;

  const meta = user.user_metadata || {};
  const rawName = meta.display_name || meta.full_name || meta.name || user.email.split('@')[0];
  const course = meta.course || '';
  const year = meta.year_of_study || '';
  const initial = rawName.charAt(0).toUpperCase();

  originalName = rawName;
  originalCourse = course;
  originalYear = year;

  if (avatar) avatar.textContent = initial;
  if (displayNameEl) displayNameEl.textContent = escapeHtml(rawName);
  if (emailEl) emailEl.textContent = escapeHtml(user.email);
  if (emailReadonlyEl) emailReadonlyEl.textContent = escapeHtml(user.email);
  if (joinedEl) joinedEl.textContent = formatDate(user.created_at);

  if (nameInput) nameInput.value = rawName;
  if (courseInput) courseInput.value = course;
  if (yearInput) yearInput.value = year;

  loadStats(user.email);
  loadPointsHistory(user.email);
}

async function loadStats(email) {
  if (!window.cmdSupabase) return;

  try {
    const leaderboard = await window.cmdSupabase.fetchLeaderboard();
    if (leaderboard) {
      const member = leaderboard.find(m => 
        (m.member_email || '').toLowerCase().trim() === email.toLowerCase().trim()
      );
      if (member) {
        if (statTotalPoints) statTotalPoints.textContent = Number(member.points) || 0;
        if (statChallengePoints) statChallengePoints.textContent = Number(member.current_points) || 0;
        if (statSubmissions) statSubmissions.textContent = Number(member.submission_count) || 0;

        const ranked = leaderboard
          .filter(m => (Number(m.current_points) || 0) > 0)
          .sort((a, b) => 
            (Number(b.current_points) || 0) - (Number(a.current_points) || 0) ||
            (Number(b.points) || 0) - (Number(a.points) || 0)
          );

        const rank = ranked.findIndex(m => 
          (m.member_email || '').toLowerCase().trim() === email.toLowerCase().trim()
        ) + 1;

        if (statRank) statRank.textContent = rank > 0 ? `#${rank}` : '--';
      }
    }
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function loadPointsHistory(email) {
  if (!pointsHistoryChart || !window.cmdSupabase?.fetchMemberChallengeSubmissions) return;

  pointsHistoryChart.innerHTML = '<p class="points-history-message">Loading your points history…</p>';
  const submissions = await window.cmdSupabase.fetchMemberChallengeSubmissions(email);
  if (submissions === null) {
    pointsHistoryChart.innerHTML = '<p class="points-history-message">Your points history could not be loaded.</p>';
    return;
  }

  pointsHistoryRows = submissions
    .map((submission) => ({
      date: new Date(submission.created_at),
      points: (Number(submission.points_awarded) || 0) +
        (Number(submission.early_bird_bonus) || 0),
    }))
    .filter((entry) => !Number.isNaN(entry.date.getTime()))
    .sort((a, b) => a.date - b.date);

  renderPointsHistory();
}

function renderPointsHistory() {
  if (!pointsHistoryChart) return;
  const validRows = pointsHistoryRows.filter((entry) => entry.points !== 0);
  if (validRows.length === 0) {
    pointsHistoryChart.innerHTML = '<p class="points-history-message">No scored challenge submissions yet.</p>';
    return;
  }

  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const selectedRange = pointsHistoryRange?.value || '30';
  let start;
  if (selectedRange === 'all') {
    const first = validRows[0].date;
    start = new Date(first.getFullYear(), first.getMonth(), first.getDate());
  } else {
    start = new Date(end);
    start.setDate(start.getDate() - Number(selectedRange) + 1);
  }

  const startKey = localDateKey(start);
  const endKey = localDateKey(end);
  let cumulative = 0;
  const dailyEarned = new Map();
  validRows.forEach((entry) => {
    const key = localDateKey(entry.date);
    if (key < startKey) cumulative += entry.points;
    else if (key <= endKey) dailyEarned.set(key, (dailyEarned.get(key) || 0) + entry.points);
  });

  const days = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const key = localDateKey(cursor);
    const earned = dailyEarned.get(key) || 0;
    cumulative += earned;
    days.push({ date: new Date(cursor), earned, total: cumulative });
    cursor.setDate(cursor.getDate() + 1);
  }

  const periodEarned = days.reduce((sum, day) => sum + day.earned, 0);
  const maxPoints = Math.max(...days.map((day) => day.total), 0);
  const step = Math.max(1, Math.ceil(maxPoints / 4));
  const axisMax = step * 4;
  const width = 760;
  const height = 280;
  const left = 58;
  const right = 18;
  const top = 18;
  const bottom = 42;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const xAt = (index) => left + (days.length < 2 ? 0 : index / (days.length - 1)) * plotWidth;
  const yAt = (value) => top + plotHeight - (value / axisMax) * plotHeight;
  const points = days.map((day, index) => `${xAt(index)},${yAt(day.total)}`).join(' ');
  const area = `${left},${top + plotHeight} ${points} ${xAt(days.length - 1)},${top + plotHeight}`;
  const yTicks = Array.from({ length: 5 }, (_, index) => {
    const value = step * index;
    const y = yAt(value);
    return `<g><line class="points-chart-gridline" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"/><text class="points-chart-axis-label" x="${left - 10}" y="${y + 4}" text-anchor="end">${value}</text></g>`;
  }).join('');
  const labelIndexes = [...new Set(Array.from({ length: Math.min(5, days.length) }, (_, index) =>
    Math.round(index * (days.length - 1) / Math.max(1, Math.min(5, days.length) - 1)),
  ))];
  const xTicks = labelIndexes.map((index) => {
    const date = days[index].date;
    const label = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
    return `<text class="points-chart-axis-label" x="${xAt(index)}" y="${height - 12}" text-anchor="middle">${label}</text>`;
  }).join('');
  const markers = days.map((day, index) => {
    if (!day.earned) return '';
    const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(day.date);
    return `<circle class="points-chart-marker" cx="${xAt(index)}" cy="${yAt(day.total)}" r="4"><title>${dateLabel}: +${day.earned} points (${day.total} cumulative)</title></circle>`;
  }).join('');

  pointsHistoryChart.innerHTML = `
    <p class="points-history-summary">+${periodEarned} points in this period <span>·</span> ${days[days.length - 1].total} cumulative points</p>
    <svg class="points-history-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Cumulative challenge points over time">
      ${yTicks}
      <polygon class="points-chart-area" points="${area}"/>
      <polyline class="points-chart-line" points="${points}"/>
      ${markers}
      ${xTicks}
    </svg>`;
}

if (pointsHistoryRange) {
  pointsHistoryRange.addEventListener('change', renderPointsHistory);
}

function hasChanges() {
  return nameInput.value !== originalName ||
         courseInput.value !== originalCourse ||
         yearInput.value !== originalYear;
}

function updateSaveButton() {
  if (saveBtn) {
    saveBtn.disabled = !hasChanges();
    saveBtn.style.opacity = hasChanges() ? '1' : '0.5';
  }
}

if (form) {
  [nameInput, courseInput, yearInput].forEach(input => {
    if (input) {
      input.addEventListener('input', updateSaveButton);
      input.addEventListener('change', updateSaveButton);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasChanges()) return;

    const newName = nameInput.value.trim();
    const newCourse = courseInput.value.trim();
    const newYear = yearInput.value;

    if (!newName) {
      showToast('Display name cannot be empty', 'error');
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    try {
      await window.cmdSupabase.updateUserProfile({
        display_name: newName,
        course: newCourse,
        year_of_study: newYear
      });

      originalName = newName;
      originalCourse = newCourse;
      originalYear = newYear;

      if (displayNameEl) displayNameEl.textContent = escapeHtml(newName);
      if (avatar) avatar.textContent = newName.charAt(0).toUpperCase();

      const navName = document.getElementById('user-nav-name');
      const dropdownName = document.getElementById('dropdown-name');
      if (navName) navName.textContent = newName;
      if (dropdownName) dropdownName.textContent = newName;

      showToast('Profile updated successfully', 'success');
    } catch (err) {
      console.error('Failed to update profile:', err);
      showToast(err.message || 'Failed to update profile', 'error');
    } finally {
      saveBtn.textContent = 'Save Changes';
      updateSaveButton();
    }
  });
}

if (cancelBtn) {
  cancelBtn.addEventListener('click', () => {
    if (nameInput) nameInput.value = originalName;
    if (courseInput) courseInput.value = originalCourse;
    if (yearInput) yearInput.value = originalYear;
    updateSaveButton();
  });
}

function initNavigation() {
  const hamburger = document.getElementById('nav-hamburger-btn');
  const mobilePane = document.getElementById('mobile-nav-pane');
  const mobileLinks = document.querySelectorAll('.mobile-link');

  if (hamburger && mobilePane) {
    hamburger.addEventListener('click', () => {
      mobilePane.classList.toggle('open');
    });

    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobilePane.classList.remove('open');
      });
    });
  }
}

async function initAuthState() {
  const unauthDiv = document.getElementById('auth-unauthenticated');
  const authDiv = document.getElementById('auth-authenticated');
  const toggleBtn = document.getElementById('user-profile-toggle');
  const dropdown = document.getElementById('profile-dropdown-menu');
  const navAvatar = document.getElementById('user-nav-avatar');
  const navName = document.getElementById('user-nav-name');
  const dropName = document.getElementById('dropdown-name');
  const dropEmail = document.getElementById('dropdown-email');
  const logoutBtn = document.getElementById('logout-button');
  const navAdminLink = document.getElementById('nav-admin-link');

  if (!window.cmdSupabase) return;

  const user = await window.cmdSupabase.getCurrentUser();

  if (user) {
    const meta = user.user_metadata || {};
    const rawName = meta.display_name || meta.full_name || meta.name || user.email.split('@')[0];
    const initial = rawName.charAt(0).toUpperCase();

    if (unauthDiv) unauthDiv.style.display = 'none';
    if (authDiv) authDiv.style.display = 'block';

    if (navAvatar) navAvatar.textContent = initial;
    if (navName) navName.textContent = rawName;
    if (dropName) dropName.textContent = rawName;
    if (dropEmail) dropEmail.textContent = user.email;

    if (navAdminLink) {
      const isAdm = await window.cmdSupabase.isAdmin();
      navAdminLink.style.display = isAdm ? 'flex' : 'none';
    }

    if (toggleBtn && dropdown) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('open');
      });

      document.addEventListener('click', (e) => {
        if (!authDiv.contains(e.target)) {
          dropdown.classList.remove('open');
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        await window.cmdSupabase.signOut();
        showToast('Signed out', 'info');
        setTimeout(() => location.reload(), 500);
      });
    }
  } else {
    if (unauthDiv) unauthDiv.style.display = 'block';
    if (authDiv) authDiv.style.display = 'none';
    window.location.href = 'auth.html';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.cmdSupabase && window.cmdSupabase.initSupabase) {
    window.cmdSupabase.initSupabase();
  }
  initNavigation();
  initAuthState();
  loadProfile();
  updateSaveButton();
});
