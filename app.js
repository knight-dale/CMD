const fallbackProjects = [
  {
    id: "p1",
    title: "Formula Student",
    category: "AUTOMOTIVE / 2025",
    description:
      "Our lightest, fastest single seater yet. Engineered from the chassis up.",
    tools: ["SolidWorks", "FEA Frame", "Carbon Fiber"],
    specs: ["Mass: 195 kg", "Torsional Rigidity: 2400 Nm/deg"],
    image_url: "",
    pdf_url: "#",
    stage: "testing",
  },
  {
    id: "p2",
    title: "Atlas robotic arm",
    category: "ROBOTICS / 2025",
    description:
      "Six degrees of freedom. Endless possibility. Precision motion, built from scratch.",
    tools: ["Fusion 360", "PETG 3D Print", "Kinematics"],
    specs: ["DOF: 6", "Payload: 2.5 kg"],
    image_url: "",
    pdf_url: "#",
    stage: "fabrication",
  },
  {
    id: "p3",
    title: "Off road, reimagined",
    category: "MOBILITY / 2024",
    description: "An all terrain rover designed to go where the road does not.",
    tools: ["Inventor", "ANSYS", "Rocker Bogie"],
    specs: ["Clearance: 140 mm", "Drive: 6x6 Brushless"],
    image_url: "",
    pdf_url: "#",
    stage: "cad",
  },
];

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  if (type === "success" || type === "error") {
    const infos = container.querySelectorAll(".toast-msg.info");
    infos.forEach((i) => i.remove());
  }
  const t = document.createElement("div");
  t.className = `toast-msg ${type}`;
  t.textContent = message;
  container.appendChild(t);
  void t.offsetWidth;
  t.classList.add("show");
  setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 220);
  }, 3000);
}

function initNavigation() {
  const hamburger = document.getElementById("nav-hamburger-btn");
  const mobilePane = document.getElementById("mobile-nav-pane");
  const mobileLinks = document.querySelectorAll(".mobile-link");

  if (hamburger && mobilePane) {
    hamburger.addEventListener("click", () => {
      mobilePane.classList.toggle("open");
    });

    mobileLinks.forEach((link) => {
      link.addEventListener("click", () => {
        mobilePane.classList.remove("open");
      });
    });
  }

  const nav = document.querySelector(".site-nav");
  if (nav) {
    let lastScrollY = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        const currentY = Math.max(0, window.scrollY);
        if (Math.abs(currentY - lastScrollY) < 6) return;
        const menuOpen = mobilePane && mobilePane.classList.contains("open");
        if (currentY > 80 && currentY > lastScrollY && !menuOpen) {
          nav.classList.add("hide");
        } else {
          nav.classList.remove("hide");
        }
        lastScrollY = currentY;
      },
      { passive: true },
    );
  }
}

async function initAuthState() {
  const unauthDiv = document.getElementById("auth-unauthenticated");
  const authDiv = document.getElementById("auth-authenticated");
  const toggleBtn = document.getElementById("user-profile-toggle");
  const dropdown = document.getElementById("profile-dropdown-menu");
  const navAvatar = document.getElementById("user-nav-avatar");
  const navName = document.getElementById("user-nav-name");
  const dropName = document.getElementById("dropdown-name");
  const dropEmail = document.getElementById("dropdown-email");
  const logoutBtn = document.getElementById("logout-button");
  const mobileAuthCta = document.getElementById("mobile-auth-cta");

  if (!window.cmdSupabase) return;

  const user = await window.cmdSupabase.getCurrentUser();

  if (user) {
    const meta = user.user_metadata || {};
    const rawName =
      meta.display_name ||
      meta.full_name ||
      meta.name ||
      user.email.split("@")[0];
    const initial = rawName.charAt(0).toUpperCase();

    if (unauthDiv) unauthDiv.style.display = "none";
    if (authDiv) authDiv.style.display = "block";

    if (navAvatar) navAvatar.textContent = initial;
    if (navName) navName.textContent = rawName;
    if (dropName) dropName.textContent = rawName;
    if (dropEmail) dropEmail.textContent = user.email;

    const navAdminLink = document.getElementById("nav-admin-link");
    if (navAdminLink) {
      const isAdm = await window.cmdSupabase.isAdmin();
      navAdminLink.style.display = isAdm ? "flex" : "none";
    }

    if (mobileAuthCta) {
      mobileAuthCta.textContent = `Profile (${rawName})`;
      mobileAuthCta.href = "#top";
    }

    if (toggleBtn && dropdown) {
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("open");
      });

      document.addEventListener("click", (e) => {
        if (!authDiv.contains(e.target)) {
          dropdown.classList.remove("open");
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await window.cmdSupabase.signOut();
        showToast("Signed out of member profile", "info");
        setTimeout(() => location.reload(), 500);
      });
    }

    if (window.cmdCurrentChallengeId) {
      checkUserSubmissionStatus(window.cmdCurrentChallengeId);
    }
  } else {
    if (unauthDiv) unauthDiv.style.display = "block";
    if (authDiv) authDiv.style.display = "none";
  }
}

let countdownTimer = null;

function hasDownloadedProblem1() {
  return localStorage.getItem("problem1_downloaded") === "true";
}

function setChallengeOpen(isOpen, hasBrief) {
  window.cmdChallengeOpen = isOpen;

  const dlBtn = document.getElementById("download-brief-btn");

  if (dlBtn) {
    const enabled = isOpen && hasBrief;
    dlBtn.classList.toggle("is-disabled", !enabled);
    dlBtn.setAttribute("aria-disabled", String(!enabled));
    dlBtn.tabIndex = enabled ? 0 : -1;
  }

  refreshSubmitButton();
}

let userSubmittedCurrentChallenge = false;

async function checkUserSubmissionStatus(challengeId) {
  if (!window.cmdSupabase || !challengeId) return;
  try {
    const user = await window.cmdSupabase.getCurrentUser();
    if (user && user.email) {
      userSubmittedCurrentChallenge =
        await window.cmdSupabase.hasUserSubmittedForChallenge(
          challengeId,
          user.email,
        );
    } else {
      userSubmittedCurrentChallenge = false;
    }
  } catch (err) {
    console.warn("Submission status check error:", err);
  }
  refreshSubmitButton();
}

function refreshSubmitButton() {
  const submitBtn = document.getElementById("submit-model-modal-btn");
  const navSubmitLink = document.getElementById("open-submit-modal-link");
  const note = document.getElementById("submit-lock-note");
  const submittedBanner = document.getElementById("challenge-submitted-banner");

  const isOpen = window.cmdChallengeOpen === true;
  const downloaded = hasDownloadedProblem1();

  if (userSubmittedCurrentChallenge) {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add("is-disabled");
      submitBtn.style.background = "#282C31";
      submitBtn.style.color = "#8A929B";
      submitBtn.style.border = "1px solid #3E444C";
      submitBtn.style.cursor = "not-allowed";
      submitBtn.innerHTML = "Submission Received &#10003;";
    }
    if (navSubmitLink) {
      navSubmitLink.disabled = true;
      navSubmitLink.style.opacity = "0.5";
      navSubmitLink.style.cursor = "not-allowed";
      navSubmitLink.innerHTML = "Challenge Submitted &#10003;";
    }
    if (submittedBanner) submittedBanner.style.display = "block";
    if (note) note.hidden = true;
    return;
  }

  if (submittedBanner) submittedBanner.style.display = "none";

  const canSubmit = isOpen && downloaded;

  if (submitBtn) {
    submitBtn.disabled = !canSubmit;
    submitBtn.classList.toggle("is-disabled", !canSubmit);
    submitBtn.style.background = "";
    submitBtn.style.color = "";
    submitBtn.style.border = "";
    submitBtn.style.cursor = canSubmit ? "pointer" : "not-allowed";
    submitBtn.innerHTML = "Submit Your Model &rarr;";
  }

  if (navSubmitLink) {
    navSubmitLink.disabled = false;
    navSubmitLink.style.opacity = "1";
    navSubmitLink.style.cursor = "pointer";
    navSubmitLink.innerHTML = "Submit Challenge Entry";
  }

  if (note) note.hidden = !(isOpen && !downloaded);
}

