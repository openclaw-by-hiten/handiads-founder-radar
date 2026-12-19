/* ==========================================================================
   HandiAds Founder Radar v2 — Frontend Workspace Engine
   - Exact 4-lane priority rendering (1 Sponsored -> 2 Near India -> 3 VIPs -> 4 Funded)
   - Inline factual highlights, perks, VIPs, and expandable company dossiers
   - 100% Live-Data Growth Ops (Sales Pipeline, Travel Calendar, VIP Rooms, Engine Telemetry)
   - Fact-grounded, non-AI Content Studio (IG Reel / LinkedIn / 5-Slide Carousel + 1-click Copy)
   - Strict XSS sanitization (escapeHtml / safeUrl) + Light/Dark theme persistence
   ========================================================================== */

const STORAGE_KEYS = {
  saved: "handiads-saved-leads-v2",
  legacySaved: "handiads-saved-leads",
  theme: "handiads-radar-theme-light-v1"
};

const REFRESH_WORKFLOW_URL =
  "https://github.com/openclaw-by-hiten/handiads-founder-radar/actions/workflows/refresh-news.yml";

const RANK_META = {
  1: {
    label: "Rank 1",
    short: "Sponsored",
    name: "Sponsored Business Trips & Delegations",
    note: "Hosted buyer, trade missions & sponsored founder travel — zero fellowships or courses"
  },
  2: {
    label: "Rank 2",
    short: "Near India",
    name: "Near India (Low Travel Cost)",
    note: "Gujarat, India, UAE, Qatar & Singapore — short flight from Ahmedabad"
  },
  3: {
    label: "Rank 3",
    short: "VIPs & Leaders",
    name: "MNC VIPs & Heads of State",
    note: "C-suite executives, tech leaders & government heads in the room"
  },
  4: {
    label: "Rank 4",
    short: "Funded Leads",
    name: "Newly Funded Startups (Agency Pitch)",
    note: "Companies with fresh funding ready to scale paid acquisition"
  },
  5: {
    label: "Watchlist",
    short: "Watchlist",
    name: "Ad Tech & Global Watchlist",
    note: "Secondary industry shifts worth monitoring"
  }
};

const SECTION_COPY = {
  radar: {
    title: "Opportunity Radar",
    sub: "Pure B2B networking, marketing expos, executive rooms & funded pitch targets — zero fellowships, internships, or courses."
  },
  growth: {
    title: "Growth Operations",
    sub: "Live operational view built directly from today's scan: agency pitch pipeline, travel schedule from Ahmedabad, VIP rooms, and engine telemetry."
  },
  content: {
    title: "Content Studio",
    sub: "Turn any verified lead into a sharp, fact-grounded Instagram Reel, LinkedIn post, or carousel without generic AI fluff."
  },
  saved: {
    title: "Saved Leads",
    sub: "Shortlisted trips, VIP events, and funded client prospects bookmarked for follow-up."
  }
};

let feedPayload = null;
let signals = [];
let activeLane = "all";
let activeQuickView = "all";
let activeFormat = "reel";
let activeSection = "radar";
let searchQuery = "";
let variationSeed = 0;

// DOM refs
const sectionTitle = document.querySelector("#sectionTitle");
const sectionSubtitle = document.querySelector("#sectionSubtitle");
const feedStatus = document.querySelector("#feedStatus");
const newsStack = document.querySelector("#newsStack");
const growthGrid = document.querySelector("#growthGrid");
const postOutput = document.querySelector("#postOutput");
const savedList = document.querySelector("#savedList");
const contentSignal = document.querySelector("#contentSignal");
const contentTone = document.querySelector("#contentTone");
const radarSearch = document.querySelector("#radarSearch");
const savedSearch = document.querySelector("#savedSearch");
const savedCountBadge = document.querySelector("#savedCountBadge");
const toastRegion = document.querySelector("#toastRegion");

// ---- Security & Formatting Helpers ----------------------------------------

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(value) {
  const url = String(value ?? "").trim();
  return /^https?:\/\//i.test(url) ? escapeHtml(url) : "";
}

function showToast(message) {
  if (!toastRegion) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  toastRegion.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    el.style.transition = "opacity 200ms ease, transform 200ms ease";
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

async function copyText(text, label = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    showToast(label);
  }
}

function formatSignalDate(signal) {
  if (signal.eventStart) {
    const start = new Date(signal.eventStart);
    const end = signal.eventEnd ? new Date(signal.eventEnd) : start;
    if (!Number.isNaN(start.getTime())) {
      const opts = { day: "numeric", month: "short" };
      const from = start.toLocaleDateString("en-IN", opts);
      const to = !Number.isNaN(end.getTime()) ? end.toLocaleDateString("en-IN", opts) : from;
      const year = start.getFullYear();
      const days = Math.ceil((start.getTime() - Date.now()) / 86400000);
      const countdown = days > 0 ? ` · in ${days}d` : days === 0 ? " · today" : "";
      return `${from === to ? `${from} ${year}` : `${from} – ${to}, ${year}`}${countdown}`;
    }
  }
  if (signal.date && signal.date !== "Recent" && signal.date !== "Upcoming") {
    const parsed = new Date(signal.date);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    }
    return signal.date;
  }
  return signal.date || "Upcoming";
}

function getRank(signal) {
  return Number(signal?.priority?.rank) || 5;
}

function getScore(signal) {
  return Number(signal?.priority?.score) || 0;
}

// ---- Theme Persistence ----------------------------------------------------

function initTheme() {
  const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
  const theme = saved === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  window.localStorage.setItem(STORAGE_KEYS.theme, next);
}

// ---- Saved Leads Storage --------------------------------------------------

function getSavedLeads() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.saved) || window.localStorage.getItem(STORAGE_KEYS.legacySaved);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setSavedLeads(leads) {
  window.localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(leads));
  updateSavedBadge();
}

function isLeadSaved(id) {
  return getSavedLeads().some((lead) => lead.id === id);
}

function updateSavedBadge() {
  if (savedCountBadge) savedCountBadge.textContent = String(getSavedLeads().length);
}

