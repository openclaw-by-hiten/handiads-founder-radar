// HandiAds 4-Lane Priority Engine — Exact Founder Sequence:
//
//   Rank 1  Sponsored Trips (Hotel Stay / Flights / Travel Grants / Funded Delegates)
//   Rank 2  Near India / Low Travel Cost (Gujarat -> India -> UAE, Qatar, Singapore, Gulf)
//   Rank 3  MNC VIPs, Executive Leaders & Country Presidents / Heads of State (Role-based!)
//   Rank 4  Funding Outreach (Newly Funded Startups to Pitch Performance Marketing)
//   Rank 5  Watchlist (High-signal Ad Tech / AI / Global Startup Opportunities)
//
// Each card lands in exactly one lane based on its strongest qualifying signal; the 0-100
// score orders items *within* each lane and never double-counts the same evidence.

import { includesAny, matchedTerms, contentText, routingText } from "./match.mjs";

export const RANK_DEFINITIONS = {
  1: { key: "sponsored", label: "Rank 1", name: "Sponsored Trips (Hotel & Flight)" },
  2: { key: "reachable", label: "Rank 2", name: "Near India (Low Travel Cost)" },
  3: { key: "vip-leaders", label: "Rank 3", name: "MNC VIPs & Heads of State" },
  4: { key: "funding-outreach", label: "Rank 4", name: "Funded Startups (Pitch Leads)" },
  5: { key: "watchlist", label: "Watchlist", name: "Ad Tech & Global Watchlist" }
};

export const gujaratTerms = [
  "gujarat", "ahmedabad", "gandhinagar", "surat", "rajkot", "vadodara", "gift city", "gift-city"
];

export const indiaTerms = [
  "india", "indian", "bengaluru", "bangalore", "mumbai", "new delhi", "delhi", "hyderabad",
  "chennai", "pune", "kolkata", "noida", "gurugram", "gurgaon", "jaipur", "kochi", "chandigarh"
];

export const nearIndiaTerms = [
  "uae", "dubai", "abu dhabi", "sharjah", "singapore", "sri lanka", "colombo", "nepal",
  "kathmandu", "bangladesh", "dhaka", "qatar", "doha", "oman", "muscat", "bahrain", "manama",
  "kuwait", "saudi arabia", "riyadh", "jeddah", "maldives"
];

export const mediumDistanceTerms = [
  "japan", "tokyo", "osaka", "kyoto", "thailand", "bangkok", "malaysia", "kuala lumpur",
  "vietnam", "hanoi", "ho chi minh", "indonesia", "jakarta", "bali", "south korea", "seoul",
  "hong kong", "taiwan", "taipei", "philippines", "manila"
];

export const remoteTerms = ["online", "virtual", "webinar", "livestream", "remote event"];

// Specific trip-funding phrases (bare "sponsored" is deliberately excluded so "sponsored by X"
// corporate branding does not masquerade as paid founder travel).
export const fullSponsorshipTerms = [
  "fully funded", "fully-funded", "all expenses paid", "all-expenses-paid", "fully sponsored",
  "fully hosted", "100% sponsored", "expenses covered", "travel grant", "travel stipend",
  "airfare covered", "round-trip airfare", "return airfare", "flight included", "flights covered",
  "flight ticket", "air ticket covered", "travel and accommodation", "accommodation covered",
  "accommodation provided", "hotel provided", "hotel stay", "hotel accommodation",
  "lodging covered", "stay covered", "boarding and lodging", "sponsored delegate",
  "hosted buyer", "hosted buyers", "hosted founder", "hosted executive", "sponsored booth",
  "exhibitor subsidy", "airfare subsidy", "trade mission", "business delegation", "startup delegation",
  "delegate pass included", "fully covered", "no cost to attend"
];

const unambiguousSponsorshipTerms = [
  "fully funded", "fully-funded", "all expenses paid", "all-expenses-paid", "fully sponsored",
  "fully hosted", "100% sponsored", "travel grant", "travel stipend", "airfare covered",
  "round-trip airfare", "return airfare", "flight included", "flights covered",
  "hosted buyer", "hosted buyers", "hosted founder", "sponsored booth", "exhibitor subsidy",
  "travel and accommodation covered", "travel and accommodation provided",
  "sponsored delegate", "no cost to attend"
];