function startCountdown(targetDateString) {
  const targetTime = new Date(targetDateString).getTime();
  if (isNaN(targetTime)) return false;
  if (countdownTimer) clearInterval(countdownTimer);

  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(value).padStart(2, "0");
  };

  function update() {
    const diff = Math.max(0, targetTime - Date.now());
    set("cd-days", Math.floor(diff / 86400000));
    set("cd-hours", Math.floor((diff % 86400000) / 3600000));
    set("cd-mins", Math.floor((diff % 3600000) / 60000));
    set("cd-secs", Math.floor((diff % 60000) / 1000));
    return diff;
  }

  update();
  countdownTimer = setInterval(() => {
    if (update() > 0) return;
    clearInterval(countdownTimer);
    countdownTimer = null;
    showToast(
      "This challenge has ended. The answers are now in Past Challenges.",
      "info",
    );
    loadActiveChallenge();
  }, 1000);
  return true;
}

async function loadActiveChallenge() {
  let challenge = null;
  if (window.cmdSupabase) {
    challenge = await window.cmdSupabase.fetchCurrentChallenge();
  }

  const byId = (id) => document.getElementById(id);
  const weekLbl = byId("challenge-week-label");
  const badge = byId("challenge-status-badge");
  const titleEl = byId("challenge-title");
  const descEl = byId("challenge-desc");
  const moreInfo = byId("challenge-more-info");
  const countdown = byId("challenge-countdown");
  const emptyNote = byId("challenge-empty-note");
  const dlBtn = byId("download-brief-btn");

  if (!challenge) {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    window.cmdCurrentChallengeId = null;
    userSubmittedCurrentChallenge = false;
    if (weekLbl) weekLbl.textContent = "NO ACTIVE CHALLENGE";
    if (badge) badge.textContent = "NEXT CHALLENGE NOT YET UPLOADED";
    if (titleEl) titleEl.textContent = "Next Challenge Coming Soon";
    if (descEl) descEl.textContent = "";
    if (moreInfo) {
      moreInfo.open = false;
      moreInfo.hidden = true;
    }
    if (countdown) countdown.style.display = "none";
    if (emptyNote) emptyNote.style.display = "block";
    if (dlBtn) dlBtn.href = "#";
    if (typeof setPodiumChallenge === "function") setPodiumChallenge(null);
    setChallengeOpen(false, false);
    return;
  }

  const briefUrl = /^https?:\/\//i.test(challenge.brief_pdf_url || "")
    ? challenge.brief_pdf_url
    : "";

  if (weekLbl) weekLbl.textContent = `WEEK ${challenge.week_number} CHALLENGE`;
  if (badge) badge.textContent = "ACTIVE BRIEF";
  if (titleEl) titleEl.textContent = challenge.title;
  if (descEl) descEl.textContent = challenge.description || "";
  if (moreInfo) moreInfo.hidden = !challenge.description;
  if (emptyNote) emptyNote.style.display = "none";
  if (dlBtn) dlBtn.href = briefUrl || "#";
  if (typeof setPodiumChallenge === "function") setPodiumChallenge(challenge);

  const hasTimer = startCountdown(challenge.end_date);
  if (countdown) countdown.style.display = hasTimer ? "flex" : "none";

  window.cmdCurrentChallengeId = challenge.id;
  setChallengeOpen(true, Boolean(briefUrl));
  checkUserSubmissionStatus(challenge.id);
}

function escapeHtml(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&", "<": "<", ">": ">", '"': '"', "'": "'" })[c],
  );
}

function currentPts(item) {
  return Number(item.current_points) || 0;
}

function totalPts(item) {
  return Number(item.points) || 0;
}

function withRanks(ranked) {
  let prevPts = null;
  let prevTotalPts = null;
  let prevRank = 0;
  return ranked.map((item, i) => {
    const pts = Number(item.current_points) || 0;
    const total = totalPts(item);
    const rank = pts === prevPts && total === prevTotalPts ? prevRank : i + 1;
    prevPts = pts;
    prevTotalPts = total;
    prevRank = rank;
    return { ...item, rank };
  });
}

function rankByCurrentChallenge(list) {
  return list
    .slice()
    .sort(
      (a, b) =>
        currentPts(b) - currentPts(a) ||
        totalPts(b) - totalPts(a),
    );
}

async function renderHeroPodium(list) {
  const grid = document.getElementById("podium-grid");
  if (!grid) return;

  const label = document.getElementById("podium-challenge-label");
  if (label && window.cmdSupabase) {
    try {
      const ch = await window.cmdSupabase.fetchCurrentChallenge();
      label.textContent = ch
        ? `WEEK ${ch.week_number} \u00B7 ${ch.title}`
        : "No active challenge";
    } catch {
      /* keep default label */
    }
  }

  if (list === null) {
    grid.innerHTML =
      '<div class="podium-empty-note">Could not load the top 3.</div>';
    return;
  }

  const top = rankByCurrentChallenge(list)
    .filter((i) => currentPts(i) > 0)
    .slice(0, 3);

  if (top.length === 0) {
    grid.innerHTML = `
      <div class="podium-empty-note">
        <strong>The podium is empty.</strong>
        Be the first to submit a model this week and take the #1 spot.
      </div>`;
    return;
  }

  const slots = [
    { place: 2, cls: "p2" },
    { place: 1, cls: "p1" },
    { place: 3, cls: "p3" },
  ];

  grid.innerHTML = slots
    .map(({ place, cls }) => {
      const item = top[place - 1];
      if (!item) {
        return `
        <div class="podium-card ${cls} is-open">
          <span class="podium-place">${place}</span>
          <div class="podium-avatar">?</div>
          <div class="podium-name">Open spot</div>
          <div class="podium-pts"><span>\u2014</span></div>
        </div>`;
      }
      const name = item.display_name || "Member";
      return `
      <div class="podium-card ${cls}">
        <span class="podium-place">${place}</span>
        <div class="podium-avatar">${escapeHtml(name.charAt(0).toUpperCase())}</div>
        <div class="podium-name" title="${escapeHtml(name)}">${escapeHtml(name)}</div>
        <div class="podium-pts"><span>${currentPts(item)}</span> PTS</div>
      </div>`;
    })
    .join("");
}

function rankByCurrent(list) {
  return [...list].sort(
    (a, b) =>
      (Number(b.current_points) || 0) - (Number(a.current_points) || 0) ||
      (Number(b.points) || 0) - (Number(a.points) || 0),
  );
}

function setPodiumChallenge(challenge) {
  const week = document.getElementById("podium-week-label");
  const code = document.getElementById("podium-code-label");
  const sep = document.getElementById("podium-sep");
  const sub = document.getElementById("podium-sub-label");
  if (!week || !code || !sub) return;

  if (!challenge) {
    week.textContent = "NO ACTIVE CHALLENGE";
    code.textContent = "";
    if (sep) sep.hidden = true;
    sub.textContent = "The podium returns when the next challenge goes live.";
    return;
  }

  const parts = String(challenge.title || "").split(/\s+[-\u2013\u2014]\s+/);
  const head = parts.length > 1 ? parts.shift() : "";
  const rest = parts.join(" - ");

  week.textContent =
    challenge.week_number != null
      ? "WEEK " + String(challenge.week_number).padStart(2, "0")
      : "THIS WEEK";
  code.textContent = head;
  if (sep) sep.hidden = !head;
  sub.textContent = rest || String(challenge.title || "");
}

