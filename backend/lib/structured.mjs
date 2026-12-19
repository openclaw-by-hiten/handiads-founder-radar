// Multi-protocol structured event extractors:
//   1. Schema.org JSON-LD (@type: "Event")
//   2. Flagship MNC & Global Summit structured page extractor (NVIDIA GTC, Adobe Summit,
//      Web Summit, GITEX, Global Fintech Fest, Singapore FinTech Festival, Cloud Next, etc.)
//   3. Luma Next.js __NEXT_DATA__ hydration extractor (India, UAE, Singapore founder/AI hubs)
//   4. Microsoft Official Events JSON API (msonecloudapi)
//   5. Devpost Official Hackathons JSON API

import { includesAny } from "./match.mjs";

const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec"
];

function decodeEntities(value = "") {
  let out = String(value);
  // Decode twice to handle double-encoded HTML entities like "&amp;amp;" -> "&"
  for (let i = 0; i < 2; i++) {
    out = out
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, "\"")
      .replace(/&#39;|&#x27;/gi, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
  return out;
}

function cleanText(value = "") {
  return decodeEntities(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function metaContent(html, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+name=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+property=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${escaped}["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${escaped}["']`, "i")
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return cleanText(match[1]);
  }
  return "";
}

function htmlTitle(html) {
  return cleanText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
}

function extractAddressString(locationNode) {
  if (!locationNode) return "";
  if (typeof locationNode === "string") return cleanText(locationNode);
  if (Array.isArray(locationNode)) {
    const physical = locationNode.find((n) => String(n?.["@type"] || "").toLowerCase() !== "virtuallocation") || locationNode[0];
    return extractAddressString(physical);
  }
  const parts = [];
  const addr = locationNode.address;
  if (typeof addr === "string") {
    parts.push(addr);
  } else if (addr && typeof addr === "object") {
    if (addr.addressLocality) parts.push(addr.addressLocality);
    if (addr.addressRegion && addr.addressRegion !== addr.addressLocality) parts.push(addr.addressRegion);
    if (addr.addressCountry) {
      const country = typeof addr.addressCountry === "object" ? addr.addressCountry.name : addr.addressCountry;
      if (country) parts.push(country);
    }
    if (parts.length === 0 && addr.name) parts.push(addr.name);
  }
  if (parts.length === 0 && locationNode.name) parts.push(locationNode.name);
  const deduped = [];
  for (const token of cleanText(parts.filter(Boolean).join(", ")).split(/\s*,\s*/)) {
    if (token && !deduped.some((t) => t.toLowerCase() === token.toLowerCase())) deduped.push(token);
  }
  return deduped.join(", ");
}

function extractPerformers(node) {
  const raw = node?.performer || node?.organizer;
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list
    .map((entry) => (typeof entry === "string" ? cleanText(entry) : cleanText(entry?.name || "")))
    .filter((name) => name.length > 2)
    .slice(0, 6);
}

export function extractJsonLdEvents(html) {
  const events = [];
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const nodes = [];
      const walk = (node) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          node.forEach(walk);
          return;
        }
        const type = String(node["@type"] || "").toLowerCase();
        if (type.includes("event") && !type.includes("eventseries")) {
          nodes.push(node);
        }
        if (Array.isArray(node["@graph"])) walk(node["@graph"]);
        if (Array.isArray(node.subEvent)) walk(node.subEvent);
      };
      walk(parsed);
      events.push(...nodes);
    } catch {
      // Ignore malformed JSON-LD blocks.
    }
  }
  return events;
}