export const partialSponsorshipTerms = [
  "partially funded", "partly funded", "partial sponsorship", "partially sponsored",
  "travel support", "accommodation support", "food covered", "meals provided",
  "local transport covered", "subsidised", "subsidized", "complimentary pass",
  "free delegate pass", "equity-free grant", "grant funding", "up to $50,000", "up to $100,000"
];

// Tier A: Heads of State & Senior Government Leaders (Position-based, standalone — NO Big Tech brand needed!)
export const headOfStateRoleTerms = [
  "president of", "vice president of", "prime minister", "head of state", "heads of state",
  "chancellor", "crown prince", "union minister", "cabinet minister", "chief minister",
  "minister of", "foreign minister", "it minister", "commerce minister", "governor of",
  "government leaders", "policy leaders", "world leaders", "global leaders", "presidential"
];

// Tier B: Dynamic Executive & C-Suite Roles (Position-based so future title holders match automatically!)
export const executiveRoleTerms = [
  "chief executive", "ceo", "chief technology officer", "cto", "chief marketing officer", "cmo",
  "chief product officer", "chief ai officer", "chief scientist", "chief operating officer",
  "vice president", "vp of", "svp", "evp", "managing director", "country head",
  "global head", "head of ai", "head of product", "head of marketing", "head of growth",
  "general partner", "managing partner", "keynote speaker", "featured speaker",
  "industry leaders", "business leaders", "tech leaders", "enterprise leaders", "visionaries",
  "founder and ceo", "co-founder and ceo"
];

// Tier C: High-profile Named Global Tech Leaders (supplements role-based detection)
export const namedVipTerms = [
  "sundar pichai", "satya nadella", "sam altman", "mark zuckerberg", "jensen huang",
  "tim cook", "elon musk", "yann lecun", "andrew ng", "demis hassabis", "dario amodei",
  "lisa su", "shantanu narayen", "marc benioff", "arvind krishna", "nikesh arora",
  "andy jassy", "reid hoffman", "patrick collison", "brian chesky"
];

export const bigTechTerms = [
  "google", "alphabet", "meta", "facebook", "microsoft", "amazon", "aws", "apple", "nvidia",
  "salesforce", "adobe", "openai", "anthropic", "accenture", "ibm", "oracle", "sap",
  "linkedin", "tiktok", "stripe", "cloudflare", "databricks", "snowflake",
  "sequoia", "accel", "a16z", "andreessen", "y combinator", "tiger global",
  "softbank", "peak xv", "blume ventures", "lightspeed", "matrix partners", "elevation capital",
  "web summit", "gitex", "dreamforce", "gtc", "slush", "fintech festival"
];

export const adTechTerms = [
  "performance marketing", "ad tech", "adtech", "paid media", "media buying", "attribution",
  "customer acquisition", "growth marketing", "digital marketing", "marketing automation",
  "conversion rate", "d2c", "direct to consumer", "e-commerce", "ecommerce", "app install",
  "user acquisition", "retention marketing", "marketing analytics", "customer experience",
  "digital experience", "martech", "cmo"
];

export const aiTopicTerms = [
  "artificial intelligence", "machine learning", "generative ai", "genai", "llm", "agentic",
  "large language model", "ai summit", "ai conference", "ai startup", "deep learning", "cuda", "copilot"
];

export const founderProgramTerms = [
  "accelerator", "incubator", "demo day", "pitch competition", "founder program",
  "startup program", "startup programme", "cohort", "open call", "call for startups",
  "delegation", "trade mission", "business delegation", "hosted buyer", "exhibitor",
  "startup showcase", "innovation mission", "startup grant", "equity-free"
];

export const strongActionTerms = [
  "applications open", "applications are open", "accepting applications", "apply now",
  "apply today", "apply by", "register now", "registration open", "registrations open",
  "register here", "rsvp", "book your seat", "reserve your seat", "secure your spot",
  "nominations open", "submissions open", "deadline", "last date", "tickets available",
  "join the list", "book your exhibition"
];

const fundingVerbTerms = [
  "raises", "raised", "has raised", "secures", "secured", "bags", "lands", "closes",
  "mops up", "picks up", "nets", "leads", "led by", "funding round", "seed round",
  "pre-seed", "series a", "series b", "series c", "series d", "backed by",
  "investment round", "fresh funding"
];