function renderPodium(ranked) {
  const grid = document.getElementById("podium-grid");
  if (!grid) return;

  if (ranked === null) {
    grid.innerHTML =
      '<div class="podium-empty-note"><strong>Podium unavailable</strong>Could not load standings. Please refresh.</div>';
    return;
  }

  const scorers = ranked.filter((r) => (Number(r.current_points) || 0) > 0);
  const top = withRanks(scorers).slice(0, 3);

  if (top.length === 0) {
    grid.innerHTML =
      '<div class="podium-empty-note"><strong>No scores yet</strong>Be the first on this week\'s podium.</div>';
    return;
  }

  const column = (i) => {
    const r = top[i];

    if (!r) {
      const place = i + 1;
      return `<div class="pod-col p${place} is-open">
        <div class="pod-avatar">?</div>
        <div class="pod-name">Open</div>
        <div class="pod-block"><span class="pod-rank">${String(place).padStart(2, "0")}</span><div class="pod-score"><b>--</b></div></div>
      </div>`;
    }

    const name = String(r.display_name || "Member").trim();
    const initial = escapeHtml(name.charAt(0).toUpperCase() || "?");
    const pts = Number(r.current_points) || 0;
    const tier = Math.min(
      top.findIndex((x) => (Number(x.current_points) || 0) === pts) + 1,
      3,
    );

    return `<div class="pod-col p${tier}">
      ${r.rank === 1 ? '<span class="pod-badge">1ST PLACE</span>' : ""}
      <div class="pod-avatar">${initial}</div>
      <div class="pod-name" title="${escapeHtml(name)}">${escapeHtml(name)}</div>
      <div class="pod-block">
        <span class="pod-rank">${String(r.rank).padStart(2, "0")}</span>
        <div class="pod-score"><b>${pts}</b><small>PTS</small></div>
      </div>
    </div>`;
  };

  grid.innerHTML = [1, 0, 2].map(column).join("");
}

async function loadLeaderboardTable() {
  const tbody = document.getElementById("leaderboard-table-rows");

  const list = window.cmdSupabase
    ? await window.cmdSupabase.fetchLeaderboard()
    : null;
  const ranked = list ? rankByCurrent(list) : null;
  renderPodium(ranked);

  if (!tbody) return;
  const msgRow = (text) =>
    `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--text-light-secondary);">${text}</td></tr>`;

  if (list === null) {
    tbody.innerHTML = msgRow("Could not load standings. Please refresh.");
    return;
  }
  if (list.length === 0) {
    tbody.innerHTML = msgRow(
      "No scores yet. Submit a model to take the first spot.",
    );
    return;
  }

  tbody.innerHTML = "";
  withRanks(ranked).forEach((item) => {
    const rankNum = item.rank;
    const rankClass =
      rankNum === 1
        ? "gold"
        : rankNum === 2
          ? "silver"
          : rankNum === 3
            ? "bronze"
            : "";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><span class="rank-text-pill ${rankClass}">${rankNum}</span></td>
      <td style="font-weight:700;">${escapeHtml(item.display_name)}</td>
      <td style="font-family:var(--font-mono);font-weight:700;color:#0B8A3E;">${Number(item.current_points) || 0} PTS</td>
      <td style="font-family:var(--font-mono);font-weight:700;">${Number(item.points) || 0} PTS</td>
      <td style="text-align:right;font-family:var(--font-mono);color:var(--text-light-secondary);">${item.submission_count || 0}</td>
    `;
    tbody.appendChild(tr);
  });
}

async function loadStreakDashboard() {
  const container = document.getElementById("streak-dashboard");
  if (!container) return;

  container.innerHTML = '<div style="text-align:center;padding:24px;color:var(--text-light-secondary);">Loading streak data...</div>';

  try {
    if (!window.cmdSupabase) return;

    const dashboard = await window.cmdSupabase.getMyStreakDashboard();
    const streakLeaderboard = await window.cmdSupabase.getStreakLeaderboard();

    renderStreakDashboard(dashboard);
    renderStreakLeaderboard(streakLeaderboard);
  } catch (err) {
    console.error('Failed to load streak data:', err);
    container.innerHTML = '<div style="text-align:center;padding:24px;color:var(--text-light-secondary);">Could not load streak data. Please sign in.</div>';
  }
}

function renderStreakDashboard(dashboard) {
  const container = document.getElementById("streak-dashboard");
  if (!container) return;

  if (!dashboard) {
    container.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:32px;color:var(--text-light-secondary);">
        <p style="font-weight:700;margin-bottom:8px;">Sign in to start a streak</p>
        <p>Your weekly streak tracks the challenges you submit. Your partner streak grows when both of you submit the same week.</p>
      </div>
    `;
    return;
  }

  const personalStreak = dashboard.personal_current_streak || 0;
  const personalBest = dashboard.personal_longest_streak || 0;
  const partnership = dashboard.partnership;

  let html = `
    <div class="streak-card">
      <div class="streak-card-title">Your Personal Streak</div>
      <div class="streak-value-row">
        <span class="streak-value">${personalStreak}</span>
        <span class="streak-best">Best: ${personalBest} weeks</span>
      </div>
    </div>
  `;

  if (partnership && partnership.status === 'active') {
    const partnerSubmitted = partnership.partner_submitted_this_week;
    const mySubmitted = partnership.my_submitted_this_week;

    html += `
      <div class="streak-card">
        <div class="streak-card-title">Partner Streak</div>
        <div class="streak-value-row">
          <span class="streak-value">${partnership.current_streak}</span>
          <span class="streak-best">Best: ${partnership.longest_streak} weeks</span>
        </div>
        <div class="streak-partner-info">
          <div class="streak-partner-name">With ${partnership.partner_name}</div>
          <div class="streak-progress">
            <div class="streak-progress-item">
              <div class="streak-progress-icon ${mySubmitted ? 'submitted' : 'pending'}">
                ${mySubmitted ? '<span style="font-size:12px;">✓</span>' : '<span style="font-size:12px;">○</span>'}
              </div>
              <span>${mySubmitted ? 'You submitted' : 'You still need to submit'}</span>
            </div>
            <div class="streak-progress-item">
              <div class="streak-progress-icon ${partnerSubmitted ? 'submitted' : 'pending'}">
                ${partnerSubmitted ? '<span style="font-size:12px;">✓</span>' : '<span style="font-size:12px;">○</span>'}
              </div>
              <span>${partnerSubmitted ? 'Partner submitted' : 'Partner still needs to submit'}</span>
            </div>
          </div>
          <div class="streak-actions">
            ${!mySubmitted && partnerSubmitted ? `
              <p class="streak-nudge-hint" style="color:var(--neon-green-dark, #0b8a3e);font-size:0.85rem;font-weight:600;margin:0 0 8px;">Your partner has already submitted. Complete yours to keep the shared streak going.</p>
            ` : ''}
            ${mySubmitted && !partnerSubmitted ? `
              <button class="streak-btn streak-btn-primary" onclick="nudgePartner('${escapeHtml(partnership.partner_name).replace(/'/g, "\\'")}')">
                Nudge ${escapeHtml(partnership.partner_name)}
              </button>
            ` : ''}
            <button class="streak-btn streak-btn-danger" onclick="leavePartner('${escapeHtml(partnership.partner_name).replace(/'/g, "\\'")}')">
              End Partnership
            </button>
          </div>
        </div>
      </div>
    `;
  } else if (partnership && partnership.status === 'pending') {
    if (partnership.is_invited_by_me) {
      html += `
        <div class="streak-card">
          <div class="streak-card-title">Invitation Sent</div>
          <p style="color:var(--text-light-secondary);margin-bottom:16px;">Invitation sent to ${escapeHtml(partnership.partner_name)}. They need to accept before your shared streak begins.</p>
          <div class="streak-actions">
            <button class="streak-btn streak-btn-danger" onclick="cancelStreakInvite('${escapeHtml(partnership.partner_name).replace(/'/g, "\\'")}')">
              Revoke Invitation
            </button>
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="streak-card">
          <div class="streak-card-title">Pending Invitation</div>
          <p style="color:var(--text-light-secondary);margin-bottom:16px;">${partnership.partner_name} invited you to build a weekly streak.</p>
          <div class="streak-actions">
            <button class="streak-btn streak-btn-primary" onclick="acceptStreakInvite('${partnership.id}')">Accept</button>
            <button class="streak-btn streak-btn-danger" onclick="declineStreakInvite('${partnership.id}')">Decline</button>
          </div>
        </div>
      `;
    }
  } else {
    html += `
      <div class="streak-card">
        <div class="streak-card-title">Choose your streak partner</div>
        <p style="color:var(--text-light-secondary);margin-bottom:16px;">Pick a CMD member. Your personal streak stays yours; the shared streak grows when both of you submit the weekly challenge.</p>
        <button class="streak-btn streak-btn-primary" onclick="showPartnerCandidates()">Choose Partner</button>
      </div>
    `;
  }

  const incomingInvites = dashboard.incoming_invites || dashboard.invites || [];
  if (incomingInvites.length > 0) {
    html += `
      <div class="streak-card" style="grid-column:1/-1;">
        <div class="streak-card-title">Partner Invitations</div>
        ${incomingInvites.map(inv => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--border-light);">
            <div>
              <div style="font-weight:700;">${escapeHtml(inv.from_name || 'CMD Member')}</div>
              <div style="font-size:0.85rem;color:var(--text-light-secondary);">Invited you to build a weekly streak</div>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="streak-btn streak-btn-primary" onclick="acceptStreakInvite('${inv.id}')">Accept</button>
              <button class="streak-btn streak-btn-danger" onclick="declineStreakInvite('${inv.id}')">Decline</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  container.innerHTML = `<div class="streak-dashboard">${html}</div>`;
}

async function showPartnerCandidates() {
  try {
    const candidates = await window.cmdSupabase.listStreakPartnerCandidates();
    
    if (!candidates || candidates.length === 0) {
      showToast('No available partners found. All members may already have partners.', 'info');
      return;
    }

    // Create modal
    const modalHtml = `
      <div id="partner-candidates-modal" class="modal-overlay" style="
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.6); z-index: 1000;
        display: flex; align-items: center; justify-content: center;
        padding: 24px;">
        <div class="modal-content" style="
          background: #fff; border-radius: 12px; max-width: 480px;
          width: 100%; max-height: 80vh; overflow-y: auto;">
          <div style="padding: 20px; border-bottom: 1px solid var(--border-light); display: flex; justify-content: space-between; align-items: center;">
            <h3 style="margin: 0; font-size: 1.1rem;">Choose your streak partner</h3>
            <button onclick="closePartnerCandidatesModal()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-light-secondary);">&times;</button>
          </div>
          <div style="padding: 16px 20px;">
            <p style="margin: 0 0 12px; color: var(--text-light-secondary); font-size: 0.9rem;">Select a member to invite as your streak partner. They'll need to accept before the shared streak begins.</p>
            <input
              type="search"
              id="partner-candidate-search"
              placeholder="Search members..."
              style="width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:12px;border:1px solid var(--border-light);border-radius:8px;font-size:0.9rem;"
            />
            <div id="partner-candidates-list" style="max-height: 360px; overflow-y: auto;">
              ${candidates.map(c => `
                <button data-candidate-name="${escapeHtml((c.display_name || '').toLowerCase())}" onclick="requestStreakPartner('${c.user_id}')" style="
                  width: 100%; text-align: left; padding: 12px 16px;
                  margin-bottom: 8px; border: 1px solid var(--border-light);
                  border-radius: 8px; background: #fff; cursor: pointer;
                  transition: all 0.2s;" onmouseover="this.style.background='#f5f5f5'" onmouseout="this.style.background='#fff'">
                  ${escapeHtml(c.display_name)}
                </button>
              `).join('')}
            </div>
            <p id="partner-candidates-empty" style="display:none;text-align:center;color:var(--text-light-secondary);font-size:0.9rem;padding:16px 0;margin:0;">
              No members match your search.
            </p>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    const modalEl = document.getElementById('partner-candidates-modal');
    const searchInput = document.getElementById('partner-candidate-search');
    const listEl = document.getElementById('partner-candidates-list');
    const emptyEl = document.getElementById('partner-candidates-empty');

    if (modalEl) {
      modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) closePartnerCandidatesModal();
      });
    }
    if (searchInput && listEl) {
      searchInput.focus();
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        let visibleCount = 0;
        listEl.querySelectorAll('button[data-candidate-name]').forEach((btn) => {
          const match = (btn.getAttribute('data-candidate-name') || '').includes(q);
          btn.style.display = match ? 'block' : 'none';
          if (match) visibleCount += 1;
        });
        if (emptyEl) emptyEl.style.display = visibleCount === 0 ? 'block' : 'none';
      });
    }
  } catch (err) {
    console.error('Failed to load partner candidates:', err);
    showToast('Could not load partner list. Please try again.', 'error');
  }
}