// Extract an upcoming date range from structured page titles/descriptions such as:
// "March 15-18, 2027", "26-28 May 2027", "January 31 - February 3, 2027", "31 Aug - 3 Sep 2027"
export function extractStructuredDateRange(text = "", now = new Date()) {
  const lower = String(text || "").toLowerCase();
  const monthPat = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  const years = [...lower.matchAll(/\b(202[6-9]|2030)\b/g)].map((m) => Number(m[1]));
  const explicitYear = years.find((y) => y >= now.getFullYear()) || years[0] || now.getFullYear();

  // Pattern 1: "January 31 - February 3, 2027" or "March 15-18, 2027"
  const p1 = new RegExp(
    `\\b${monthPat}\\.?\\s+(\\d{1,2})(?:\\s*(?:-|–|—|to)\\s*(?:${monthPat}\\.?\\s+)?(\\d{1,2}))?(?:,?\\s*(202\\d|2030))?\\b`,
    "i"
  );
  // Pattern 2: "26-28 May 2027" or "31 Aug - 3 Sep 2027"
  const p2 = new RegExp(
    `\\b(\\d{1,2})(?:\\s*(?:-|–|—|to)\\s*(\\d{1,2}))?\\s+${monthPat}\\.?(?:\\s*(?:-|–|—|to)\\s*(\\d{1,2})\\s+${monthPat}\\.?)?(?:,?\\s*(202\\d|2030))?\\b`,
    "i"
  );

  const m1 = lower.match(p1);
  if (m1) {
    const sm = MONTHS.indexOf(m1[1].slice(0, 3));
    const sd = Number(m1[2]);
    const em = m1[3] ? MONTHS.indexOf(m1[3].slice(0, 3)) : sm;
    const ed = Number(m1[4] || sd);
    const yr = Number(m1[5] || explicitYear);
    if (sm >= 0 && sd >= 1 && sd <= 31) {
      const start = new Date(yr, sm, sd, 9, 0, 0);
      const end = new Date(em < sm ? yr + 1 : yr, em, ed, 23, 59, 59);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
        return { start: start.toISOString(), end: end.toISOString() };
      }
    }
  }

  const m2 = lower.match(p2);
  if (m2) {
    const sd = Number(m2[1]);
    const sm = MONTHS.indexOf(m2[3].slice(0, 3));
    const ed = Number(m2[4] || m2[2] || sd);
    const em = m2[5] ? MONTHS.indexOf(m2[5].slice(0, 3)) : sm;
    const yr = Number(m2[6] || explicitYear);
    if (sm >= 0 && sd >= 1 && sd <= 31) {
      const start = new Date(yr, sm, sd, 9, 0, 0);
      const end = new Date(em < sm ? yr + 1 : yr, em, ed, 23, 59, 59);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
        return { start: start.toISOString(), end: end.toISOString() };
      }
    }
  }

  return null;
}