const marketingHungryTerms = [
  "d2c", "direct to consumer", "consumer app", "e-commerce", "ecommerce", "fintech",
  "edtech", "healthtech", "quick commerce", "marketplace", "saas", "mobile app",
  "subscription", "beauty", "fashion", "wellness", "food delivery", "gaming",
  "consumer", "retail", "ev", "mobility", "travel", "logistics", "ai"
];

function clamp(score) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

const SPONSORSHIP_FALSE_TRAPS = [
  /fully[\s-]?funded\s+(?:ex-?)?(?:scaleups?|startups?|companies|firms|ventures)/gi,
  /become\s+a\s+sponsor|sponsor\s*\/\s*exhibit|sponsorship\s+(?:inquiries|packages|opportunities)/gi,
  /(?:book|reserve)\s+your\s+hotel|discounted\s+hotel|official\s+hotel\s+(?:partner|block|rates?)/gi
];

function stripFalseFundingTraps(text = "") {
  let clean = String(text || "");
  for (const rx of SPONSORSHIP_FALSE_TRAPS) clean = clean.replace(rx, " ");
  return clean;
}

export function detectSponsorship(headline, pageText = "", item = {}) {
  if (item.hostedBuyerVerified) {
    return { level: "full", evidence: ["hosted buyer programme", "flights & hotel"] };
  }
  const cleanHeadline = stripFalseFundingTraps(headline);
  const cleanPage = stripFalseFundingTraps(pageText);

  const full = matchedTerms(cleanHeadline, fullSponsorshipTerms);
  if (full.length > 0) return { level: "full", evidence: full.slice(0, 3) };

  const fullOnPage = matchedTerms(cleanPage, unambiguousSponsorshipTerms);
  if (fullOnPage.length > 0) return { level: "full", evidence: fullOnPage.slice(0, 3) };

  const partial = matchedTerms(cleanHeadline, partialSponsorshipTerms);
  if (partial.length > 0) return { level: "partial", evidence: partial.slice(0, 3) };

  const partialOnPage = matchedTerms(cleanPage, ["travel grant", "accommodation support", "equity-free grant", "partially funded"]);
  if (partialOnPage.length > 0) return { level: "partial", evidence: partialOnPage.slice(0, 3) };

  return { level: "none", evidence: [] };
}

export function detectReach(item) {
  const text = `${item.location || ""} ${item.title || ""} ${item.summary || ""}`.toLowerCase();
  if (includesAny(text, gujaratTerms)) return { tier: "home", label: "Gujarat · Local (No flight)" };
  if (includesAny(text, indiaTerms)) return { tier: "india", label: "India · Low-cost domestic" };
  if (includesAny(text, nearIndiaTerms)) return { tier: "near", label: "Near India · 3-4h direct flight" };
  if (includesAny(text, mediumDistanceTerms)) return { tier: "medium", label: "Asia-Pacific · Medium-haul" };
  if (includesAny(text, remoteTerms) && (!item.location || /^(online|virtual|global)$/i.test(item.location))) {
    return { tier: "remote", label: "Online · Zero travel cost" };
  }
  return { tier: "far", label: "Global · Long-haul flight" };
}

// Dynamic position-based leader detection:
// 1. Country Presidents / Prime Ministers / Cabinet Ministers / Heads of State qualify standalone!
// 2. Named Global Tech Leaders qualify standalone.
// 3. Executive / C-suite / VP / Keynote roles qualify when paired with an MNC/VC brand OR
//    explicit summit-scale evidence (so leadership titles stay future-proof when people change).
export function detectVipAttendance(text, routing = "", hintSpeakers = []) {
  const headOfState = matchedTerms(text, headOfStateRoleTerms);
  const named = matchedTerms(`${text} ${(hintSpeakers || []).join(" ")}`, namedVipTerms);
  const roles = matchedTerms(text, executiveRoleTerms);
  const brands = matchedTerms(`${text} ${routing}`, bigTechTerms);

  if (headOfState.length > 0) {
    return {
      level: "head-of-state",
      names: named,
      roles: headOfState.slice(0, 3),
      brands: brands.slice(0, 2),
      evidence: [...headOfState.slice(0, 2), ...named.slice(0, 1)]
    };
  }

  if (named.length > 0) {
    return {
      level: "named",
      names: named,
      roles: roles.slice(0, 2),
      brands: brands.slice(0, 2),
      evidence: [...named.slice(0, 2), ...roles.slice(0, 1)]
    };
  }

  if (roles.length > 0 && brands.length > 0) {
    return {
      level: "executive-role",
      names: [],
      roles: roles.slice(0, 3),
      brands: brands.slice(0, 2),
      evidence: [...roles.slice(0, 2), ...brands.slice(0, 2)]
    };
  }

  return { level: "none", names: [], roles: [], brands: [], evidence: [] };
}