function closePartnerCandidatesModal() {
  const modal = document.getElementById('partner-candidates-modal');
  if (modal) modal.remove();
}

async function requestStreakPartner(partnerId) {
  try {
    await window.cmdSupabase.requestStreakPartner(partnerId);
    showToast('Streak partnership request sent!', 'success');
    closePartnerCandidatesModal();
    loadStreakDashboard();
  } catch (err) {
    console.error('Failed to request partner:', err);
    showToast('Could not send request. Please try again.', 'error');
  }
}

// Streak action functions
async function nudgePartner(partnerName) {
  try {
    await window.cmdSupabase.nudgeStreakPartner();
    showToast(`Nudged ${partnerName}!`, 'success');
    loadStreakDashboard();
  } catch (err) {
    console.error('Failed to nudge partner:', err);
    showToast('Could not send nudge. Please try again.', 'error');
  }
}

async function leavePartner(partnerName) {
  if (!confirm(`End streak partnership with ${partnerName}? Both of you will be free to pick a new partner.`)) return;
  try {
    await window.cmdSupabase.leaveStreakPartner();
    showToast('Partnership ended', 'success');
    loadStreakDashboard();
  } catch (err) {
    console.error('Failed to leave partner:', err);
    showToast('Could not end partnership. Please try again.', 'error');
  }
}

async function acceptStreakInvite(partnershipId) {
  try {
    await window.cmdSupabase.respondStreakPartnerInvite(partnershipId, true);
    showToast('Partnership accepted!', 'success');
    loadStreakDashboard();
  } catch (err) {
    console.error('Failed to accept invite:', err);
    showToast('Could not accept invitation. Please try again.', 'error');
  }
}

async function declineStreakInvite(partnershipId) {
  try {
    await window.cmdSupabase.respondStreakPartnerInvite(partnershipId, false);
    showToast('Invitation declined', 'success');
    loadStreakDashboard();
  } catch (err) {
    console.error('Failed to decline invite:', err);
    showToast('Could not decline invitation. Please try again.', 'error');
  }
}

async function cancelStreakInvite(partnerName) {
  if (!confirm(`Revoke your streak partner invitation to ${partnerName}?`)) return;
  try {
    await window.cmdSupabase.cancelStreakPartnerInvite();
    showToast('Invitation revoked', 'success');
    loadStreakDashboard();
  } catch (err) {
    console.error('Failed to revoke invite:', err);
    showToast('Could not revoke invitation. Please try again.', 'error');
  }
}

function renderStreakLeaderboard(leaderboard) {
  const container = document.getElementById("streak-leaderboard");
  if (!container) return;

  if (!leaderboard || leaderboard.length === 0) {
    container.innerHTML = `
      <div class="streak-empty">
        <p style="font-weight:700;margin-bottom:8px;">No partner streaks yet</p>
        <p>Invite a partner and submit together to appear here.</p>
      </div>
    `;
    return;
  }

  let html = '<div class="streak-leaderboard">';
  leaderboard.forEach((leader, index) => {
    const rank = index + 1;
    const currentStreak = leader.current_streak || 0;
    const longestStreak = leader.longest_streak || 0;
    const names = `${leader.partner_one_name} & ${leader.partner_two_name}`;

    html += `
      <div class="streak-leader-row">
        <div class="streak-leader-rank">#${rank}</div>
        <div class="streak-leader-names">${escapeHtml(names)}</div>
        <div class="streak-leader-stats">
          <span class="streak-leader-current">${currentStreak} 🔥</span>
          <span class="streak-note">Best: ${longestStreak}</span>
        </div>
      </div>
    `;
  });
  html += '</div>';
  container.innerHTML = html;
}

