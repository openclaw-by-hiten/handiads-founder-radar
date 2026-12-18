// Extracts crisp, scannable, factual Event Highlights for every card so the founder
// understands perks, travel logistics from Gujarat, VIPs in the room, and key takeaways
// in 3 seconds — with zero generic AI boilerplate or nav-menu leakage.

import { includesAny } from "./match.mjs";
import { looksLikeSentence } from "./dossier.mjs";

const ACRONYMS = new Set(["AI", "CEO", "CTO", "CMO", "CPO", "CFO", "COO", "VP", "SVP", "EVP", "VC", "VCs", "MNC", "UN", "UAE", "USA", "UK", "IT", "SaaS", "D2C", "CAC", "ROI", "AWS", "GTC", "GFF"]);

function formatRoleLabel(str) {
  return String(str || "")
    .trim()
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase().replace(/[^A-Z]/g, "");
      if (ACRONYMS.has(upper)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

function formatShortDateRange(startIso, endIso) {
  if (!startIso) return "";
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return "";
  const end = endIso ? new Date(endIso) : start;
  const opts = { day: "numeric", month: "short" };
  const from = start.toLocaleDateString("en-IN", opts);
  const to = !Number.isNaN(end.getTime()) ? end.toLocaleDateString("en-IN", opts) : from;
  const year = start.getFullYear();
  return from === to ? `${from} ${year}` : `${from} – ${to}, ${year}`;
}

export function extractPerkBadges(item, priority) {
  const sponsorshipLevel = priority.signals?.sponsorship?.level || "none";
  const headlineAndSummary = `${item.title || ""} ${item.summary || ""}`.toLowerCase();
  const isSponsored = sponsorshipLevel !== "none";
  // Only inspect deep page body for hotel/flight perks when the item is genuinely sponsored,
  // so regular conference "book your hotel block" logistics never show false Hotel badges.
  const probe = isSponsored
    ? `${headlineAndSummary} ${(item.searchText || "").slice(0, 2600).toLowerCase()}`
    : headlineAndSummary;

  const perks = [];
  if (isSponsored && includesAny(probe, ["hosted buyer", "hosted buyers", "hosted founder", "hosted executive"])) {
    perks.push("Hosted Buyer");
  }
  if (isSponsored && includesAny(probe, ["trade mission", "business delegation", "startup delegation", "sponsored booth", "exhibitor subsidy"])) {
    perks.push("Delegation / Booth");
  }
  if (isSponsored && includesAny(probe, ["airfare", "flight included", "flights covered", "return airfare", "round-trip airfare", "air ticket", "travel grant", "travel stipend"])) {
    perks.push("Flights / Travel Grant");
  }
  if (isSponsored && includesAny(probe, ["hotel", "accommodation", "lodging", "stay covered", "boarding and lodging", "fully hosted"])) {
    perks.push("Hotel Stay");
  }
  if (isSponsored && includesAny(probe, ["meals provided", "food covered", "boarding", "stipend provided", "monthly stipend"])) {
    perks.push("Meals / Stipend");
  }
  if (includesAny(probe, ["complimentary pass", "free delegate pass", "delegate pass included", "no cost to attend"])) {
    perks.push("Free Pass");
  }
  if (includesAny(headlineAndSummary, ["grant", "equity-free", "prize pool", "cloud credits", "startup credits", "$50,000", "$100,000"])) {
    perks.push("Grant / Credits");
  }
  if (perks.length === 0 && sponsorshipLevel === "full") {
    perks.push("Fully Funded");
  } else if (perks.length === 0 && sponsorshipLevel === "partial") {
    perks.push("Partial Support");
  }

  return [...new Set(perks)].slice(0, 4);
}

export function buildTravelNote(item, priority) {
  if (priority.rank === 4) {
    return priority.signals?.funding?.indiaBased
      ? "Remote pitch · India timezone"
      : "Remote pitch · International brand";
  }
  const tier = priority.signals?.reach?.tier || "far";
  switch (tier) {
    case "home":
      return "Gujarat local · Zero flight cost";
    case "india":
      return "Domestic from Ahmedabad (~1.5–2.5h flight)";
    case "near":
      return "Short direct flight from Ahmedabad/Mumbai (~3–4.5h)";
    case "medium":
      return "Asia-Pacific medium-haul (~6–8h flight)";
    case "remote":
      return "Online / Virtual · Zero travel cost";
    default:
      return priority.rank === 1
        ? "International · Organiser-funded support"
        : "Long-haul international · VIP networking room";
  }
}

export function extractLeaderSignals(item, priority) {
  const leaders = [];
  const vip = priority.signals?.vip || {};

  const pushUnique = (label) => {
    const clean = String(label || "").trim();
    if (clean.length < 3) return;
    const lower = clean.toLowerCase();
    // Skip duplicates where a shorter name is already inside a richer "Name (Role)" entry
    if (leaders.some((l) => l.toLowerCase().includes(lower) || lower.includes(l.toLowerCase()))) return;
    leaders.push(clean);
  };

  for (const speaker of item.hintSpeakers || []) pushUnique(speaker);
  for (const name of vip.names || []) pushUnique(formatRoleLabel(name));
  for (const speaker of item.structuredSpeakers || []) pushUnique(speaker);
  for (const role of vip.roles || []) {
    const cleaned = role.replace(/\bof$/i, "").trim();
    if (cleaned.length >= 3) pushUnique(formatRoleLabel(cleaned));
  }

  return leaders.slice(0, 4);
}

function extractScaleSignal(text) {
  const matches = [...String(text || "").matchAll(/\b(\d{1,3}(?:,\d{3})+|\d+\+?)\s+(attendees|entrepreneurs|startups|founders|investors|exhibitors|speakers|delegates|leaders|developers|countries)\b/gi)];
  for (const match of matches) {
    const num = Number(match[1].replace(/[,+]/g, ""));
    // Never mistake years like "2026 speakers" or "2027 attendees" for event attendance!
    if (num >= 2020 && num <= 2035 && !match[1].includes(",") && !match[1].includes("+")) continue;
    if (num < 50 && !["countries"].includes(match[2].toLowerCase())) continue;
    return `${match[1]} ${match[2].toLowerCase()}`;
  }
  return "";
}

function extractBestFacts(item) {
  const candidates = [];
  if (item.summary && item.summary.length >= 42) {
    candidates.push(...item.summary.split(/(?<=[.!?])\s+/));
  }
  if (item.searchText) {
    const body = item.searchText.slice(0, 1800);
    candidates.push(...body.split(/(?<=[.!?])\s+/));
  }

  const clean = candidates
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => looksLikeSentence(s) && s.length <= 200)
    .filter((s) => !/cookie|privacy|javascript|skip to|terms of use|subscribe|watch .* on demand|badge|media assets|become a speaker|volunteer faq/i.test(s));

  const highSignal = clean.filter((s) =>
    includesAny(s.toLowerCase(), [
      "fully funded", "hotel", "airfare", "flight", "stipend", "grant", "keynote",
      "founder", "startup", "investor", "marketing", "customer experience", "commerce",
      "ai", "accelerator", "cohort", "apply", "deadline", "raised", "series"
    ])
  );

  return (highSignal.length > 0 ? highSignal : clean).slice(0, 2);
}

export function buildEventHighlights(item, priority) {
  const perks = extractPerkBadges(item, priority);
  const travelNote = buildTravelNote(item, priority);
  const leaders = extractLeaderSignals(item, priority);
  const dateRange = formatShortDateRange(item.eventStart, item.eventEnd);
  const scale = extractScaleSignal(`${item.summary || ""} ${(item.searchText || "").slice(0, 1600)}`);
  const bullets = [];

  if (priority.rank === 4) {
    const funding = priority.signals?.funding || {};
    const amt = funding.amountDisplay || (funding.amountUsd ? `$${Number((funding.amountUsd / 1e6).toFixed(1))}M` : "Fresh round");
    bullets.push(`Closed ${amt}${funding.series ? ` (Series ${funding.series})` : ""}${funding.company ? ` — ${funding.company}` : ""}.`);
    if (funding.investors?.length) {
      bullets.push(`Backed by ${funding.investors.map(formatRoleLabel).join(", ")}.`);
    }
    const facts = extractBestFacts(item);
    if (facts[0]) {
      bullets.push(facts[0]);
    } else {
      bullets.push("First 90 days post-funding is peak paid-acquisition agency hiring window.");
    }
  } else {
    if (perks.length > 0) {
      bullets.push(`Covered perks: ${perks.join(" · ")}.`);
    }
    if (dateRange || (item.location && item.location !== "Global")) {
      const parts = [
        dateRange || "",
        item.location && item.location !== "Global" ? item.location : "",
        scale ? `${scale}` : ""
      ].filter(Boolean);
      if (parts.length > 0) bullets.push(parts.join(" · "));
    }
    if (leaders.length > 0) {
      bullets.push(`In the room: ${leaders.slice(0, 3).join(", ")}.`);
    }
    const facts = extractBestFacts(item);
    for (const fact of facts) {
      if (bullets.length >= 3) break;
      const head = fact.toLowerCase().slice(0, 32);
      if (!bullets.some((b) => b.toLowerCase().includes(head))) {
        bullets.push(fact);
      }
    }
  }

  let whyHandiAds = "";
  switch (priority.rank) {
    case 1:
      whyHandiAds = "Organiser covers key travel/stay costs — high-leverage international exposure for HandiAds with minimal cash outlay.";
      break;
    case 2:
      whyHandiAds = `Short reach from Gujarat to ${item.location || "regional hub"} — practical for booking 10+ live founder & investor meetings.`;
      break;
    case 3:
      whyHandiAds = `Senior decision-maker room (${leaders[0] || "C-suite & policy leaders"}) — ideal for enterprise positioning & authority Reels.`;
      break;
    case 4:
      whyHandiAds = `Newly funded ${priority.signals?.funding?.indiaBased ? "Indian" : "growth"} brand — run a quick Meta/Google ad audit and send a sharp founder pitch.`;
      break;
    default:
      whyHandiAds = "Actionable ad-tech or AI signal worth turning into a client alert or founder breakdown.";
  }

  return {
    perks,
    travelNote,
    leaders,
    scale,
    bullets: bullets.slice(0, 3),
    whyHandiAds
  };
}