// Parse flagship MNC / global summit homepages using JSON-LD + OpenGraph + date parsing.
// Solves NVIDIA GTC, Adobe Summit, Web Summit Qatar, GITEX, Global Fintech Fest, SFF, etc.
export function parseFlagshipEventPage(html, page, now = new Date()) {
  const ldEvents = extractJsonLdEvents(html);
  const readableBody = cleanText(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
  ).slice(0, 4500);

  const ogTitle = metaContent(html, "og:title") || htmlTitle(html) || page.name;
  const ogDesc = metaContent(html, "description") || metaContent(html, "og:description") || "";

  // Prefer an upcoming JSON-LD event if the page publishes one.
  const upcomingLd = ldEvents.find((ev) => {
    const end = ev.endDate || ev.startDate;
    if (!end) return false;
    const parsed = new Date(end);
    return !Number.isNaN(parsed.getTime()) && parsed.getTime() >= now.getTime();
  });

  if (upcomingLd) {
    const startIso = upcomingLd.startDate ? new Date(upcomingLd.startDate).toISOString() : "";
    const endIso = upcomingLd.endDate ? new Date(upcomingLd.endDate).toISOString() : startIso;
    const ldLocation = extractAddressString(upcomingLd.location) || page.defaultLocation || "Global";
    const performers = extractPerformers(upcomingLd);
    const title = cleanText(upcomingLd.name || ogTitle)
      .replace(/\s*\|\s*Home$/i, "")
      .replace(/\s*\|\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d.*$/i, "")
      .replace(/\s*[-–—]\s*The best tech conference.*$/i, "")
      .trim();
    const summary = cleanText(upcomingLd.description || ogDesc) || `${title} in ${ldLocation}.`;

    return [{
      title: title.length >= 6 ? title : page.name,
      summary: summary.slice(0, 320),
      source: page.name,
      sourceUrl: page.url,
      date: startIso || "Upcoming",
      eventStart: startIso,
      eventEnd: endIso,
      location: ldLocation,
      sourceType: page.sourceType || "Official",
      discovery: "flagship-event",
      extractionMethod: "JSON-LD Event",
      structuredSpeakers: performers,
      hintSpeakers: page.hintSpeakers || [],
      hintTags: page.hintTags || [],
      contextNote: page.contextNote || "",
      hostedBuyerVerified: Boolean(page.hostedBuyerVerified),
      fundingHints: page.fundingHints || "",
      searchText: `${title} ${summary} ${readableBody}`.slice(0, 5000)
    }];
  }

  // Fallback for flagship pages like NVIDIA GTC 2027, Adobe Summit 2027, GITEX AI Asia 2027,
  // Global Fintech Fest 2027 whose title/meta already carry clean dates & city.
  const combinedMeta = `${ogTitle} ${ogDesc} ${readableBody.slice(0, 1200)}`;
  const dates = extractStructuredDateRange(combinedMeta, now);

  // If the page explicitly describes an old past edition with no upcoming year, skip it.
  if (dates && new Date(dates.end).getTime() < now.getTime()) {
    const futureYears = [...combinedMeta.matchAll(/\b(202[6-9]|2030)\b/g)]
      .map((m) => Number(m[1]))
      .filter((y) => y > now.getFullYear());
    if (futureYears.length === 0) return [];
  }

  const cleanHeading = ogTitle
    .replace(/^Home\s*\|\s*/i, "")
    .replace(/^#1\s+Affiliate Marketing Conference\s*\|\s*/i, "")
    .replace(/\s*\|\s*The World's Largest.*$/i, "")
    .replace(/\s*\|\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d.*$/i, "")
    .replace(/\s*\|\s*\d{1,2}\s*[-–—]\s*\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec).*$/i, "")
    .replace(/\s*[-–—]\s*The best tech conference.*$/i, "")
    .replace(/\s*\|\s*San Jose, CA$/i, "")
    .replace(/\s*\|\s*Dubai$/i, "")
    .replace(/\s*\|\s*TechCrunch$/i, "")
    .trim();

  const summary = ogDesc && ogDesc.length > 25
    ? ogDesc.slice(0, 320)
    : `${page.name}${page.defaultLocation ? ` in ${page.defaultLocation}` : ""} — official flagship event page.`;

  return [{
    title: cleanHeading.length >= 6 ? cleanHeading : page.name,
    summary,
    source: page.name,
    sourceUrl: page.url,
    date: dates?.start || "Upcoming",
    eventStart: dates?.start || "",
    eventEnd: dates?.end || "",
    location: page.defaultLocation || "Global",
    sourceType: page.sourceType || "Official",
    discovery: "flagship-event",
    extractionMethod: "Official Page Schema",
    hintSpeakers: page.hintSpeakers || [],
    hintTags: page.hintTags || [],
    contextNote: page.contextNote || "",
    hostedBuyerVerified: Boolean(page.hostedBuyerVerified),
    fundingHints: page.fundingHints || "",
    searchText: `${cleanHeading} ${summary} ${readableBody}`.slice(0, 5000)
  }];
}

// Luma Next.js __NEXT_DATA__ Hydration Extractor (Bengaluru, Mumbai, Dubai, Singapore, etc.)
const LUMA_FOUNDER_TERMS = [
  "ai", "artificial intelligence", "startup", "startups", "founder", "founders",
  "vc", "venture", "investor", "investors", "saas", "marketing", "growth",
  "adtech", "ad tech", "fintech", "pitch", "demo day", "accelerator", "incubator",
  "summit", "conference", "hackathon", "builders", "agentic", "llm", "genai",
  "tech", "gtm", "b2b", "d2c", "product", "entrepreneur", "google", "nvidia", "aws", "microsoft", "meta", "openai", "anthropic"
];

const LUMA_NOISE_TERMS = [
  "yoga", "pilates", "run club", "running club", "dating", "singles", "speed dating",
  "meditation", "sound bath", "breathwork", "pottery", "painting", "wine tasting",
  "pub crawl", "karaoke", "trivia night", "board games", "book club", "hiking",
  "pickleball", "padel", "comedy", "brunch club", "christmas party", "dj night", "rave"
];

export function parseLumaNextData(html, page, now = new Date()) {
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) return [];

  let data;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return [];
  }

  const pageProps = data?.props?.pageProps || {};
  const initial = pageProps.initialData?.data || pageProps.initialData || {};
  const rawEvents = initial.events || initial.featured_events || [];

  const items = [];
  for (const entry of rawEvents) {
    const ev = entry.event || entry;
    if (!ev?.name || !ev?.url) continue;

    const startIso = ev.start_at || "";
    const endIso = ev.end_at || startIso;
    if (endIso && new Date(endIso).getTime() < now.getTime()) continue;

    const hosts = (entry.hosts || []).map((h) => h.name).filter(Boolean);
    const city = ev.geo_address_info?.city || ev.geo_address_info?.city_state || page.defaultLocation || "Global";
    const country = ev.geo_address_info?.country || "";
    const location = country && !city.toLowerCase().includes(country.toLowerCase())
      ? `${city}, ${country}`
      : city;

    const probeText = `${ev.name} ${hosts.join(" ")} ${ev.geo_address_info?.full_address || ""}`.toLowerCase();
    if (includesAny(probeText, LUMA_NOISE_TERMS)) continue;
    if (!includesAny(probeText, LUMA_FOUNDER_TERMS)) continue;

    const directUrl = ev.url.startsWith("http") ? ev.url : `https://lu.ma/${ev.url}`;
    const hostLine = hosts.length > 0 ? ` Hosted by ${hosts.slice(0, 3).join(", ")}.` : "";

    items.push({
      title: cleanText(ev.name),
      summary: `${cleanText(ev.name)} in ${location}.${hostLine}`.trim(),
      source: page.name,
      sourceUrl: directUrl,
      date: startIso || "Upcoming",
      eventStart: startIso,
      eventEnd: endIso,
      location,
      sourceType: "Curated Events",
      discovery: "curated-event",
      extractionMethod: "Next.js Hydration",
      structuredSpeakers: hosts.slice(0, 4),
      searchText: `${ev.name} ${hosts.join(" ")} ${location} startup founder event`.toLowerCase()
    });
  }

  return items;
}