// Leaderboard tab switching
function initLeaderboardTabs() {
  const tabs = document.querySelectorAll('.leaderboard-tab');
  const contents = document.querySelectorAll('.leaderboard-tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', async () => {
      const targetTab = tab.dataset.tab;
      
      // Check auth for streaks tab
      if (targetTab === 'streaks') {
        const user = window.cmdSupabase ? await window.cmdSupabase.getCurrentUser() : null;
        if (!user) {
          // Show login prompt
          const loginModal = document.createElement('div');
          loginModal.className = 'modal-overlay';
          loginModal.style.cssText = `
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.6); z-index: 1000;
            display: flex; align-items: center; justify-content: center;
            padding: 24px;
          `;
          loginModal.innerHTML = `
            <div class="modal-content" style="
              background: #fff; border-radius: 12px; max-width: 420px;
              width: 100%; padding: 32px; text-align: center;">
              <div style="font-size: 3rem; margin-bottom: 16px;">🔥</div>
              <h3 style="margin: 0 0 12px; font-size: 1.3rem;">Sign in to view streaks</h3>
              <p style="margin: 0 0 24px; color: var(--text-light-secondary); line-height: 1.6;">
                Streak tracking requires a CMD account. Sign in to see your personal streak,
                partner streak, and the partner leaderboard.
              </p>
              <div style="display: flex; gap: 12px; justify-content: center;">
                <button onclick="this.closest('.modal-overlay').remove()" style="
                  padding: 12px 24px; border: 1px solid var(--border-light);
                  border-radius: 8px; background: #fff; font-weight: 600; cursor: pointer;
                ">Cancel</button>
                <a href="auth.html" style="
                  padding: 12px 24px; background: var(--neon-green);
                  color: #083313; border-radius: 8px; font-weight: 700;
                  text-decoration: none; display: inline-block;
                ">Sign In</a>
              </div>
            </div>
          `;
          document.body.appendChild(loginModal);
          
          // Close on backdrop click
          loginModal.addEventListener('click', (e) => {
            if (e.target === loginModal) loginModal.remove();
          });
          
          return;
        }
      }
      
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      contents.forEach(c => {
        c.classList.remove('active');
        c.style.display = 'none';
      });
      const targetContent = document.getElementById(`leaderboard-${targetTab}`);
      if (targetContent) {
        targetContent.classList.add('active');
        targetContent.style.display = 'block';
      }

      if (targetTab === 'streaks') {
        loadStreakDashboard();
      }
    });
  });
}

async function loadCommunitySuggestions() {
  const feed = document.getElementById("community-suggestions-feed");
  if (!feed) return;

  let items = [];
  if (window.cmdSupabase) {
    items = await window.cmdSupabase.fetchSuggestions();
  }

  if (!items || items.length === 0) {
    feed.innerHTML = `
      <div style="background:#FFFFFF;border:1px dashed var(--border-light);border-radius:4px;padding:32px 20px;text-align:center;">
        <span class="mono-tag orange" style="font-size:0.68rem;">COMMUNITY PIPELINE</span>
        <h4 style="font-size:1.05rem;font-weight:700;margin:10px 0 6px;color:var(--text-light-primary);">No proposals yet</h4>
        <p style="font-size:0.85rem;color:var(--text-light-secondary);margin:0;">No proposals yet. Submit one using the form below to begin community voting.</p>
      </div>
    `;
    return;
  }

  const user = window.cmdSupabase
    ? await window.cmdSupabase.getCurrentUser()
    : null;
  const votedKeys = user
    ? JSON.parse(localStorage.getItem(`cmd_votes_${user.id}`) || "[]")
    : [];

  feed.innerHTML = "";
  items.forEach((item) => {
    const card = document.createElement("div");
    card.className = "suggestion-feed-item";

    const hasVoted = votedKeys.includes(item.id);
    const voteLabel = hasVoted ? "Voted" : "Click to vote";
    const votedClass = hasVoted ? "voted" : "";

    card.innerHTML = `
      <div style="flex:1;">
        <p style="font-size:0.95rem;font-weight:600;color:var(--text-light-primary);line-height:1.55;">${item.text}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-top:14px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="mono-tag muted-light" style="font-size:0.65rem;">BY ${item.display_name || "STUDENT"}</span>
            ${item.is_selected ? `<span class="mono-tag orange" style="font-size:0.65rem;background:#FFE7E0;padding:2px 6px;border-radius:2px;">SELECTED FOR WEEK BUILD</span>` : ""}
          </div>
          <button type="button" class="vote-action-btn ${votedClass}" data-id="${item.id}" ${hasVoted ? "disabled" : ""} aria-label="Vote for this proposal">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
            </svg>
            <span class="vote-btn-text">${voteLabel}</span>
            <span class="vote-count-badge" id="count-${item.id}">${item.votes || 0}</span>
          </button>
        </div>
      </div>
    `;

    const btn = card.querySelector(".vote-action-btn");
    if (!hasVoted) {
      btn.addEventListener("click", async () => {
        await handleSuggestionVote(item.id, btn);
      });
    }

    feed.appendChild(card);
  });
}

async function handleSuggestionVote(id, btn) {
  if (!window.cmdSupabase) {
    showToast("Supabase client unconfigured", "info");
    return;
  }

  const user = await window.cmdSupabase.getCurrentUser();
  if (!user) {
    showToast("Please sign in to vote on next week build", "error");
    return;
  }

  const votedKeys = JSON.parse(
    localStorage.getItem(`cmd_votes_${user.id}`) || "[]",
  );
  if (votedKeys.includes(id)) {
    showToast("You have already cast your vote for this proposal", "error");
    return;
  }

  votedKeys.push(id);
  localStorage.setItem(`cmd_votes_${user.id}`, JSON.stringify(votedKeys));
  btn.classList.add("voted");
  btn.disabled = true;
  const textSpan = btn.querySelector(".vote-btn-text");
  if (textSpan) textSpan.textContent = "Voted";
  const countEl = document.getElementById(`count-${id}`);
  const prevCount = countEl ? parseInt(countEl.textContent || "0", 10) : 0;
  if (countEl) countEl.textContent = prevCount + 1;
  showToast("Vote confirmed", "success");

  try {
    await window.cmdSupabase.voteOnSuggestion(id);
  } catch (err) {
    const revertKeys = votedKeys.filter((k) => k !== id);
    localStorage.setItem(`cmd_votes_${user.id}`, JSON.stringify(revertKeys));
    btn.classList.remove("voted");
    btn.disabled = false;
    if (textSpan) textSpan.textContent = "Click to vote";
    if (countEl) countEl.textContent = prevCount;
    showToast(err.message || "Vote could not be registered", "error");
  }
}

function applyMediaSlot(id, url) {
  const el = document.getElementById(id);
  if (el && url && typeof url === "string") {
    if (url.startsWith("file:") || url.startsWith("C:") || url.startsWith("D:"))
      return;
    el.src = url;
  }
}

async function loadSiteMedia() {
  const cached = localStorage.getItem("cmd_site_media");
  if (cached) {
    try {
      const media = JSON.parse(cached);
      if (media.hero_image) applyMediaSlot("hero-cad-image", media.hero_image);
      if (media.project_1) applyMediaSlot("project-img-1", media.project_1);
      if (media.project_2) applyMediaSlot("project-img-2", media.project_2);
      if (media.project_3) applyMediaSlot("project-img-3", media.project_3);
    } catch {}
  }

  if (window.cmdSupabase && window.cmdSupabase.fetchSiteMedia) {
    try {
      const remote = await window.cmdSupabase.fetchSiteMedia();
      if (remote) {
        if (remote.hero_image)
          applyMediaSlot("hero-cad-image", remote.hero_image);
        if (remote.project_1) applyMediaSlot("project-img-1", remote.project_1);
        if (remote.project_2) applyMediaSlot("project-img-2", remote.project_2);
        if (remote.project_3) applyMediaSlot("project-img-3", remote.project_3);
      }
    } catch {}
  }
}

