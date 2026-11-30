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

function getStageBadgeClass(value) {
  switch (value) {
    case "assessment":
      return "muted-dark";
    case "cad":
      return "orange";
    case "costing":
      return "badge-tag";
    case "fabrication":
      return "badge-tag";
    case "testing":
      return "mono-tag";
    default:
      return "muted-dark";
  }
}

function getStageBadgeStyle(value) {
  switch (value) {
    case "testing":
      return "background:#E6F9EE;color:#0B8A3E;";
    case "cad":
      return "background:#FFF3E0;color:#E65100;";
    case "fabrication":
      return "background:#FFF3E0;color:#E65100;";
    case "assessment":
      return "background:#E8EAF6;color:#283593;";
    case "costing":
      return "background:#E8EAF6;color:#283593;";
    default:
      return "";
  }
}

function escapeHtml(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&", "<": "<", ">": ">", '"': '"', "'": "'" })[c],
  );
}

function safeHref(value) {
  if (typeof value !== "string") return "";
  const u = value.trim();
  return /^https?:\/\//i.test(u) ? u : "";
}

async function loadSubmissions() {
  const container = document.getElementById("submissions-container");
  if (!container) return;

  container.innerHTML =
    '<div style="text-align:center;padding:40px;color:var(--text-light-secondary);">Loading design approaches...</div>';

  let submissions = [];
  if (window.cmdSupabase && window.cmdSupabase.fetchProblemSubmissions) {
    try {
      submissions = await window.cmdSupabase.fetchProblemSubmissions();
    } catch (err) {
      console.error("Failed to fetch submissions:", err);
    }
  }

  if (!submissions || submissions.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:60px 20px;color:var(--text-light-secondary);">
        <span class="mono-tag muted-light" style="margin-bottom:16px;display:inline-block;">NO APPROACHES YET</span>
        <h3 style="font-size:1.5rem;font-weight:700;margin:16px 0 8px;">Be the first to submit a design approach</h3>
        <p style="max-width:500px;margin:0 auto 24px;">Visit the <a href="index.html#problems" style="color:var(--neon-green);">Real-world Problems</a> section to download the brief and submit your approach.</p>
        <a href="index.html#problems" class="btn-green">Submit Design Approach &rarr;</a>
      </div>
    `;
    return;
  }

  renderSubmissions(submissions);
}

function renderSubmissions(submissions) {
  const container = document.getElementById("submissions-container");
  const stageFilter = document.getElementById("stage-filter");
  const sortFilter = document.getElementById("sort-filter");

  const currentStageFilter = stageFilter ? stageFilter.value : "all";
  const currentSortFilter = sortFilter ? sortFilter.value : "newest";

  let filtered = [...submissions];

  if (currentStageFilter !== "all") {
    filtered = filtered.filter(
      (s) =>
        s.stage === currentStageFilter ||
        (!s.stage && currentStageFilter === "assessment"),
    );
  }

  switch (currentSortFilter) {
    case "oldest":
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      break;
    case "votes":
      filtered.sort((a, b) => (b.votes || 0) - (a.votes || 0));
      break;
    case "stage":
      const stageOrder = {
        assessment: 0,
        cad: 1,
        costing: 2,
        fabrication: 3,
        testing: 4,
      };
      filtered.sort(
        (a, b) => (stageOrder[a.stage] || 0) - (stageOrder[b.stage] || 0),
      );
      break;
    case "newest":
    default:
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      break;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:60px 20px;color:var(--text-light-secondary);">
        <span class="mono-tag muted-light" style="margin-bottom:16px;display:inline-block;">NO MATCHES</span>
        <p>No submissions match the current filters.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(renderSubmissionCard).join("");
}

function renderSubmissionCard(s) {
  const dateStr = s.created_at
    ? new Date(s.created_at).toLocaleDateString()
    : "Recent";
  const stage = s.stage || "assessment";
  const stageLabel = getStageLabel(stage);
  const stageBadgeClass = getStageBadgeClass(stage);
  const stageBadgeStyle = getStageBadgeStyle(stage);

  const pdf = safeHref(s.pdf_url);
  const images = (Array.isArray(s.images) ? s.images : [])
    .map(safeHref)
    .filter(Boolean);

  const fileLinks = [
    pdf
      ? `<a href="${escapeHtml(pdf)}" target="_blank" rel="noopener" class="btn-sm-action" style="font-size:0.75rem;padding:6px 10px;">View PDF</a>`
      : "",
    ...images.map(
      (u, i) =>
        `<a href="${escapeHtml(u)}" target="_blank" rel="noopener" class="btn-sm-action" style="font-size:0.75rem;padding:6px 10px;">Image ${i + 1}</a>`,
    ),
  ].filter(Boolean);

  const filesHtml = fileLinks.length
    ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">${fileLinks.join("")}</div>`
    : "";

  const statusHtml = s.is_approved
    ? `<span class="mono-tag" style="color:var(--neon-green);font-size:0.7rem;">APPROVED</span>`
    : `<span class="mono-tag muted-dark" style="font-size:0.7rem;">PENDING REVIEW</span>`;

  return `
    <article class="admin-box" style="margin-bottom:24px;background:#FFFFFF;border:1px solid var(--border-light);">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:16px;margin-bottom:16px;padding-bottom:16px;border-bottom:1px solid var(--border-light);">
        <div style="flex:1;min-width:280px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="mono-tag ${stageBadgeClass}" style="font-size:0.7rem;${stageBadgeStyle}">${escapeHtml(stageLabel)}</span>
            ${statusHtml}
          </div>
          <h3 style="font-size:1.25rem;font-weight:700;color:var(--text-light-primary);margin:0 0 8px;">${escapeHtml(s.approach_title)}</h3>
          <p style="font-size:0.9rem;color:var(--text-light-secondary);line-height:1.6;margin:0;">${escapeHtml(s.approach_description)}</p>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
          <span style="font-family:var(--font-mono);font-size:0.8rem;color:var(--text-light-secondary);">${dateStr}</span>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="mono-tag muted-light" style="font-size:0.65rem;">BY</span>
            <span style="font-weight:600;color:var(--text-light-primary);">${escapeHtml(s.member_name)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--neon-green);"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
            <span style="font-family:var(--font-mono);font-weight:700;color:var(--neon-green);">${s.votes || 0}</span>
          </div>
        </div>
      </div>
      ${filesHtml}
    </article>
  `;
}

function initFilters() {
  const stageFilter = document.getElementById("stage-filter");
  const sortFilter = document.getElementById("sort-filter");

  if (stageFilter) {
    stageFilter.addEventListener("change", loadSubmissions);
  }
  if (sortFilter) {
    sortFilter.addEventListener("change", loadSubmissions);
  }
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
  const adminLink = document.getElementById("nav-admin-link");

  if (!window.cmdSupabase) return;

  const user = await window.cmdSupabase.getCurrentUser();

  if (user) {
    const rawName =
      user.user_metadata?.display_name || user.email.split("@")[0];
    const initial = rawName.charAt(0).toUpperCase();

    if (unauthDiv) unauthDiv.style.display = "none";
    if (authDiv) authDiv.style.display = "block";
    if (navAvatar) navAvatar.textContent = initial;
    if (navName) navName.textContent = rawName;
    if (dropName) dropName.textContent = rawName;
    if (dropEmail) dropEmail.textContent = user.email;

    if (toggleBtn && dropdown) {
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("show");
      });

      document.addEventListener("click", () => {
        dropdown.classList.remove("show");
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await window.cmdSupabase.signOut();
        window.location.reload();
      });
    }

    const isAdm = await window.cmdSupabase.isAdmin();
    if (isAdm && adminLink) {
      adminLink.style.display = "block";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.cmdSupabase && window.cmdSupabase.initSupabase) {
    window.cmdSupabase.initSupabase();
  }
  initNavigation();
  initAuthState();
  initFilters();
  loadSubmissions();
});