// Microsoft Official Events Public JSON API
export async function fetchMicrosoftEventsApi(source, fetchWithTimeout, headers, now = new Date()) {
  const response = await fetchWithTimeout(source.url, { headers });
  if (!response.ok) throw new Error(`${source.name} failed with ${response.status}`);
  const payload = await response.json();
  const cards = payload?.cards || [];

  const items = [];
  for (const card of cards) {
    const content = card?.content || {};
    const title = cleanText(content.title || content.name || "");
    const desc = cleanText(content.description || "");
    const href = content.action?.href || "";
    if (!title || !href || !/^https?:\/\//i.test(href)) continue;

    // Filter out non-English regional webinars by checking ASCII ratio and English keywords.
    const nonAscii = (title.match(/[^\x00-\x7F]/g) || []).length;
    if (nonAscii > 3) continue;
    if (/\b(construye|integra|descubre|sécurité|événement|veranstaltung|geschäft|soluções)\b/i.test(`${title} ${desc}`)) {
      continue;
    }

    const format = content.formatEnglishName || content.format || "";
    const startIso = content.eventDates?.startDate || "";
    const endIso = content.eventDates?.endDate || startIso;
    if (endIso && new Date(endIso).getTime() < now.getTime()) continue;

    const city = content.location?.city || "";
    const country = content.location?.country || "";
    const isInPerson = /in[\s-]?person/i.test(format);
    const location = isInPerson && (city || country)
      ? [city, country].filter((v) => v && v.toLowerCase() !== "digital").join(", ")
      : "Online";

    // Keep In-Person events (especially APAC/India/Middle East) or high-value AI/Founder/Executive events.
    const combined = `${title} ${desc} ${location}`.toLowerCase();
    const isHighRelevance = includesAny(combined, [
      "ai", "agentic", "copilot", "startup", "founder", "executive", "summit",
      "tour", "ignite", "build", "marketing", "growth", "india", "singapore", "dubai", "uae"
    ]);
    if (!isInPerson && !isHighRelevance) continue;
    if (!isInPerson && !includesAny(combined, ["summit", "tour", "ignite", "build", "startup", "founder", "executive"])) continue;

    items.push({
      title: title.startsWith("Microsoft") ? title : `Microsoft: ${title}`,
      summary: desc.replace(/^["']|["']$/g, "").slice(0, 280) || `Official Microsoft ${format || "event"} in ${location}.`,
      source: source.name,
      sourceUrl: href,
      date: startIso || "Upcoming",
      eventStart: startIso,
      eventEnd: endIso,
      location: location || "Global",
      sourceType: "Official",
      discovery: "api-event",
      extractionMethod: "Official JSON API",
      searchText: `microsoft ${title} ${desc} ${location} ${format}`.toLowerCase()
    });
  }

  return items.slice(0, 12);
}

// Devpost Official Hackathons Public JSON API (for high-prize AI / startup challenges)
export async function fetchDevpostApi(source, fetchWithTimeout, headers) {
  const response = await fetchWithTimeout(source.url, { headers });
  if (!response.ok) throw new Error(`${source.name} failed with ${response.status}`);
  const payload = await response.json();
  const hackathons = payload?.hackathons || [];

  const items = [];
  for (const h of hackathons) {
    const title = cleanText(h.title || "");
    const url = h.url || "";
    if (!title || !url) continue;

    const themes = (h.themes || []).map((t) => t.name).filter(Boolean);
    const prizeText = cleanText(h.prize_amount || "");
    const location = cleanText(h.displayed_location?.location || "Online");
    const combined = `${title} ${themes.join(" ")} ${h.organization_name || ""}`.toLowerCase();

    // Only keep AI / Enterprise / Marketing / Startup-grade hackathons (skip college/student ones).
    if (includesAny(combined, ["student", "university", "college", "high school", "campus", "teen"])) continue;
    if (!includesAny(combined, ["ai", "machine learning", "enterprise", "marketing", "business", "startup", "cloud", "google", "aws", "nvidia", "meta", "microsoft"])) {
      continue;
    }

    const dates = extractStructuredDateRange(h.submission_period_dates || "");
    const summaryParts = [
      h.organization_name ? `Hosted by ${h.organization_name}.` : "",
      themes.length ? `Tracks: ${themes.slice(0, 3).join(", ")}.` : "",
      prizeText ? `Prize pool: ${prizeText}.` : "",
      h.time_left_to_submission ? `Submission window: ${h.time_left_to_submission}.` : ""
    ].filter(Boolean);

    items.push({
      title,
      summary: summaryParts.join(" "),
      source: source.name,
      sourceUrl: url,
      date: h.submission_period_dates || "Open",
      eventStart: dates?.start || "",
      eventEnd: dates?.end || "",
      location,
      sourceType: "Opportunity",
      discovery: "api-event",
      extractionMethod: "Official JSON API",
      searchText: `${title} ${summaryParts.join(" ")} ${location} hackathon startup ai`.toLowerCase()
    });
  }

  return items.slice(0, 8);
}