async function loadCertifiedMembers() {
  const box = document.getElementById("certified-members-list");
  if (!box) return;

  const rows =
    window.cmdSupabase && window.cmdSupabase.fetchCertifications
      ? await window.cmdSupabase.fetchCertifications()
      : null;

  if (rows === null) {
    box.innerHTML =
      '<div class="cert-empty">Could not load certified members.</div>';
    return;
  }
  if (rows.length === 0) {
    box.innerHTML =
      '<div class="cert-empty">No certified members listed yet.</div>';
    return;
  }

  const grouped = new Map();
  rows.forEach((r) => {
    if (!grouped.has(r.member_name)) grouped.set(r.member_name, []);
    grouped.get(r.member_name).push(r);
  });

  const table = document.createElement("table");
  table.className = "cert-table";
  table.innerHTML =
    "<thead><tr><th>#</th><th>Name</th><th>Certification</th></tr></thead>";
  const tbody = document.createElement("tbody");

  let n = 0;
  grouped.forEach((certs, name) => {
    n++;
    const badges = certs
      .map((c) => {
        const label =
          escapeHtml(c.certification) +
          (c.issued_year ? " \u00B7 " + escapeHtml(c.issued_year) : "");
        const url = /^https?:\/\//i.test(c.credential_url || "")
          ? escapeHtml(c.credential_url)
          : "";
        if (!url) return `<span class="cert-badge">${label}</span>`;
        const isImg = /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(c.credential_url);
        return isImg
          ? `<button type="button" class="cert-badge cert-badge-btn" data-img="${url}">${label}</button>`
          : `<a class="cert-badge" href="${url}" target="_blank" rel="noopener">${label}</a>`;
      })
      .join("");
    const tr = document.createElement("tr");
    tr.innerHTML = `<td class="cert-num">${n}</td><td class="cert-name-cell">${escapeHtml(name)}</td><td><div class="cert-badges">${badges}</div></td>`;
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  box.innerHTML = "";
  box.appendChild(table);
  box.querySelectorAll(".cert-badge-btn").forEach((b) => {
    b.addEventListener("click", () => openImageModal(b.dataset.img));
  });
}

function initSuggestionForm() {
  const form = document.getElementById("community-pitch-form");
  const input = document.getElementById("community-pitch-input");
  if (!form || !input) return;

  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    if (!window.cmdSupabase) {
      showToast("Supabase client unconfigured", "info");
      return;
    }

    const user = await window.cmdSupabase.getCurrentUser();
    if (!user) {
      showToast("You must be signed in to submit design pitches", "error");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting pitch...";
    }

    try {
      await window.cmdSupabase.submitSuggestion(text);
      input.value = "";
      showToast("Design idea submitted for community vote", "success");
      loadCommunitySuggestions();
    } catch (err) {
      showToast(err.message || "Submission failed", "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Design Pitch \u2197";
      }
    }
  });
}

