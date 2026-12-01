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

// Enables or disables the two challenge buttons. Also remembers the state for the nav-menu link.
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

// Submit needs an active challenge AND the Problem 1 brief downloaded.
// If the user has already submitted, gray out button and show receipt message.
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

  // Only explain when there IS an active challenge but the brief is missing
  if (note) note.hidden = !(isOpen && !downloaded);
}

// Returns false if the date can't be read, so the countdown can stay hidden.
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
    // Timer hit zero: stop ticking and swap the card to the "coming soon" state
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

  // No live challenge (none posted, or the timer ran out): show "coming soon"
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
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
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
  let prevRank = 0;
  return ranked.map((item, i) => {
    const pts = Number(item.current_points) || 0;
    const rank = pts === prevPts ? prevRank : i + 1;
    prevPts = pts;
    prevRank = rank;
    return { ...item, rank };
  });
}

function rankByCurrentChallenge(list) {
  return list
    .slice()
    .sort((a, b) => currentPts(b) - currentPts(a) || totalPts(b) - totalPts(a));
}

async function renderHeroPodium(list) {
  const grid = document.getElementById("podium-grid");
  if (!grid) return;

  const label = document.getElementById("podium-challenge-label");
  if (label && window.cmdSupabase) {
    try {
      const ch = await window.cmdSupabase.fetchCurrentChallenge();
      label.textContent = ch
        ? `WEEK ${ch.week_number} · ${ch.title}`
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

  // Only people who have actually scored on this challenge can be on the podium.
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

  // Visual order on the podium: 2nd, 1st, 3rd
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
          <div class="podium-pts"><span>—</span></div>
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
      (Number(b.points) || 0) - (Number(a.points) || 0) ||
      String(a.display_name || "").localeCompare(String(b.display_name || "")),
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

  // "CMD 1.2 - Advanced Part Modelling" -> code "CMD 1.2", subtitle "Advanced Part Modelling"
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

    // Style and bar height come from the shared rank, so tied members match exactly
    const tier = Math.min(r.rank, 3);
    const name = String(r.display_name || "Member").trim();
    const initial = escapeHtml(name.charAt(0).toUpperCase() || "?");
    const pts = Number(r.current_points) || 0;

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

  // Visual order: 2nd, 1st, 3rd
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
          (c.issued_year ? " · " + escapeHtml(c.issued_year) : "");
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

  // Track Problem 1 PDF download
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
    setText("res-late-penalty", "Checking...");
    setText("res-early-bird", "Checking...");
    setBadge("res-mass-badge");
    setBadge("res-cog-badge");
    setBadge("res-prompt-badge");
    setBadge("res-late-penalty-badge");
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
      "Your parameters have been scored and your total points updated on the leaderboard.",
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

    // Display late penalty if applicable
    const latePenaltyEl = document.getElementById("res-late-penalty");
    if (latePenaltyEl) {
      const penalty = result.latePenalty || 0;
      latePenaltyEl.textContent =
        penalty > 0 ? `Submitted after deadline (-${penalty} PTS)` : "On time";
      latePenaltyEl.style.background = penalty > 0 ? "#FEECEB" : "#E6F9EE";
      latePenaltyEl.style.color = penalty > 0 ? "#C8322B" : "#0B8A3E";
    }

    // Display early bird bonus if applicable
    const earlyBirdEl = document.getElementById("res-early-bird");
    if (earlyBirdEl) {
      const bonus = result.earlyBirdBonus || 0;
      earlyBirdEl.textContent =
        bonus > 0 ? `First 3 submission (+${bonus} PTS)` : "Not in first 3";
      earlyBirdEl.style.background = bonus > 0 ? "#E6F9EE" : "#F0F2F5";
      earlyBirdEl.style.color =
        bonus > 0 ? "#0B8A3E" : "var(--text-light-secondary)";
    }

    // Display late penalty badge
    const latePenaltyBadge = document.getElementById("res-late-penalty-badge");
    if (latePenaltyBadge) {
      const penalty = result.latePenalty || 0;
      latePenaltyBadge.textContent = penalty > 0 ? `-${penalty} pts` : "+0 pts";
      latePenaltyBadge.style.background = penalty > 0 ? "#FEECEB" : "#E6F9EE";
      latePenaltyBadge.style.color = penalty > 0 ? "#C8322B" : "#0B8A3E";
    }

    // Display early bird bonus badge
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
      if (!window.cmdSupabase) return;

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
        showToast("Please sign in to submit CAD models", "error");
        setTimeout(() => {
          window.location.href = "auth.html";
        }, 800);
        return;
      }

      const name = user.user_metadata?.display_name || user.email.split("@")[0];

      // Members must download the Problem 1 PDF before entering the weekly challenge
      if (!hasDownloadedProblem1()) {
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

      // Re-check the challenge is still live (the timer may have run out while the form was open)
      const challenge = await window.cmdSupabase.fetchCurrentChallenge();
      if (!challenge) {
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
        showToast(
          "You have already submitted for this weekly challenge. Only one submission per challenge is allowed.",
          "error",
        );
        return;
      }

      const token = ++submissionToken;

      // Instant feedback
      showPending(submittedMass, cog);
      showToast(
        "Submission received. Verifying in the background...",
        "success",
      );

      // Background: scoring only (no PDF upload needed)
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

function initDesignApproachModal() {
  const modal = document.getElementById("design-approach-modal");
  const openBtn = document.getElementById("submit-design-approach-btn");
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

  // Open modal when button is clicked
  if (openBtn) {
    openBtn.addEventListener("click", async () => {
      if (!window.cmdSupabase) return;

      const user = await window.cmdSupabase.getCurrentUser();
      if (!user) {
        showToast("Please sign in to submit a design approach.", "error");
        setTimeout(() => {
          document.getElementById("top-login-btn")?.click();
        }, 1000);
        return;
      }

      // Populate user info
      const name = user.user_metadata?.display_name || user.email.split("@")[0];
      const nameEl = document.getElementById("design-approach-user-name");
      const emailEl = document.getElementById("design-approach-user-email");
      if (nameEl) nameEl.textContent = name;
      if (emailEl) emailEl.textContent = user.email;

      resetModalState();
      modal.style.display = "flex";
    });
  }

  // Close modal
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      modal.style.display = "none";
      resetModalState();
    });
  }

  // Close on backdrop click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.style.display = "none";
      resetModalState();
    }
  });

  // Handle form submission
  if (form) {
    form.addEventListener("submit", async (e) => {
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
        // For now, using a placeholder problem ID. In the future, this would be dynamically determined
        const problemId = "00000000-0000-0000-0000-000000000001"; // UUID placeholder for Problem 1

        await window.cmdSupabase.submitProblemSubmission(
          problemId,
          approachTitle,
          approachDescription,
          pdfFile,
          imageFiles,
        );

        showToast("Design approach submitted successfully!", "success");

        // Show success view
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

  // Submit another approach
  if (submitAnotherBtn) {
    submitAnotherBtn.addEventListener("click", () => {
      resetModalState();
    });
  }

  // View all submissions - navigate to submissions page
  if (viewSubmissionsBtn) {
    viewSubmissionsBtn.addEventListener("click", () => {
      modal.style.display = "none";
      resetModalState();
      window.location.href = "submissions.html";
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Initialize Supabase client explicitly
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
  initUploadModal();
  initDesignApproachModal();
  loadCertifiedMembers();

  let lastY = window.scrollY;
  function handleNavScroll() {
    const nav = document.querySelector(".site-nav");
    if (!nav) return;
    const curY = window.scrollY;
    if (curY > lastY && curY > 80) {
      nav.classList.add("hide");
    } else {
      nav.classList.remove("hide");
    }
    if (curY > 80) nav.classList.add("sticky");
    else nav.classList.remove("sticky");
    lastY = curY;
  }
  window.addEventListener("scroll", handleNavScroll);
});