const RAISE_VERB = "raises|raised|secures|secured|bags|lands|closes|nets|picks up|mops up|leads";

export function detectFundingLead(item) {
  // Check only the item's own headline/summary for funding leads — avoid picking up a random
  // "$750 million valuation" mention from another sentence in the article body.
  const raw = `${item.title || ""}`;
  const text = `${item.title || ""} ${item.summary || ""}`.toLowerCase();
  if (!includesAny(text, fundingVerbTerms)) return { isLead: false };

  // Avoid confusing VC fund-closes, IPO listings, or weekly funding roundups with single startup pitch targets.
  if (/\b(?:closes?\s+(?:\w+\s+)?fund|new fund|ipo|shares list|lists? at|deliver(?:s|ed)?\s+[\d.]+x\s+return|exit|this week|weekly funding|startups raised over|funding roundup)\b/i.test(item.title || "")) {
    return { isLead: false };
  }

  const amountPattern =
    /(\$|usd\s*|rs\.?\s*|inr\s*|₹)\s*([\d,.]+)\s*(billion|bn|crore|cr|million|mn|m|k)?\b/gi;
  const verbPattern = new RegExp(`\\b(?:${RAISE_VERB})\\b`, "gi");
  const verbPositions = [...raw.matchAll(verbPattern)].map((match) => match.index);

  let amountUsd = 0;
  let amountDisplay = "";
  for (const match of raw.matchAll(amountPattern)) {
    const nearVerb = verbPositions.some((position) => Math.abs(position - match.index) <= 100);
    if (!nearVerb) continue;

    const value = Number(match[2].replace(/,/g, ""));
    const unit = (match[3] || "").toLowerCase();
    const isRupee = /rs\.?|inr|₹/i.test(match[1]);
    const multiplier =
      unit.startsWith("b") ? 1e9
        : unit === "crore" || unit === "cr" ? 1e7
          : unit.startsWith("m") ? 1e6
            : unit === "k" ? 1e3
              : 1;
    const usd = Number.isFinite(value) ? (value * multiplier) / (isRupee ? 87 : 1) : 0;
    if (usd > amountUsd) {
      amountUsd = usd;
      amountDisplay = match[0].replace(/\s+/g, " ").trim();
    }
  }

  const seriesMatch = text.match(/\bseries\s+([a-e])\b/i);

  let company = "";
  const titleStr = String(item.title || "");
  const genericCompanyWords = new Set(["ai recruiting", "ai startup", "ai search", "ev mobility", "supply chain", "fintech startup", "saas startup", "healthtech startup", "climate tech"]);
  // Pattern 1: "Company raises/bags/secures ..."
  const firstVerb = titleStr.match(/\b(?:raises|raised|secures|secured|bags|lands|closes|nets|picks up|mops up)\b/i);
  if (firstVerb) {
    const before = titleStr.slice(0, firstVerb.index).trim();
    if (!/\b(?:sold|acquired|exited)\b.*\bto\s+[A-Z]/i.test(before)) {
      const strippedDescriptor = before
        .replace(/^(?:Exclusive:\s*)?(?:[\w&/.-]+\s+){0,4}?\b(?:startup|company|firm|maker|brand|venture|marketplace|platform)\s+/i, "")
        .trim();
      const targetBefore = /^[A-Z]/.test(strippedDescriptor) ? strippedDescriptor : before;
      const nameMatch = targetBefore.match(/([A-Z][\w.&'-]*(?:\s+[A-Z][\w.&'-]*){0,3})$/);
      if (nameMatch) {
        const candidate = nameMatch[1].replace(/\s+(?:startup|inc|ltd|pvt)$/i, "").trim();
        if (!bigTechTerms.includes(candidate.toLowerCase()) && !genericCompanyWords.has(candidate.toLowerCase())) {
          company = candidate;
        }
      }
    }
  }
  // Pattern 2: "Investor leads Rs 330 Cr Series C round in [descriptor] Company"
  if (!company) {
    const inMatch = titleStr.match(/\bround in\s+(?:[a-z-]+\s+){0,4}([A-Z][\w.&'-]+(?:\s+[A-Z][\w.&'-]+)?)/);
    if (inMatch) company = inMatch[1].trim();
  }
  // Pattern 3: Fallback to first named startup in summary ("Hercules, backed by General Catalyst...")
  if (!company && item.summary) {
    const sumMatch = String(item.summary).match(/^([A-Z][\w.&'-]{2,24}),\s+(?:backed by|a\s+\w+|which|an\s+\w+)/);
    if (sumMatch && !bigTechTerms.includes(sumMatch[1].toLowerCase())) {
      company = sumMatch[1].trim();
    }
  }

  const indiaBased =
    item.defaultLocation === "India" ||
    includesAny(`${text} ${item.location || ""} ${item.source || ""}`, [...indiaTerms, ...gujaratTerms]);

  // India rounds from $1M+ are prime HandiAds targets; global rounds require $5M+ or Series A+.
  const minThreshold = indiaBased ? 1000000 : 5000000;
  const isLead = amountUsd >= minThreshold;

  return {
    isLead,
    company,
    amountUsd,
    amountDisplay,
    series: seriesMatch ? seriesMatch[1].toUpperCase() : "",
    investors: matchedTerms(raw, bigTechTerms).slice(0, 4),
    indiaBased
  };
}

function isEventLike(item) {
  if (["curated-event", "flagship-event", "api-event", "sponsored-feed"].includes(item.discovery) || item.eventStart) {
    return true;
  }
  return includesAny(contentText(item), [
    "summit", "conference", "expo", "forum", "meetup", "convention", "workshop",
    "demo day", "hackathon", "bootcamp", "roundtable", "festival", "congress",
    ...founderProgramTerms
  ]);
}

function daysUntil(isoDate) {
  if (!isoDate) return null;
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

export function assignRank(item) {
  const text = `${contentText(item)} ${(item.contextNote || "").toLowerCase()}`;
  const routing = routingText(item);
  const headline = `${item.title || ""} ${item.summary || ""}`.toLowerCase();

  const sponsorship = detectSponsorship(headline, item.searchText || "", item);
  const reach = detectReach(item);
  const vip = detectVipAttendance(text, routing, item.hintSpeakers);
  const funding = detectFundingLead(item);
  const isEvent = isEventLike(item);

  const reasons = [];
  let score = 0;
  let rank = 5;

  // EXACT FOUNDER PRIORITY SEQUENCE:
  // 1. Sponsored Trips (Hotel / Flight / Grants)
  // 2. Near India (Gujarat / India / Dubai / UAE / Qatar / Singapore)
  // 3. MNC VIPs, Executive Leaders & Country Presidents / Heads of State
  // 4. Newly Funded Startups (Agency Performance Marketing Outreach)
  // News articles about someone else joining a delegation ("Company joins business delegation")
  // are NOT open applications for HandiAds — only allow genuine hosted/open-call trips into Rank 1.
  const isPassiveDelegationNews =
    item.sourceType === "Aggregator Backup" &&
    /\b(?:joins|joined|represented|signed|participated|attended|concludes)\b/i.test(item.title || "");

  if (!funding.isLead && !isPassiveDelegationNews && isEvent && sponsorship.level === "full") {
    rank = 1;
    score += 46;
    reasons.push(`Fully covered trip/program (${sponsorship.evidence.slice(0, 2).join(", ")})`);
  } else if (!funding.isLead && isEvent && sponsorship.level === "partial") {
    rank = 1;
    score += 34;
    reasons.push(`Sponsored support (${sponsorship.evidence.slice(0, 2).join(", ")})`);
  } else if (!funding.isLead && isEvent && ["home", "india", "near"].includes(reach.tier)) {
    rank = 2;
    const reachScore = { home: 46, india: 38, near: 32 }[reach.tier];
    score += reachScore;
    reasons.push(reach.label);
  } else if (!funding.isLead && isEvent && vip.level !== "none") {
    rank = 3;
    score += vip.level === "head-of-state" ? 42 : vip.level === "named" ? 38 : 32;
    reasons.push(
      vip.level === "head-of-state"
        ? `Government / Head of State presence (${vip.roles.slice(0, 2).join(", ")})`
        : vip.level === "named"
          ? `Top tech leaders (${vip.names.slice(0, 2).join(", ")})`
          : `MNC executive room (${vip.evidence.slice(0, 2).join(", ")})`
    );
  } else if (funding.isLead) {
    rank = 4;
    const millions = funding.amountUsd / 1e6;
    if (millions >= 10) {
      score += 28;
      reasons.push(`Raised ~$${Math.round(millions)}M — strong paid-growth budget`);
    } else if (millions >= 5) {
      score += 22;
      reasons.push(`Raised ~$${Number(millions.toFixed(1))}M — ready to scale acquisition`);
    } else {
      score += 16;
      reasons.push(`Raised ~$${Number(millions.toFixed(1))}M${funding.series ? ` (Series ${funding.series})` : ""}`);
    }
    if (funding.indiaBased) {
      score += 22;
      reasons.push("India-based — same timezone & easy pitch");
    }
    if (funding.investors.length > 0) {
      score += 8;
      reasons.push(`Backed by ${funding.investors.slice(0, 2).join(", ")}`);
    }
    if (includesAny(text, marketingHungryTerms)) {
      score += 12;
      reasons.push("Paid-acquisition category fit");
    }
    if (funding.company) {
      score += 6;
      reasons.push(`Target company: ${funding.company}`);
    }
  }

  // Secondary boosters (each evidence signal counted ONCE, never duplicated)
  if (rank !== 1 && sponsorship.level !== "none") {
    score += sponsorship.level === "full" ? 14 : 8;
    reasons.push(`Cost support (${sponsorship.evidence[0]})`);
  }
  if (rank !== 2 && rank !== 4 && ["home", "india", "near"].includes(reach.tier)) {
    score += 12;
    reasons.push(reach.label);
  } else if (rank !== 4 && reach.tier === "medium") {
    score += 6;
    reasons.push(reach.label);
  } else if (rank !== 4 && reach.tier === "remote") {
    score += 4;
    reasons.push(reach.label);
  }
  if (rank !== 3 && vip.level !== "none") {
    score += vip.level === "head-of-state" ? 16 : vip.level === "named" ? 14 : 10;
    reasons.push(
      vip.level === "head-of-state"
        ? `Government leaders (${vip.roles[0]})`
        : vip.level === "named"
          ? `VIP presence (${vip.names[0]})`
          : `Executive leaders (${vip.roles[0] || vip.brands[0]})`
    );
  }

  if (includesAny(text, adTechTerms)) {
    score += 16;
    reasons.push("Core HandiAds performance marketing & ad-tech fit");
  }
  if (includesAny(text, aiTopicTerms)) {
    score += 8;
    reasons.push("AI positioning for HandiAds");
  }
  if (rank !== 4 && includesAny(text, founderProgramTerms)) {
    score += 8;
    reasons.push("Founder program / accelerator track");
  }
  if (includesAny(routing, bigTechTerms)) {
    score += 8;
    reasons.push("Major MNC / flagship ecosystem");
  }
  if (includesAny(text, strongActionTerms)) {
    score += 8;
    reasons.push("Registration or applications open");
  }

  if (item.discovery === "flagship-event") {
    score += 12;
    reasons.push("Verified flagship summit");
  } else if (item.discovery === "curated-event" || item.discovery === "api-event") {
    score += 10;
    reasons.push(item.extractionMethod || "Structured official event");
  } else if (item.sourceType === "Official") {
    score += 8;
    reasons.push("Official organizer source");
  } else if (String(item.sourceType).includes("Trusted")) {
    score += 5;
    reasons.push("Trusted publication");
  }

  const lead = daysUntil(item.eventStart);
  if (lead !== null && lead >= 0) {
    if (lead <= 120) {
      score += 8;
      reasons.push(`Happening in ${lead} days — actionable window`);
    } else if (lead <= 240) {
      score += 4;
      reasons.push(`Happening in ~${Math.round(lead / 30)} months`);
    }
  }

  return {
    rank,
    rankKey: RANK_DEFINITIONS[rank].key,
    rankLabel: RANK_DEFINITIONS[rank].label,
    rankName: RANK_DEFINITIONS[rank].name,
    score: clamp(score),
    reasons,
    signals: { sponsorship, reach, vip, funding, isEvent }
  };
}