function toggleSaveLead(id) {
  const leads = getSavedLeads();
  const exists = leads.some((lead) => lead.id === id);
  if (exists) {
    setSavedLeads(leads.filter((lead) => lead.id !== id));
    showToast("Removed from saved leads");
  } else {
    const signal = signals.find((item) => item.id === id);
    if (!signal) return;
    leads.unshift({
      id: signal.id,
      title: signal.title,
      summary: signal.summary,
      source: signal.source,
      sourceUrl: signal.sourceUrl,
      extractionMethod: signal.extractionMethod || signal.sourceType || "Verified",
      location: signal.location,
      date: formatSignalDate(signal),
      rank: getRank(signal),
      score: getScore(signal),
      highlights: signal.highlights || null,
      savedAt: new Date().toISOString()
    });
    setSavedLeads(leads);
    showToast("Saved lead to shortlist");
  }
  renderRadar();
  if (activeSection === "saved") renderSavedLeads();
}

// ---- Filtering & Selection ------------------------------------------------

function getFilteredSignals() {
  const q = searchQuery.trim().toLowerCase();

  let list = [...signals].sort((a, b) => getRank(a) - getRank(b) || getScore(b) - getScore(a));

  if (activeQuickView === "top10") {
    // Balanced Top 10 strictly respecting the 4-lane priority hierarchy (1 -> 2 -> 3 -> 4)
    const targetCaps = { 1: 3, 2: 3, 3: 2, 4: 2 };
    const picked = [];
    const pool = list.filter((item) => getRank(item) <= 4);
    for (const rank of [1, 2, 3, 4]) {
      const laneItems = pool.filter((item) => getRank(item) === rank).slice(0, targetCaps[rank]);
      picked.push(...laneItems);
    }
    // Backfill up to 10 in strict rank order if any lane had fewer items than its cap
    for (const item of pool) {
      if (picked.length >= 10) break;
      if (!picked.includes(item)) picked.push(item);
    }
    list = picked.sort((a, b) => getRank(a) - getRank(b) || getScore(b) - getScore(a));
  } else if (activeQuickView === "travel") {
    list = list.filter((item) => getRank(item) <= 2);
  } else if (activeQuickView === "outreach") {
    list = list.filter((item) => getRank(item) === 4);
  }

  if (activeLane !== "all") {
    const targetRank = Number(activeLane);
    list = list.filter((item) => getRank(item) === targetRank);
  } else if (activeQuickView === "all") {
    // Keep main default view strictly on Ranks 1–4 unless Watchlist chip is explicitly selected
    list = list.filter((item) => getRank(item) <= 4);
  }

  if (q) {
    list = list.filter((item) => {
      const hay = [
        item.title,
        item.summary,
        item.location,
        item.source,
        item.extractionMethod,
        ...(item.tags || []),
        ...(item.highlights?.perks || []),
        ...(item.highlights?.leaders || []),
        ...(item.highlights?.bullets || []),
        item.dossier?.company
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  return list;
}

function updateMetricsAndCounts() {
  const priorityPool = signals.filter((s) => getRank(s) <= 4);
  const byRank = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  signals.forEach((s) => {
    const r = getRank(s);
    if (byRank[r] !== undefined) byRank[r] += 1;
  });

  const setText = (sel, val) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = String(val);
  };

  setText("#metricSignals", priorityPool.length);
  setText("#metricTop10", Math.min(priorityPool.length, 10));
  setText("#metricTravel", byRank[1] + byRank[2]);
  setText("#metricOutreach", byRank[4]);
  setText("#countAll", priorityPool.length);
  setText("#countR1", byRank[1]);
  setText("#countR2", byRank[2]);
  setText("#countR3", byRank[3]);
  setText("#countR4", byRank[4]);
  setText("#countR5", byRank[5]);
}

// ---- TAB 1: Radar Board Rendering -----------------------------------------

function renderRadar() {
  updateMetricsAndCounts();
  const filtered = getFilteredSignals();

  if (filtered.length === 0) {
    newsStack.innerHTML = `
      <div class="empty-state">
        <h3>No opportunities match this filter</h3>
        <p>Clear your search query or switch back to All Lanes to view every verified opportunity from today's scan.</p>
        <button class="btn-primary-sm" type="button" data-reset-filters>Reset Filters</button>
      </div>
    `;
    return;
  }

  // Group into ordered priority lanes
  const groups = new Map();
  for (const item of filtered) {
    const rank = getRank(item);
    if (!groups.has(rank)) groups.set(rank, []);
    groups.get(rank).push(item);
  }

  let cardIndex = 0;
  let html = "";
  for (const [rank, groupItems] of groups.entries()) {
    const meta = RANK_META[rank] || RANK_META[5];
    html += `
      <section class="lane-section rank-${rank}">
        <div class="lane-section-head">
          <div class="lane-section-title">
            <span class="lane-badge rank-${rank}">${escapeHtml(meta.label)}</span>
            <h2>${escapeHtml(meta.name)}</h2>
          </div>
          <span class="lane-section-note">${escapeHtml(meta.note)} · ${groupItems.length}</span>
        </div>
        <div class="cards-grid">
          ${groupItems.map((signal) => renderCard(signal, cardIndex++)).join("")}
        </div>
      </section>
    `;
  }

  newsStack.innerHTML = html;
}

function renderTravelCostBox(signal) {
  const tp = signal.travelPlan;
  if (!tp) return "";

  const cov = tp.coverage || {};
  const flightCovered = cov.flight === "covered";
  const hotelCovered = cov.hotel === "covered";
  const passCovered = cov.pass === "covered";
  const isZeroCost = tp.estimatedOutOfPocketMinInr === 0 && tp.estimatedOutOfPocketMaxInr === 0;

  const flightPill = cov.flight === "not-needed"
    ? `<span class="cov-pill covered">Flight: Not needed</span>`
    : flightCovered
      ? `<span class="cov-pill covered">Flight: Sponsored ✓</span>`
      : `<span class="cov-pill">Flight: Self-funded</span>`;

  const hotelPill = cov.hotel === "not-needed"
    ? `<span class="cov-pill covered">Hotel: Not needed</span>`
    : hotelCovered
      ? `<span class="cov-pill covered">Hotel: Sponsored ✓</span>`
      : `<span class="cov-pill">Hotel: Self-funded</span>`;

  const passPill = passCovered
    ? `<span class="cov-pill covered">Pass: Free / Hosted ✓</span>`
    : tp.ticketPriceNote
      ? `<span class="cov-pill paid">Pass: ${escapeHtml(tp.ticketPriceNote)}</span>`
      : `<span class="cov-pill">Pass: Paid / Verify</span>`;

  const totalLabel = isZeroCost
    ? "₹0 travel & stay"
    : `Est. ${tp.estimatedOutOfPocketRange} (AMD · ${tp.nights}n)`;

  return `
    <div class="travel-cost-box">
      <div class="coverage-row">
        <div class="coverage-pills">
          ${flightPill}
          ${hotelPill}
          ${passPill}
        </div>
        <span class="est-total-badge ${isZeroCost ? "free" : ""}">${escapeHtml(totalLabel)}</span>
      </div>
      <div class="cost-grid">
        <div class="cost-line">
          <strong>Flights</strong>
          <span class="${flightCovered || cov.flight === "not-needed" ? "covered-text" : "mono"}">${escapeHtml(tp.flightStatus)}</span>
        </div>
        <div class="cost-line">
          <strong>Min Hotel</strong>
          <span class="${hotelCovered || cov.hotel === "not-needed" ? "covered-text" : ""}">${escapeHtml(tp.hotelStatus)}</span>
        </div>
      </div>
    </div>
  `;
}

function renderCard(signal, index) {
  const rank = getRank(signal);
  const score = getScore(signal);
  const saved = isLeadSaved(signal.id);
  const hl = signal.highlights || {};
  const perks = hl.perks || [];
  const leaders = hl.leaders || [];
  const bullets = hl.bullets || [];
  const funding = signal.priority?.signals?.funding || {};
  const tp = signal.travelPlan || null;
  const href = safeUrl(signal.sourceUrl);
  const applyHref = tp?.applyUrl && tp.applyUrl !== signal.sourceUrl ? safeUrl(tp.applyUrl) : "";
  const delay = Math.min(index * 45, 360);

  const fundingChip = rank === 4 && funding.amountDisplay
    ? `<span class="meta-chip funding">${escapeHtml(funding.amountDisplay)}${funding.series ? ` · Series ${escapeHtml(funding.series)}` : ""}</span>`
    : "";

  const perkChips = perks
    .map((perk) => `<span class="meta-chip perk">${escapeHtml(perk)}</span>`)
    .join("");

  const leadersBlock = leaders.length > 0
    ? `
      <div class="leaders-row">
        ${leaders.map((leader) => `<span class="leader-chip">${escapeHtml(leader)}</span>`).join("")}
      </div>
    `
    : "";

  const wrapperWarning = signal.linkIsWrapper
    ? `<p class="wrapper-note">Google News redirect link — search "${escapeHtml(signal.title.slice(0, 48))}" for the direct organizer page.</p>`
    : "";

  return `
    <article class="bezel-shell radar-card rank-${rank}" data-id="${escapeHtml(signal.id)}" style="animation-delay:${delay}ms">
      <div class="bezel-core">
        <div class="card-top-row">
          <div class="card-source-cluster">
            <span class="tech-pill">${escapeHtml(signal.extractionMethod || signal.sourceType || "Verified")}</span>
            <span class="source-name">${escapeHtml(signal.source)}</span>
          </div>
          <div class="score-cluster">
            <span class="score-pill" title="Priority score within lane">${escapeHtml(score)}/100</span>
            <button
              class="bookmark-btn ${saved ? "saved" : ""}"
              type="button"
              data-save-id="${escapeHtml(signal.id)}"
              title="${saved ? "Remove from saved" : "Save lead"}"
              aria-label="${saved ? "Remove from saved" : "Save lead"}"
            >
              <svg class="icon" viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4-6 4V4z" ${saved ? 'fill="currentColor"' : ""}/></svg>
            </button>
          </div>
        </div>

        <h3 class="card-title">${escapeHtml(signal.title)}</h3>
        <p class="card-summary">${escapeHtml(signal.summary)}</p>

        <div class="meta-chips">
          <span class="meta-chip mono">${escapeHtml(formatSignalDate(signal))}</span>
          <span class="meta-chip">${escapeHtml(tp?.venue ? `${signal.location} · ${tp.venue}` : (signal.location || "Global"))}</span>
          ${fundingChip}
          ${perkChips}
        </div>

        ${renderTravelCostBox(signal)}

        <div class="highlights-box">
          <div class="highlights-head">
            <span>Key highlights &amp; funding detail</span>
            <span>${escapeHtml(hl.travelNote || "")}</span>
          </div>
          <ul class="highlights-list">
            ${(bullets.length ? bullets : [signal.why || "Verified opportunity for HandiAds."])
              .map((b) => `<li>${escapeHtml(b)}</li>`)
              .join("")}
          </ul>
          ${leadersBlock}
        </div>

        ${wrapperWarning}

        <div class="card-actions">
          <div class="action-group">
            ${applyHref ? `<a class="btn-apply-sm" href="${applyHref}" target="_blank" rel="noopener noreferrer">${escapeHtml(tp.applyLabel || "Apply / Pass")} ↗</a>` : ""}
            ${href ? `<a class="btn-primary-sm" href="${href}" target="_blank" rel="noopener noreferrer">${tp?.coverage?.flight === "covered" && !applyHref ? "Apply Hosted Buyer ↗" : "Official Site ↗"}</a>` : ""}
            <button class="btn-subtle-sm" type="button" data-toggle-details="${escapeHtml(signal.id)}">
              ${rank === 4 ? "Dossier &amp; Pitch" : "Details"}
            </button>
          </div>
          <button class="btn-subtle-sm" type="button" data-create-content="${escapeHtml(signal.id)}">
            Create Reel
          </button>
        </div>

        <div class="card-drawer">
          ${renderCardDrawer(signal)}
        </div>
      </div>
    </article>
  `;
}

function renderCardDrawer(signal) {
  const reasons = signal.priority?.reasons || [];
  const nextMoves = signal.nextMoves || [];
  const outreach = signal.outreach || null;
  const dossier = signal.dossier || null;

  let outreachHtml = "";
  if (dossier || outreach) {
    const people = dossier?.people?.length ? dossier.people : outreach?.people || [];
    const emails = dossier?.emails || [];
    const channels = outreach?.channels || [];
    const opener = dossier?.conversationOpener || outreach?.pitchAngle || "";

    outreachHtml = `
      <div class="dossier-panel">
        <div class="drawer-block">
          <h4>${getRank(signal) === 4 ? "Company research dossier &amp; ad audit" : "Contacts &amp; speaker prep"}</h4>
          ${dossier?.website ? `<p><strong>Website:</strong> <a class="channel-pill" href="${safeUrl(dossier.website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(dossier.website.replace(/^https?:\/\//, ""))}</a> ${dossier.websiteConfidence < 50 ? "(unconfirmed name match)" : ""}</p>` : ""}
          ${dossier?.description ? `<p style="margin-top:6px">${escapeHtml(dossier.description)}</p>` : ""}
          ${emails.length ? `<p style="margin-top:6px"><strong>Public email:</strong> <span class="mono">${emails.map((e) => escapeHtml(e)).join(", ")}</span></p>` : ""}
          ${people.length ? `<p style="margin-top:6px"><strong>Key people:</strong> ${people.map((p) => `${escapeHtml(p.name)} (${escapeHtml(p.role)})`).join(" · ")}</p>` : ""}
        </div>

        ${channels.length ? `
          <div class="channel-links">
            ${channels
              .filter((c) => safeUrl(c.url))
              .map((c) => `<a class="channel-pill ${c.kind === "audit" ? "audit" : ""}" href="${safeUrl(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.label)} ↗</a>`)
              .join("")}
          </div>
        ` : ""}

        ${opener ? `
          <div class="drawer-block">
            <h4>Ready-to-send pitch opener</h4>
            <div class="pitch-box">${escapeHtml(opener)}</div>
            <div style="margin-top:8px">
              <button class="btn-subtle-sm" type="button" data-copy-text="${escapeHtml(opener)}">Copy Pitch DM</button>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  return `
    <div class="drawer-block">
      <h4>Why it matters for HandiAds</h4>
      <p>${escapeHtml(signal.why || signal.highlights?.whyHandiAds || "")}</p>
    </div>

    ${outreachHtml}

    <div class="drawer-block">
      <h4>Recommended next moves</h4>
      <ul class="drawer-list">
        ${nextMoves.map((move) => `<li>${escapeHtml(move)}</li>`).join("")}
      </ul>
    </div>

    <div class="drawer-block">
      <h4>Score breakdown (${escapeHtml(getScore(signal))}/100)</h4>
      <ul class="drawer-list">
        ${reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
      </ul>
    </div>
  `;
}

// ---- TAB 2: Growth Ops (100% Live Data-Driven) ----------------------------

function renderGrowthOps() {
  if (!growthGrid) return;

  const fundedLeads = signals.filter((s) => getRank(s) === 4);
  const travelLeads = signals
    .filter((s) => getRank(s) <= 2)
    .sort((a, b) => {
      const ta = a.eventStart ? new Date(a.eventStart).getTime() : Number.MAX_SAFE_INTEGER;
      const tb = b.eventStart ? new Date(b.eventStart).getTime() : Number.MAX_SAFE_INTEGER;
      return ta - tb;
    });
  const vipLeads = signals.filter((s) => getRank(s) === 3);

  const plan = feedPayload?.sourcePlan || {};
  const protocols = plan.protocolsUsed || {};
  const failed = feedPayload?.failedFeeds || [];

  growthGrid.innerHTML = `
    <!-- 1. Live Agency Sales Pipeline (Rank 4 Funded Leads) -->
    <section>
      <div class="ops-panel-head">
        <h2>Agency Pitch Pipeline (Newly Funded Startups)</h2>
        <span>${fundedLeads.length} live prospects with instant Meta &amp; Google Ad audit links</span>
      </div>
      ${fundedLeads.length ? `
        <div class="ops-grid-2">
          ${fundedLeads.map((lead) => {
            const funding = lead.priority?.signals?.funding || {};
            const opener = lead.dossier?.conversationOpener || lead.outreach?.pitchAngle || "";
            const metaAudit = lead.outreach?.channels?.find((c) => /meta ad/i.test(c.label));
            const googleAudit = lead.outreach?.channels?.find((c) => /google ads/i.test(c.label));
            const linkedinLink = lead.outreach?.channels?.find((c) => c.kind === "linkedin");
            return `
              <article class="bezel-shell">
                <div class="bezel-core">
                  <div class="card-top-row">
                    <span class="meta-chip funding">${escapeHtml(funding.amountDisplay || "Funded")}${funding.series ? ` · Series ${escapeHtml(funding.series)}` : ""}</span>
                    <span class="source-name">${escapeHtml(lead.location)} · ${escapeHtml(lead.source)}</span>
                  </div>
                  <h3 class="card-title">${escapeHtml(funding.company || lead.title)}</h3>
                  <p class="card-summary">${escapeHtml(lead.title)}</p>
                  ${lead.dossier?.emails?.length ? `<p class="mono" style="font-size:12px;color:var(--accent);margin:0 0 10px">Email: ${escapeHtml(lead.dossier.emails.join(", "))}</p>` : ""}
                  <div class="channel-links" style="margin-bottom:12px">
                    ${metaAudit ? `<a class="channel-pill audit" href="${safeUrl(metaAudit.url)}" target="_blank" rel="noopener noreferrer">Audit Meta Ads ↗</a>` : ""}
                    ${googleAudit ? `<a class="channel-pill audit" href="${safeUrl(googleAudit.url)}" target="_blank" rel="noopener noreferrer">Google Ads Check ↗</a>` : ""}
                    ${linkedinLink ? `<a class="channel-pill" href="${safeUrl(linkedinLink.url)}" target="_blank" rel="noopener noreferrer">Founder LinkedIn ↗</a>` : ""}
                    ${lead.dossier?.website ? `<a class="channel-pill" href="${safeUrl(lead.dossier.website)}" target="_blank" rel="noopener noreferrer">Website ↗</a>` : ""}
                  </div>
                  <div class="card-actions">
                    <button class="btn-primary-sm" type="button" data-copy-text="${escapeHtml(opener)}">Copy Founder Pitch DM</button>
                    <button class="btn-subtle-sm" type="button" data-create-content="${escapeHtml(lead.id)}">Turn into Reel</button>
                  </div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      ` : `<div class="empty-state"><h3>No funded leads in current scan</h3><p>Trigger a fresh scan to pull new Indian and global startup rounds.</p></div>`}
    </section>

    <!-- 2. Chronological Founder Travel Budget & Calendar (Rank 1 & Rank 2) -->
    <section>
      <div class="ops-panel-head">
        <h2>Founder Travel Calendar &amp; Budget (From Ahmedabad / Mumbai)</h2>
        <span>Exact flight timings, min hotel near exhibition venue &amp; direct apply links · ${travelLeads.length} events</span>
      </div>
      <div class="ops-timeline">
        ${travelLeads.map((ev) => {
          const tp = ev.travelPlan;
          const isZero = tp && tp.estimatedOutOfPocketMinInr === 0 && tp.estimatedOutOfPocketMaxInr === 0;
          const targetUrl = safeUrl(tp?.applyUrl || ev.sourceUrl);
          return `
            <div class="timeline-row">
              <div class="timeline-date">
                ${escapeHtml(formatSignalDate(ev))}
                ${tp ? `<div style="margin-top:4px"><span class="est-total-badge ${isZero ? "free" : ""}">${escapeHtml(isZero ? "₹0 Travel/Stay" : `Est. ${tp.estimatedOutOfPocketRange}`)}</span></div>` : ""}
              </div>
              <div class="timeline-info">
                <strong>
                  <span class="lane-badge rank-${getRank(ev)}" style="margin-right:8px">${escapeHtml(RANK_META[getRank(ev)].short)}</span>
                  ${escapeHtml(ev.title)}
                </strong>
                <span>${escapeHtml(tp?.venue ? `${ev.location} · ${tp.venue}` : ev.location)}</span>
                ${tp ? `<span style="display:block;margin-top:3px"><strong>Flights:</strong> ${escapeHtml(tp.flightStatus)}</span>` : ""}
                ${tp ? `<span style="display:block;margin-top:2px"><strong>Hotel:</strong> ${escapeHtml(tp.hotelStatus)}</span>` : ""}
              </div>
              <a class="${tp?.coverage?.flight === "covered" ? "btn-apply-sm" : "btn-subtle-sm"}" href="${targetUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(tp?.applyLabel || "Open")} ↗</a>
            </div>
          `;
        }).join("")}
      </div>
    </section>

    <!-- 3. VIP & Executive Rooms (Rank 3) -->
    <section>
      <div class="ops-panel-head">
        <h2>Executive &amp; Policy Rooms (Rank 3)</h2>
        <span>High-leverage conferences with MNC CEOs, VPs, and Government Heads</span>
      </div>
      <div class="ops-grid-2">
        ${vipLeads.map((ev) => `
          <article class="bezel-shell">
            <div class="bezel-core">
              <div class="card-top-row">
                <span class="lane-badge rank-3">${escapeHtml(formatSignalDate(ev))}</span>
                <span class="source-name">${escapeHtml(ev.location)}</span>
              </div>
              <h3 class="card-title">${escapeHtml(ev.title)}</h3>
              ${ev.highlights?.leaders?.length ? `
                <div class="leaders-row" style="margin:0 0 12px;padding:0;border:0">
                  ${ev.highlights.leaders.map((l) => `<span class="leader-chip">${escapeHtml(l)}</span>`).join("")}
                </div>
              ` : ""}
              <div class="card-actions">
                <a class="btn-primary-sm" href="${safeUrl(ev.sourceUrl)}" target="_blank" rel="noopener noreferrer">Official Summit ↗</a>
                ${ev.outreach?.channels?.[0] ? `<a class="btn-subtle-sm" href="${safeUrl(ev.outreach.channels[0].url)}" target="_blank" rel="noopener noreferrer">Speakers on LinkedIn ↗</a>` : ""}
              </div>
            </div>
          </article>
        `).join("")}
      </div>
    </section>

    <!-- 4. Live Multi-Protocol Data Engine Telemetry -->
    <section>
      <div class="ops-panel-head">
        <h2>Data Engine &amp; Technology Telemetry</h2>
        <span>Multi-protocol ingestion (JSON APIs + Schema.org JSON-LD + Next.js Hydration + Curated Calendars + RSS)</span>
      </div>
      <div class="telemetry-grid">
        <div class="telemetry-card">
          <strong>${escapeHtml(feedPayload?.searchedFeeds || 0)}</strong>
          <span>Live feeds &amp; official sources scanned</span>
        </div>
        <div class="telemetry-card">
          <strong>${escapeHtml(plan.fetchedSignals || 0)} → ${escapeHtml(plan.finalItems || signals.length)}</strong>
          <span>Raw signals filtered down to elite ranked leads</span>
        </div>
        <div class="telemetry-card">
          <strong>${escapeHtml(failed.length)}</strong>
          <span>Sources unavailable on latest run</span>
        </div>
      </div>

      <div class="bezel-shell" style="margin-top:14px">
        <div class="bezel-core">
          <div class="drawer-block">
            <h4>Active extraction protocols delivering today's leads</h4>
            <div class="meta-chips" style="margin:8px 0 0">
              ${Object.entries(protocols).map(([proto, count]) => `
                <span class="tech-pill">${escapeHtml(proto)}: <strong style="margin-left:5px;color:var(--accent)">${escapeHtml(count)}</strong></span>
              `).join("") || `<span class="tech-pill">Waiting for telemetry</span>`}
            </div>
            ${failed.length ? `<p style="margin-top:12px;font-size:12.5px;color:var(--rank-3)">Temporary upstream errors on last run: ${failed.map((f) => escapeHtml(f.name)).join(", ")}</p>` : ""}
          </div>
        </div>
      </div>
    </section>
  `;
}

// ---- TAB 3: Content Studio (Fact-Grounded, Non-AI-Slop) -------------------

function populateContentSelector() {
  if (!contentSignal) return;
  const previous = contentSignal.value;
  const ordered = [...signals]
    .filter((s) => getRank(s) <= 4)
    .sort((a, b) => getRank(a) - getRank(b) || getScore(b) - getScore(a));

  contentSignal.innerHTML = ordered
    .map((s) => `<option value="${escapeHtml(s.id)}">[R${getRank(s)} · ${getScore(s)}] ${escapeHtml(s.title.slice(0, 72))}</option>`)
    .join("");

  if (previous && ordered.some((s) => s.id === previous)) {
    contentSignal.value = previous;
  }
}

function buildContentPack(signal, format, tone) {
  const rank = getRank(signal);
  const hl = signal.highlights || {};
  const bullets = hl.bullets || [];
  const perks = hl.perks || [];
  const leaders = hl.leaders || [];
  const funding = signal.priority?.signals?.funding || {};
  const dateText = formatSignalDate(signal);
  const shortTitle = signal.title.replace(/\s*\|\s*.*$/, "").trim();
  const fact1 = bullets[0] || signal.summary;
  const fact2 = bullets[1] || hl.whyHandiAds || signal.why;

  // Tailored 3-second hooks by lane + tone
  const hookPools = {
    1: [
      `You don't need a ₹5L travel budget to get in international founder rooms — ${shortTitle} covers ${perks.join(" + ") || "funded travel"}.`,
      `Most Indian agency founders ignore funded global programs. Here's one open right now: ${shortTitle}.`,
      `Stop paying full price for global conferences until you check funded cohorts like ${shortTitle}.`
    ],
    2: [
      `${shortTitle} is ${hl.travelNote?.toLowerCase() || "a short flight from Gujarat"} — and here is why we're tracking it at HandiAds.`,
      `One 3-hour flight from Ahmedabad puts you in front of ${hl.scale || "thousands of founders & investors"} at ${shortTitle}.`,
      `Why I'm putting ${shortTitle} (${signal.location}) on our founder travel calendar for ${dateText}.`
    ],
    3: [
      `${leaders[0] || "Top global tech executives"} are gathering at ${shortTitle} (${dateText}) — here's the real marketing signal.`,
      `What happens when ${leaders.slice(0, 2).join(" & ") || "enterprise AI leaders"} share one stage at ${shortTitle}?`,
      `If you run paid ads in 2027, pay attention to what's coming out of ${shortTitle}.`
    ],
    4: [
      `${funding.company || "This startup"} just raised ${funding.amountDisplay || "fresh capital"} — here is the exact 90-day ad playbook they'll run next.`,
      `Breaking down ${funding.company || shortTitle}'s ${funding.amountDisplay || "new"} raise through a performance marketer's lens.`,
      `When an Indian startup closes ${funding.amountDisplay || "a big round"}, ad spend scales fast — unless they miss this one funnel leak.`
    ]
  };

  const hooks = hookPools[rank] || hookPools[2];
  const primaryHook = hooks[variationSeed % hooks.length];

  const angleLead = {
    founder: `As a founder building HandiAds out of Gujarat, I scan these signals every morning for distribution, not headlines.`,
    teardown: `Looking at this strictly through CAC, creative velocity, and funnel conversion — here's where real ad budgets shift next.`,
    travel: `Here is our exact founder prep checklist before booking a seat or applying: verify dates, map 10 meetings, film daily proof.`,
    advisory: `If you're a D2C or SaaS brand planning next quarter's ad spend, this changes how you should budget.`
  }[tone] || "";

  if (format === "linkedin") {
    const postBody = [
      primaryHook,
      "",
      `The concrete details (${dateText} · ${signal.location}):`,
      `• ${fact1}`,
      `• ${fact2}`,
      leaders.length ? `• Decision makers in the room: ${leaders.slice(0, 3).join(", ")}` : "",
      "",
      angleLead,
      "",
      rank === 4
        ? `At HandiAds, whenever a ${funding.indiaBased ? "homegrown Indian" : "fast-scaling"} company like ${funding.company || "this"} closes ${funding.amountDisplay || "a round"}, we audit two things immediately: creative testing cadence in Meta Ad Library and landing-page message match.`
        : `Our 3-step filter at HandiAds before committing founder time: (1) direct cost vs. sponsored support, (2) confirmed decision-makers attending, (3) 10 booked meetings before boarding.`,
      "",
      `Source: ${signal.sourceUrl}`,
      "",
      `Are you tracking ${rank === 4 ? "post-funding acquisition plays" : "high-ROI founder rooms"} for 2027? Drop a comment if you want our checklist.`
    ]
      .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
      .join("\n");

    return {
      mode: "linkedin",
      headline: `LinkedIn Founder Post · ${shortTitle}`,
      hooks,
      primaryText: postBody,
      caption: postBody
    };
  }

  if (format === "carousel") {
    const slides = [
      { label: "Slide 1 · Cover", title: primaryHook, note: "Bold high-contrast text over dark canvas + HandiAds mark." },
      { label: "Slide 2 · The Signal", title: shortTitle, note: `${dateText} · ${signal.location}. ${fact1}` },
      { label: "Slide 3 · Why It Matters", title: "The business leverage", note: `${fact2}` },
      {
        label: "Slide 4 · Playbook",
        title: rank === 4 ? "What we'd audit first" : "Founder action checklist",
        note: (signal.nextMoves || []).slice(0, 2).join(" ")
      },
      {
        label: "Slide 5 · CTA",
        title: "Save this for your Q1/Q2 roadmap",
        note: "Follow @handiads for daily founder radar breakdowns & performance ad teardowns."
      }
    ];
    const caption = `${primaryHook}\n\nSwipe through the 5-slide breakdown of ${shortTitle} (${signal.location}).\n\nSave this post if you're planning growth moves for 2027.\n\n#HandiAds #PerformanceMarketing #FounderRadar #IndianStartups`;
    return { mode: "carousel", headline: `5-Slide Carousel · ${shortTitle}`, hooks, slides, caption };
  }

  // Default: 35-second Instagram Reel
  const beats = [
    { time: "0:00–0:04", title: "Hook (Face to camera + screen pop)", text: primaryHook },
    { time: "0:04–0:12", title: "Proof & Specifics (Show official page)", text: `Show ${signal.source} on screen. Read exact fact: ${fact1}` },
    { time: "0:12–0:22", title: "Founder / Agency Angle", text: `${angleLead} ${fact2}` },
    {
      time: "0:22–0:30",
      title: "Concrete Next Move",
      text: (signal.nextMoves || [])[0] || "Verify eligibility and map out 10 decision-maker meetings before committing."
    },
    {
      time: "0:30–0:35",
      title: "Tight CTA",
      text: `Comment "RADAR" if you want the direct official link to ${shortTitle}.`
    }
  ];

  const fullScript = beats.map((b) => `[${b.time}] ${b.title}\n${b.text}`).join("\n\n");
  const caption = `${primaryHook}\n\nDetails:\n• ${fact1}\n• ${dateText} · ${signal.location}\n\nComment "RADAR" and I'll DM you the official link.\n\n#HandiAds #PerformanceMarketing #GujaratFounders #StartupGrowth`;

  return { mode: "reel", headline: `35s Instagram Reel · ${shortTitle}`, hooks, beats, primaryText: fullScript, caption };
}

function renderContentStudio() {
  if (!postOutput) return;
  const selected = signals.find((s) => s.id === contentSignal?.value) || signals[0];
  if (!selected) {
    postOutput.innerHTML = `<div class="empty-state"><h3>No live leads loaded yet</h3><p>Wait for the feed to load to build fact-grounded scripts.</p></div>`;
    return;
  }

  const tone = contentTone?.value || "founder";
  const pack = buildContentPack(selected, activeFormat, tone);

  let bodyHtml = "";
  if (pack.mode === "reel") {
    bodyHtml = `
      <div class="bezel-shell">
        <div class="bezel-core">
          <div class="script-block-head">
            <h3>${escapeHtml(pack.headline)}</h3>
            <button class="btn-primary-sm" type="button" data-copy-text="${escapeHtml(pack.primaryText)}">Copy Script</button>
          </div>
          <div class="beat-list">
            ${pack.beats.map((b) => `
              <div class="beat-row">
                <span class="beat-time">${escapeHtml(b.time)}</span>
                <div class="beat-copy">
                  <strong>${escapeHtml(b.title)}</strong>
                  <span>${escapeHtml(b.text)}</span>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  } else if (pack.mode === "carousel") {
    const copySlides = pack.slides.map((s) => `${s.label}\n${s.title}\n${s.note}`).join("\n\n");
    bodyHtml = `
      <div class="bezel-shell">
        <div class="bezel-core">
          <div class="script-block-head">
            <h3>${escapeHtml(pack.headline)}</h3>
            <button class="btn-primary-sm" type="button" data-copy-text="${escapeHtml(copySlides)}">Copy All Slides</button>
          </div>
          <div class="beat-list">
            ${pack.slides.map((s) => `
              <div class="beat-row" style="grid-template-columns:125px minmax(0,1fr)">
                <span class="beat-time">${escapeHtml(s.label)}</span>
                <div class="beat-copy">
                  <strong>${escapeHtml(s.title)}</strong>
                  <span>${escapeHtml(s.note)}</span>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="bezel-shell">
        <div class="bezel-core">
          <div class="script-block-head">
            <h3>${escapeHtml(pack.headline)}</h3>
            <button class="btn-primary-sm" type="button" data-copy-text="${escapeHtml(pack.primaryText)}">Copy LinkedIn Post</button>
          </div>
          <pre class="script-pre">${escapeHtml(pack.primaryText)}</pre>
        </div>
      </div>
    `;
  }

  postOutput.innerHTML = `
    <div class="bezel-shell">
      <div class="bezel-core">
        <div class="script-block-head">
          <h3>Alternative 3-second hooks</h3>
          <span class="tech-pill">Rank ${getRank(selected)} · ${escapeHtml(selected.location)}</span>
        </div>
        <ul class="highlights-list">
          ${pack.hooks.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
        </ul>
      </div>
    </div>

    ${bodyHtml}

    <div class="bezel-shell">
      <div class="bezel-core">
        <div class="script-block-head">
          <h3>Ready-to-paste caption</h3>
          <button class="btn-subtle-sm" type="button" data-copy-text="${escapeHtml(pack.caption)}">Copy Caption</button>
        </div>
        <pre class="script-pre">${escapeHtml(pack.caption)}</pre>
      </div>
    </div>
  `;
}

// ---- TAB 4: Saved Leads ---------------------------------------------------

function renderSavedLeads() {
  if (!savedList) return;
  const q = (savedSearch?.value || "").trim().toLowerCase();
  const leads = getSavedLeads().filter((lead) =>
    [lead.title, lead.summary, lead.source, lead.location]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q)
  );

  if (leads.length === 0) {
    savedList.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <h3>${q ? "No saved leads match your search" : "No saved leads yet"}</h3>
        <p>${q ? "Try a different keyword." : "Click the bookmark icon on any Radar card to shortlist sponsored trips, VIP events, or funded companies."}</p>
      </div>
    `;
    return;
  }

  savedList.innerHTML = leads
    .map((lead) => `
      <article class="bezel-shell">
        <div class="bezel-core">
          <div class="card-top-row">
            <span class="lane-badge rank-${lead.rank || 5}">${escapeHtml(RANK_META[lead.rank || 5]?.label || "Saved")} · ${escapeHtml(lead.score || 0)}/100</span>
            <span class="source-name">Saved ${new Date(lead.savedAt).toLocaleDateString("en-IN")}</span>
          </div>
          <h3 class="card-title">${escapeHtml(lead.title)}</h3>
          <p class="card-summary">${escapeHtml(lead.summary)}</p>
          <div class="meta-chips">
            <span class="meta-chip">${escapeHtml(lead.location || "Global")}</span>
            <span class="meta-chip mono">${escapeHtml(lead.date || "")}</span>
            <span class="meta-chip">${escapeHtml(lead.source || "")}</span>
          </div>
          <div class="card-actions">
            <a class="btn-primary-sm" href="${safeUrl(lead.sourceUrl)}" target="_blank" rel="noopener noreferrer">Open Official ↗</a>
            <button class="btn-subtle-sm" type="button" data-delete-id="${escapeHtml(lead.id)}">Remove</button>
          </div>
        </div>
      </article>
    `)
    .join("");
}

// ---- Navigation & Events --------------------------------------------------

function switchSection(sectionName) {
  activeSection = sectionName;
  document.querySelectorAll(".nav-pill").forEach((btn) => {
    const isTarget = btn.dataset.section === sectionName;
    btn.classList.toggle("active", isTarget);
    btn.setAttribute("aria-selected", String(isTarget));
  });
  document.querySelectorAll(".section-view").forEach((view) => {
    view.classList.toggle("active", view.id === `${sectionName}Section`);
  });

  const copy = SECTION_COPY[sectionName] || SECTION_COPY.radar;
  if (sectionTitle) sectionTitle.textContent = copy.title;
  if (sectionSubtitle) sectionSubtitle.textContent = copy.sub;

  if (sectionName === "growth") renderGrowthOps();
  if (sectionName === "content") renderContentStudio();
  if (sectionName === "saved") renderSavedLeads();
  window.scrollTo({ top: 0, behavior: "auto" });
}

document.addEventListener("click", (event) => {
  const navBtn = event.target.closest(".nav-pill[data-section]");
  if (navBtn) {
    switchSection(navBtn.dataset.section);
    return;
  }

  if (event.target.closest("[data-nav-brand]")) {
    event.preventDefault();
    switchSection("radar");
    return;
  }

  const kpiBtn = event.target.closest(".kpi-tile[data-quick-view]");
  if (kpiBtn) {
    activeQuickView = kpiBtn.dataset.quickView;
    activeLane = "all";
    document.querySelectorAll(".kpi-tile").forEach((b) => b.classList.toggle("active", b === kpiBtn));
    document.querySelectorAll(".lane-chip").forEach((c) => c.classList.toggle("active", c.dataset.lane === "all"));
    if (activeSection !== "radar") switchSection("radar");
    renderRadar();
    return;
  }

  const laneChip = event.target.closest(".lane-chip[data-lane]");
  if (laneChip) {
    activeLane = laneChip.dataset.lane;
    activeQuickView = "all";
    document.querySelectorAll(".lane-chip").forEach((c) => c.classList.toggle("active", c === laneChip));
    document.querySelectorAll(".kpi-tile").forEach((b) => b.classList.toggle("active", b.dataset.quickView === "all"));
    renderRadar();
    return;
  }

  const saveBtn = event.target.closest("[data-save-id]");
  if (saveBtn) {
    toggleSaveLead(saveBtn.dataset.saveId);
    return;
  }

  const delBtn = event.target.closest("[data-delete-id]");
  if (delBtn) {
    toggleSaveLead(delBtn.dataset.deleteId);
    return;
  }

  const toggleBtn = event.target.closest("[data-toggle-details]");
  if (toggleBtn) {
    const card = toggleBtn.closest(".radar-card");
    if (card) {
      const expanded = card.classList.toggle("expanded");
      toggleBtn.textContent = expanded ? "Hide Details" : getRank(signals.find((s) => s.id === card.dataset.id)) === 4 ? "Dossier & Pitch" : "Details";
    }
    return;
  }

  const createBtn = event.target.closest("[data-create-content]");
  if (createBtn) {
    const targetId = createBtn.dataset.createContent;
    if (contentSignal) contentSignal.value = targetId;
    switchSection("content");
    renderContentStudio();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  const copyBtn = event.target.closest("[data-copy-text]");
  if (copyBtn) {
    copyText(copyBtn.dataset.copyText, "Copied to clipboard");
    return;
  }

  const segBtn = event.target.closest(".seg-btn[data-format]");
  if (segBtn) {
    activeFormat = segBtn.dataset.format;
    document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b === segBtn));
    renderContentStudio();
    return;
  }

  if (event.target.closest("[data-reset-filters]")) {
    activeLane = "all";
    activeQuickView = "all";
    searchQuery = "";
    if (radarSearch) radarSearch.value = "";
    document.querySelectorAll(".lane-chip").forEach((c) => c.classList.toggle("active", c.dataset.lane === "all"));
    document.querySelectorAll(".kpi-tile").forEach((b) => b.classList.toggle("active", b.dataset.quickView === "all"));
    renderRadar();
  }
});

document.querySelector("#themeToggleBtn")?.addEventListener("click", toggleTheme);

document.querySelector("#refreshBtn")?.addEventListener("click", () => {
  window.open(REFRESH_WORKFLOW_URL, "_blank", "noopener,noreferrer");
  showToast("Opened GitHub Actions scanner");
});

radarSearch?.addEventListener("input", (event) => {
  searchQuery = event.target.value || "";
  renderRadar();
});

savedSearch?.addEventListener("input", renderSavedLeads);

contentSignal?.addEventListener("change", () => {
  variationSeed = 0;
  renderContentStudio();
});

contentTone?.addEventListener("change", () => {
  variationSeed = 0;
  renderContentStudio();
});

document.querySelector("#generatePostBtn")?.addEventListener("click", () => {
  variationSeed += 1;
  renderContentStudio();
  showToast("Updated hooks and script angle");
});

document.querySelector("#exportSavedBtn")?.addEventListener("click", () => {
  const leads = getSavedLeads();
  if (leads.length === 0) {
    showToast("No saved leads to export");
    return;
  }
  const blob = new Blob([JSON.stringify(leads, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `handiads-saved-leads-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Exported saved leads JSON");
});

// ---- Live Feed Loader -----------------------------------------------------

async function loadDailyFeed() {
  try {
    const response = await fetch(`data/daily-feed.json?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.items)) throw new Error("Invalid feed schema");

    feedPayload = payload;
    signals = payload.items;

    const generatedAt = new Date(payload.generatedAt);
    const ageHours = (Date.now() - generatedAt.getTime()) / (1000 * 60 * 60);
    const isStale = ageHours > 36;

    if (feedStatus) {
      feedStatus.classList.toggle("stale", isStale);
      const timeStr = generatedAt.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
      feedStatus.innerHTML = `
        <span class="pulse-dot"></span>
        <span>${isStale ? "Feed stale" : "Live engine"} · ${escapeHtml(timeStr)} IST · ${escapeHtml(payload.searchedFeeds || 0)} sources</span>
      `;
    }
  } catch (error) {
    if (feedStatus) {
      feedStatus.classList.add("stale");
      feedStatus.innerHTML = `
        <span class="pulse-dot"></span>
        <span>Unable to load daily-feed.json — run local server or open hosted site</span>
      `;
    }
  } finally {
    updateSavedBadge();
    populateContentSelector();
    renderRadar();
    renderGrowthOps();
    renderContentStudio();
    renderSavedLeads();
  }
}

initTheme();
loadDailyFeed();