function initUploadModal() {
  const modal = document.getElementById("model-upload-modal");
  const openBtns = [
    document.getElementById("submit-model-modal-btn"),
    document.getElementById("open-submit-modal-link"),
  ];
  const closeBtn = document.getElementById("modal-close-button");
  const form = document.getElementById("cad-pdf-submission-form");
  const formView = document.getElementById("modal-form-view");
  const resultsView = document.getElementById("modal-results-view");
  const submitBtn = document.getElementById("entry-submit-btn");
  const gotoLbBtn = document.getElementById("res-goto-leaderboard-btn");
  const submitAnotherBtn = document.getElementById("res-submit-another-btn");

  let latestResult = null;
  let lastMass = null;
  let lastCog = null;

  const downloadProblem1Btn = document.getElementById("download-problem1-btn");
  if (downloadProblem1Btn) {
    downloadProblem1Btn.addEventListener("click", () => {
      localStorage.setItem("problem1_downloaded", "true");
      refreshSubmitButton();
      showToast(
        "Problem 1 brief downloaded. You can now submit your model.",
        "success",
      );
    });
  }

  if (!modal) return;

  function resetModalState() {
    if (formView) formView.style.display = "block";
    if (resultsView) resultsView.style.display = "none";
    isSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit for Evaluation \u2192";
      submitBtn.style.background = "";
      submitBtn.style.color = "";
    }
    latestResult = null;
    lastMass = null;
    lastCog = null;
  }

  let submissionToken = 0;
  let isSubmitting = false;

  function unlockSubmit() {
    isSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit for Evaluation \u2192";
    }
  }

  function setResultsHeader(tagText, bg, color, message) {
    const tag = resultsView.querySelector(".mono-tag");
    const msg = resultsView.querySelector("p");
    if (tag) {
      tag.textContent = tagText;
      tag.style.background = bg;
      tag.style.color = color;
    }
    if (msg) msg.textContent = message;
  }

  function showPending(mass, cog) {
    if (!resultsView) return;
    if (formView) formView.style.display = "none";
    resultsView.style.display = "block";
    setResultsHeader(
      "SUBMISSION RECEIVED",
      "#E8F0FE",
      "#1A73E8",
      "Your entry is in. Verifying in the background; your score will appear here in a few seconds.",
    );

    const setText = (id, t) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };
    const setBadge = (id) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = "VERIFYING...";
        el.style.background = "#F0F2F5";
        el.style.color = "var(--text-light-secondary)";
      }
    };
    setText("res-mass-val", mass != null ? `${mass} g` : "N/A");
    setText(
      "res-cog-val",
      cog && cog.x != null ? `X ${cog.x}, Y ${cog.y}, Z ${cog.z} mm` : "N/A",
    );
    setText("res-prompt-val", "Checking...");
    setText("res-early-bird", "Checking...");
    setBadge("res-mass-badge");
    setBadge("res-cog-badge");
    setBadge("res-prompt-badge");
    setBadge("res-early-bird-badge");
    setText("res-round-points", "...");
    setText("res-total-points", "...");
  }

  function displayResults(result, mass, cog) {
    if (!resultsView) return;
    if (formView) formView.style.display = "none";
    resultsView.style.display = "block";
    setResultsHeader(
      "EVALUATION COMPLETE",
      "#E6F9EE",
      "#0B8A3E",
      "Your parameters have been scored and your total points updated on the leaderboard immediately.",
    );

    const massVal = document.getElementById("res-mass-val");
    const massBadge = document.getElementById("res-mass-badge");
    const cogVal = document.getElementById("res-cog-val");
    const cogBadge = document.getElementById("res-cog-badge");
    const promptVal = document.getElementById("res-prompt-val");
    const promptBadge = document.getElementById("res-prompt-badge");
    const roundPts = document.getElementById("res-round-points");
    const totalPts = document.getElementById("res-total-points");

    if (massVal) massVal.textContent = mass != null ? `${mass} g` : "N/A";
    if (massBadge) {
      if (result.massTier === "EXACT" || result.massPoints === 30) {
        massBadge.textContent = "EXACT (+30 PTS)";
        massBadge.style.background = "#E6F9EE";
        massBadge.style.color = "#0B8A3E";
      } else if (result.massTier === "TOLERANCE" || result.massPoints === 15) {
        massBadge.textContent = "IN TOLERANCE (+15 PTS)";
        massBadge.style.background = "#E8F0FE";
        massBadge.style.color = "#1A73E8";
      } else {
        massBadge.textContent = "OFF TOLERANCE (+0 PTS)";
        massBadge.style.background = "#FEECEB";
        massBadge.style.color = "#C8322B";
      }
    }

    if (cogVal)
      cogVal.textContent =
        cog && cog.x != null ? `X ${cog.x}, Y ${cog.y}, Z ${cog.z} mm` : "N/A";
    if (cogBadge) {
      if (result.cogTier === "EXACT" || result.cogPoints === 15) {
        cogBadge.textContent = "EXACT (+15 PTS)";
        cogBadge.style.background = "#E6F9EE";
        cogBadge.style.color = "#0B8A3E";
      } else if (result.cogTier === "TOLERANCE" || result.cogPoints === 7) {
        cogBadge.textContent = "IN TOLERANCE (+7 PTS)";
        cogBadge.style.background = "#E8F0FE";
        cogBadge.style.color = "#1A73E8";
      } else {
        cogBadge.textContent = "OFF TOLERANCE (+0 PTS)";
        cogBadge.style.background = "#FEECEB";
        cogBadge.style.color = "#C8322B";
      }
    }

    if (promptVal) {
      promptVal.textContent = result.promptBonus
        ? "Among the first 3"
        : "Not in the first 3";
    }
    if (promptBadge) {
      promptBadge.textContent = result.promptBonus ? "+10 PTS" : "+0 PTS";
      promptBadge.style.background = result.promptBonus ? "#E6F9EE" : "#F0F2F5";
      promptBadge.style.color = result.promptBonus
        ? "#0B8A3E"
        : "var(--text-light-secondary)";
    }

    const earlyBirdEl = document.getElementById("res-early-bird");
    if (earlyBirdEl) {
      const bonus = result.earlyBirdBonus || 0;
      earlyBirdEl.textContent =
        bonus > 0 ? `First 3 submission (+${bonus} PTS)` : "Not in first 3";
      earlyBirdEl.style.background = bonus > 0 ? "#E6F9EE" : "#F0F2F5";
      earlyBirdEl.style.color =
        bonus > 0 ? "#0B8A3E" : "var(--text-light-secondary)";
    }

    const earlyBirdBadge = document.getElementById("res-early-bird-badge");
    if (earlyBirdBadge) {
      const bonus = result.earlyBirdBonus || 0;
      earlyBirdBadge.textContent = bonus > 0 ? `+${bonus} PTS` : "+0 PTS";
      earlyBirdBadge.style.background = bonus > 0 ? "#E6F9EE" : "#F0F2F5";
      earlyBirdBadge.style.color =
        bonus > 0 ? "#0B8A3E" : "var(--text-light-secondary)";
    }

    if (roundPts) roundPts.textContent = `+${result.pointsAwarded || 0} PTS`;
    if (totalPts)
      totalPts.textContent = `${result.totalPoints || result.pointsAwarded || 0} PTS`;

    loadLeaderboardTable();
  }

  openBtns.forEach((btn) => {
    if (btn) {
      btn.addEventListener("click", async () => {
        if (window.cmdChallengeOpen === false) {
          showToast(
            "There is no active challenge to submit to right now.",
            "info",
          );
          return;
        }
        if (!hasDownloadedProblem1()) {
          showToast("Download the Problem 1 brief first.", "error");
          document
            .getElementById("problems")
            ?.scrollIntoView({ behavior: "smooth" });
          return;
        }
        if (!window.cmdSupabase) {
          showToast("Connection unconfigured", "error");
          return;
        }
        const user = await window.cmdSupabase.getCurrentUser();
        if (!user) {
          showToast("Please sign in to submit CAD models", "error");
          setTimeout(() => {
            window.location.href = "auth.html";
          }, 800);
          return;
        }

        const nameEl = document.getElementById("modal-logged-user-name");
        const emailEl = document.getElementById("modal-logged-user-email");
        if (nameEl)
          nameEl.textContent =
            user.user_metadata?.display_name || user.email.split("@")[0];
        if (emailEl) emailEl.textContent = user.email;

        resetModalState();
        modal.style.display = "flex";
      });
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      modal.style.display = "none";
      resetModalState();
    });
  }

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.style.display = "none";
      resetModalState();
    }
  });

  if (gotoLbBtn) {
    gotoLbBtn.addEventListener("click", () => {
      modal.style.display = "none";
      resetModalState();
      const lbSection = document.getElementById("leaderboard");
      if (lbSection) {
        lbSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  if (submitAnotherBtn) {
    submitAnotherBtn.addEventListener("click", () => {
      if (form) form.reset();
      resetModalState();
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!window.cmdSupabase || isSubmitting) return;

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
      }

      const readNum = (id) => {
        const el = document.getElementById(id);
        return el && el.value !== "" ? parseFloat(el.value) : null;
      };
      const submittedMass = readNum("entry-mass");
      const cog = {
        x: readNum("entry-cog-x"),
        y: readNum("entry-cog-y"),
        z: readNum("entry-cog-z"),
      };

      const user = await window.cmdSupabase.getCurrentUser();
      if (!user) {
        unlockSubmit();
        showToast("Please sign in to submit CAD models", "error");
        setTimeout(() => {
          window.location.href = "auth.html";
        }, 800);
        return;
      }

      const name = user.user_metadata?.display_name || user.email.split("@")[0];

      if (!hasDownloadedProblem1()) {
        unlockSubmit();
        showToast(
          "You must first download the Problem 1 brief (Leather Turning Drum) before entering the weekly challenge.",
          "error",
        );
        setTimeout(() => {
          document
            .getElementById("problems")
            ?.scrollIntoView({ behavior: "smooth" });
        }, 1000);
        return;
      }

      const challenge = await window.cmdSupabase.fetchCurrentChallenge();
      if (!challenge) {
        unlockSubmit();
        showToast(
          "This challenge has closed. The answers are now in Past Challenges.",
          "error",
        );
        modal.style.display = "none";
        resetModalState();
        loadActiveChallenge();
        return;
      }
      const alreadySubmitted =
        await window.cmdSupabase.hasUserSubmittedForChallenge(
          challenge.id,
          user.email,
        );
      if (alreadySubmitted) {
        unlockSubmit();
        showToast(
          "You have already submitted for this weekly challenge. Only one submission per challenge is allowed.",
          "error",
        );
        return;
      }

      const token = ++submissionToken;

      showPending(submittedMass, cog);
      showToast(
        "Submission received. Verifying in the background...",
        "success",
      );

      window.cmdSupabase
        .submitChallengeEntryWithScoring({
          challenge_id: challenge ? challenge.id : undefined,
          member_name: name,
          member_email: user.email,
          model_title: "CAD Competition Submission",
          pdf_url: "",
          notes: "",
          submitted_mass: submittedMass,
          submitted_cog_x: cog.x,
          submitted_cog_y: cog.y,
          submitted_cog_z: cog.z,
        })
        .then((result) => {
          isSubmitting = false;
          const stillViewing =
            token === submissionToken && resultsView.style.display === "block";
          if (stillViewing) {
            displayResults(result, submittedMass, cog);
          } else {
            showToast(`Verified: +${result.pointsAwarded} pts`, "success");
          }
          if (result.syncDone) result.syncDone.then(loadLeaderboardTable);
        })
        .catch((err) => {
          unlockSubmit();
          if (
            token === submissionToken &&
            resultsView.style.display === "block"
          ) {
            setResultsHeader(
              "VERIFICATION FAILED",
              "#FEECEB",
              "#C8322B",
              `We could not verify this entry: ${err.message || "unknown error"}. Please submit again.`,
            );
          }
          showToast(err.message || "Verification failed", "error");
        });
    });
  }
}

function openImageModal(src) {
  const modal = document.createElement("div");
  modal.style.cssText =
    "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.95);z-index:10000;display:flex;align-items:center;justify-content:center;cursor:zoom-out;";
  modal.innerHTML =
    '<img src="' +
    src +
    '" style="max-width:90%;max-height:90%;object-fit:contain;" alt="Full size image">';
  modal.onclick = () => modal.remove();
  document.body.appendChild(modal);
}

const PROBLEM_STAGES = [
  { value: "assessment", label: "1. Project Assessment & Brainstorming" },
  { value: "cad", label: "2. CAD Modelling" },
  { value: "costing", label: "3. Costing & Design Verification" },
  { value: "fabrication", label: "4. Fabrication & Assembly" },
  { value: "testing", label: "5. Testing, Inspection & Commissioning" },
];

function getStageLabel(value) {
  const stage = PROBLEM_STAGES.find((s) => s.value === value);
  return stage ? stage.label : value;
}

function getStageIndex(value) {
  return PROBLEM_STAGES.findIndex((s) => s.value === value);
}

function renderProblemStages(currentStage) {
  const currentIndex = getStageIndex(currentStage);
  return PROBLEM_STAGES.map((stage, index) => {
    let className = "stage-item";
    if (index < currentIndex) className += " completed";
    else if (index === currentIndex) className += " current";
    else className += " pending";
    return `<span class="${className}" data-stage="${stage.value}">${stage.label}</span>`;
  }).join("");
}

async function loadEngineeringProblems() {
  const grid = document.getElementById("problems-grid");
  const howItWorks = document.getElementById("problems-how-it-works");
  if (!grid) return;

  let problems = [];
  if (window.cmdSupabase && window.cmdSupabase.fetchEngineeringProblems) {
    try {
      problems = await window.cmdSupabase.fetchEngineeringProblems();
    } catch (err) {
      console.error("Failed to load engineering problems:", err);
    }
  }

  if (!problems || problems.length === 0) {
    grid.innerHTML = `
      <div class="problems-empty-state">
        <span class="mono-tag muted-light">NO PROBLEMS YET</span>
        <h3>No engineering problems posted yet</h3>
        <p>Check back soon for real-world problems to solve.</p>
      </div>
    `;
    if (howItWorks) howItWorks.style.display = "none";
    return;
  }

  if (howItWorks) howItWorks.style.display = "block";

  grid.innerHTML = problems
    .map((p, index) => {
      const stage = p.stage || "assessment";
      const stagesHtml = renderProblemStages(stage);
      const failureModesHtml = (p.failure_modes || [])
        .map((fm) => `<li>${fm}</li>`)
        .join("");
      const referenceImagesHtml = (p.reference_images || [])
        .map(
          (img, i) =>
            `<img src="${img}" alt="Reference ${i + 1}" onclick="openImageModal(this.src)">`,
        )
        .join("");

      return `
      <div class="problem-pair${referenceImagesHtml ? " problem-pair-has-images" : ""}">
      <div class="problem-card">
        <div class="problem-card-heading">
          <span class="mono-tag orange">PROBLEM ${index + 1}</span>
          <span class="badge-tag">${p.title.toUpperCase()}</span>
        </div>
        <h3 class="problem-card-title">${p.title}</h3>
        <p class="problem-card-description">${p.description}</p>
        ${
          failureModesHtml
            ? `
          <p class="problem-card-failure-intro">Must address critical failure modes:</p>
          <ul class="problem-card-failure-modes">${failureModesHtml}</ul>
        `
            : ""
        }
        <div class="problem-stages" data-current-stage="${stage}">${stagesHtml}</div>
        <div class="problem-card-actions">
          ${
            p.pdf_url
              ? `
            <a href="${p.pdf_url}" target="_blank" rel="noopener" class="btn-green problem-card-action">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Download Brief
            </a>
          `
              : ""
          }
          <button type="button" class="btn-green problem-card-action submit-approach-btn" data-problem-id="${p.id}" data-problem-title="${p.title}">
            Submit Design Approach \u2192
          </button>
        </div>
      </div>
        ${
          referenceImagesHtml
            ? `
          <div class="problem-card-reference">
            <div class="problem-card-reference-heading">
              <span class="mono-tag orange">REFERENCE IMAGES</span>
            </div>
            <div class="problem-card-reference-images">${referenceImagesHtml}</div>
          </div>
        `
            : ""
        }
      </div>
    `;
    })
    .join("");

  grid.querySelectorAll(".submit-approach-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const problemId = btn.dataset.problemId;
      const problemTitle = btn.dataset.problemTitle;
      openDesignApproachModal(problemId, problemTitle);
    });
  });
}

let currentProblemId = null;
let currentProblemTitle = null;

function openDesignApproachModal(problemId, problemTitle) {
  currentProblemId = problemId;
  currentProblemTitle = problemTitle;
  const modal = document.getElementById("design-approach-modal");
  const closeBtn = document.getElementById("design-approach-close-button");
  const form = document.getElementById("design-approach-submission-form");
  const formView = document.getElementById("design-approach-form-view");
  const successView = document.getElementById("design-approach-success-view");
  const submitAnotherBtn = document.getElementById(
    "design-approach-submit-another-btn",
  );
  const viewSubmissionsBtn = document.getElementById(
    "design-approach-view-submissions-btn",
  );

  if (!modal) return;

  function resetModalState() {
    if (formView) formView.style.display = "block";
    if (successView) successView.style.display = "none";
    if (form) form.reset();
  }

  const modalTitle = modal.querySelector("h3");
  if (modalTitle)
    modalTitle.textContent = `Submit Design Approach: ${problemTitle}`;

  window.cmdSupabase.getCurrentUser().then((user) => {
    if (user) {
      const name = user.user_metadata?.display_name || user.email.split("@")[0];
      const nameEl = document.getElementById("design-approach-user-name");
      const emailEl = document.getElementById("design-approach-user-email");
      if (nameEl) nameEl.textContent = name;
      if (emailEl) emailEl.textContent = user.email;
    }
  });

  resetModalState();
  modal.style.display = "flex";

  const newForm = form.cloneNode(true);
  form.parentNode.replaceChild(newForm, form);

  newForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const approachTitle = document
      .getElementById("approach-title")
      .value.trim();
    const approachDescription = document
      .getElementById("approach-description")
      .value.trim();
    const pdfFile = document.getElementById("approach-pdf-file").files[0];
    const imageFiles = document.getElementById("approach-images").files;

    if (!approachTitle || !approachDescription) {
      showToast("Please fill in all required fields.", "error");
      return;
    }

    const submitBtn = document.getElementById(
      "submit-design-approach-form-btn",
    );
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";
    }

    try {
      await window.cmdSupabase.submitProblemSubmission(
        currentProblemId,
        approachTitle,
        approachDescription,
        pdfFile,
        imageFiles,
      );

      showToast("Design approach submitted successfully!", "success");

      if (formView) formView.style.display = "none";
      if (successView) successView.style.display = "block";
    } catch (err) {
      console.error("Error submitting design approach:", err);
      showToast(
        err.message || "Failed to submit design approach. Please try again.",
        "error",
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Design Approach \u2192";
      }
    }
  });
}

function initDesignApproachModal() {
  const closeBtn = document.getElementById("design-approach-close-button");
  const submitAnotherBtn = document.getElementById(
    "design-approach-submit-another-btn",
  );
  const viewSubmissionsBtn = document.getElementById(
    "design-approach-view-submissions-btn",
  );
  const modal = document.getElementById("design-approach-modal");

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      modal.style.display = "none";
      currentProblemId = null;
      currentProblemTitle = null;
    });
  }

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.style.display = "none";
      currentProblemId = null;
      currentProblemTitle = null;
    }
  });

  if (submitAnotherBtn) {
    submitAnotherBtn.addEventListener("click", () => {
      const form = document.getElementById("design-approach-submission-form");
      const formView = document.getElementById("design-approach-form-view");
      const successView = document.getElementById(
        "design-approach-success-view",
      );
      if (form) form.reset();
      if (formView) formView.style.display = "block";
      if (successView) successView.style.display = "none";
    });
  }

  if (viewSubmissionsBtn) {
    viewSubmissionsBtn.addEventListener("click", () => {
      modal.style.display = "none";
      currentProblemId = null;
      currentProblemTitle = null;
      window.location.href = "submissions.html";
    });
  }
}

async function loadResources() {
  const grid = document.getElementById("resources-grid");
  if (!grid) return;

  const list = window.cmdSupabase?.fetchResources
    ? await window.cmdSupabase.fetchResources()
    : null;

  if (list === null) {
    grid.innerHTML =
      '<div style="grid-column:1/-1;background:#FFFFFF;border:1px solid var(--border-light);border-radius:4px;padding:32px;text-align:center;color:var(--text-light-secondary);">Could not load resources right now.</div>';
    return;
  }

  if (list.length === 0) {
    grid.innerHTML =
      '<div style="grid-column:1/-1;background:#FFFFFF;border:1px dashed var(--border-light);border-radius:4px;padding:32px;text-align:center;color:var(--text-light-secondary);">No guides or documents published yet. Check back soon.</div>';
    return;
  }

  grid.innerHTML = list
    .map((r) => {
      const safeUrl = /^https?:\/\//i.test(r.url || "") ? r.url : "";
      const isDoc = (r.resource_type || "document") === "document";
      const label = isDoc ? "Download Document \u2193" : "Open Link \u2197";
      return `
        <article class="resource-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span class="mono-tag orange">${escapeHtml(r.category || "Guide")}</span>
              <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--text-light-secondary);text-transform:uppercase;">${isDoc ? "Document" : "External Link"}</span>
            </div>
            <h3 class="resource-card-title">${escapeHtml(r.title)}</h3>
            ${r.description ? `<p class="resource-card-desc">${escapeHtml(r.description)}</p>` : ""}
          </div>
          ${
            safeUrl
              ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener" ${isDoc ? "download" : ""} class="btn-green" style="text-align:center;">${label}</a>`
              : ""
          }
        </article>`;
    })
    .join("");
}

function initFaqAccordion() {
  const items = document.querySelectorAll(".faq-item");
  items.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      items.forEach((other) => {
        if (other !== item && other.open) {
          other.open = false;
        }
      });
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.cmdSupabase && window.cmdSupabase.initSupabase) {
    window.cmdSupabase.initSupabase();
  }

  loadSiteMedia();
  initNavigation();
  initAuthState();
  loadActiveChallenge();
  loadCommunitySuggestions();
  initSuggestionForm();
  loadLeaderboardTable();
  initLeaderboardTabs();
  initUploadModal();
  initDesignApproachModal();
  loadCertifiedMembers();
  loadResources();
  initFaqAccordion();
  loadEngineeringProblems();
});
