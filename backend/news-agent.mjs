import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "./config.mjs";
import { includesAny, contentText, routingText } from "./lib/match.mjs";
import { parseTechmemeEvents, parseEventRow } from "./lib/techmeme.mjs";
import {
  parseFlagshipEventPage,
  parseLumaNextData,
  fetchMicrosoftEventsApi,
  fetchDevpostApi,
  extractStructuredDateRange
} from "./lib/structured.mjs";
import {
  assignRank,
  detectFundingLead,
  detectVipAttendance,
  RANK_DEFINITIONS,
  gujaratTerms,
  indiaTerms,
  nearIndiaTerms,
  mediumDistanceTerms,
  adTechTerms,
  aiTopicTerms,
  founderProgramTerms,
  strongActionTerms
} from "./lib/rank.mjs";
import { buildEventHighlights } from "./lib/highlights.mjs";
import { digEventFundingDetails } from "./lib/funding-dig.mjs";
import { buildTravelBudget } from "./lib/travel-cost.mjs";
import { buildOutreach, buildEventContacts, extractPeople } from "./lib/outreach.mjs";
import {
  buildDossier,
  corroborationScore,
  extractTeamPeople,
  extractEmails,
  guessCompanyDomains,
  looksLikeSentence
} from "./lib/dossier.mjs";

const sponsoredTerms = [
  "fully funded", "fully-funded", "all expenses paid", "all-expenses-paid", "fully sponsored",
  "fully hosted", "travel grant", "travel stipend", "startup grant", "business grant",
  "innovation grant", "accommodation covered", "accommodation provided", "hotel stay",
  "stay covered", "food covered", "delegate support", "equity-free", "startup credits",
  "cloud credits", "grant funding"
];

const marketTerms = [
  "startup", "startups", "founder", "founders", "summit", "accelerator", "delegation",
  "government", "incubator", "conference", "investor", "fintech", "saas", "venture"
];

const founderTerms = [
  "founder", "founders", "startup", "startups", "accelerator", "incubator", "investor",
  "investors", "vc", "venture capital", "saas", "entrepreneur", "entrepreneurs", "corporate leader",
  "tech leader", "marketing", "adtech", "ai"
];

// STRICT BAN: Zero fellowships, internships, courses, trainings, bootcamps, youth camps,
// residencies, exchange programs, or student scholarships. HandiAds only wants real B2B
// business conferences, marketing/adtech expos, trade missions, VIP rooms, and funded client leads.
const academicBlockTerms = [
  "fellowship", "fellowships", "internship", "internships", "traineeship", "traineeships",
  "course", "courses", "training program", "training programme", "bootcamp", "bootcamps",
  "residency", "exchange program", "exchange programme", "study abroad", "summer school",
  "summer program", "youth summit", "youth conference", "youth leadership", "youth camp",
  "scholarship", "scholarships", "studentship", "studentships", "student", "students",
  "undergraduate", "undergraduates", "graduate program", "young graduates",
  "master's degree", "masters degree", "bachelor degree", "bachelor's degree", "diploma",
  "phd", "doctoral", "postdoctoral", "postdoc", "university admission", "college admission",
  "tuition", "semester", "b.tech", "m.tech", "syllabus", "curriculum", "academy",
  "amgen scholars", "high school", "medical breakthroughs", "conservation science",
  "press institute", "journalism", "activist", "creative writing", "literary", "tvet",
  "african ceos", "african stars", "for african", "us citizens only", "uk residents only", "eu citizens only"
];

const consumerBlockTerms = [
  "trade-in", "trade in", "cashback", "hardware exchange", "consumer offer",
  "used device", "recycle", "trade-in value", "consumer discount", "device exchange"
];

const genericBlockTerms = [
  "startup directory", "mass listing", "startup newsletter",
  "find programs in your region", "find programs available to you",
  "browse all programs", "federal procurement", "federal permitting"
];

const productSalesBlockTerms = [
  "data security solutions", "safeguard your infrastructure", "microsoft security solutions",
  "request a demo today", "pricing plans start", "buy now", "add to cart", "start your free trial"
];

const opportunityTerms = [
  ...sponsoredTerms,
  "application open", "applications open", "apply now", "register now", "registration open",
  "deadline", "open call", "call for startups", "founder fellowship", "summit", "delegation",
  "hackathon", "accelerator", "startup competition", "founder meetup", "investor meetup",
  "business conference", "innovation program", "incubation", "safety summit", "policy summit",
  "congress", "developer conference", "impact summit", "exchange program", "corporate leaders",
  "intensive", "residency", "fintech festival", "world congress"
];

const actionableTerms = [
  "apply", "apply today", "application open", "applications open", "apply now",
  "submit your application", "register now", "registration open", "sign up", "join now",
  "join the list", "deadline", "open call", "call for startups", "nomination",
  "pitch competition", "pitch event", "pitch day", "demo day", "cohort", "accelerator",
  "incubator", "challenge", "grant", "startup competition", "summit", "conference",
  "delegation", "meetup", "expo", "festival", "congress", "developer conference",
  "impact summit", "fellowship", "exchange program", "intensive", "residency"
];

const eventTerms = [
  "event", "session", "summit", "conference", "meetup", "workshop", "bootcamp",
  "expo", "forum", "demo day", "ai days", "festival", "congress", "hackathon"
];

const pastVideoTerms = [
  "watch sessions", "session replays", "event highlights", "keynote replay",
  "past event", "catch up on"
];

const passiveCoverageTerms = [
  "was held", "took place", "concluded", "wrapped up", "wraps up",
  "inaugurates", "inaugurated", "kicked off", "addressed the",
  "attended by", "speakers included", "over the past", "journey over"
];

const genericTitleTerms = [
  "programs and challenges", "explore startup programs and challenges",
  "corporate/accelerators", "startup directory", "startup careers",
  "programmes", "programs", "challenges", "home", "about", "search", "jobs"
];

const genericUrlPatterns = [
  "/content/sih/en/reources/startup_india_notes.html",
  "/content/sih/en/ams-application/application-listing.html",
  "/content/sih/en/search.html",
  "/startup_india_notes",
  "/jobs",
  "/careers"
];

const officialDiscoveryTerms = [
  ...opportunityTerms,
  ...eventTerms,
  ...founderTerms,
  ...adTechTerms,
  ...aiTopicTerms,
  "marketing", "advertising", "developer", "cloud", "events", "apply", "register"
];

const boilerplateSummaries = [
  "comprehensive up-to-date news coverage",
  "aggregated from sources all over the world",
  "read full articles, watch videos, browse thousands of titles",
  "page signal",
  "official/opportunity page signal",
  "embedded official link found in page data"
];

const defaultFetchHeaders = {
  "accept": "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8",
  "accept-language": "en-IN,en;q=0.9",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
};

const currentYear = new Date().getFullYear();
const nextYear = currentYear + 1;

function decodeEntities(value = "") {
  return String(value)
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function textOf(value = "") {
  return decodeEntities(value)
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function firstMatch(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? textOf(match[1]) : "";
}

function atomLink(block) {
  const href = block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1];
  return href ? decodeEntities(href).trim() : firstMatch(block, "link");
}

function parseRss(xml, feed) {
  const isAtom = /<entry\b/i.test(xml) && !/<item\b/i.test(xml);
  const blocks = isAtom
    ? [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)]
    : [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)];

  return blocks.map(([block]) => {
    const title = firstMatch(block, "title");
    const rawDesc = firstMatch(block, "description") || firstMatch(block, "summary") || firstMatch(block, "content:encoded") || firstMatch(block, "content");
    const summary = rawDesc.slice(0, 420);
    const link = isAtom ? atomLink(block) : firstMatch(block, "link");
    const pubDate = firstMatch(block, "pubDate") || firstMatch(block, "published") || firstMatch(block, "updated") || "Recent";
    const inferred = inferLocation(`${title} ${summary}`);
    const location = inferred === "Global" && feed.defaultLocation ? feed.defaultLocation : inferred;

    const method = feed.discovery === "sponsored-feed"
      ? "Sponsored Feed"
      : feed.discovery === "funding-news"
        ? "Funding Feed"
        : feed.sourceType === "Official"
          ? "Official RSS"
          : feed.sourceType === "Aggregator Backup"
            ? "Google News RSS"
            : "Trusted RSS";

    return {
      title,
      summary,
      source: feed.name,
      sourceUrl: link,
      date: pubDate,
      location,
      defaultLocation: feed.defaultLocation || "",
      sourceType: feed.sourceType || "RSS",
      discovery: feed.discovery || "rss",
      extractionMethod: method
    };
  });
}

function normalizeUrl(value, base) {
  try {
    return new URL(value, base).toString();
  } catch {
    return "";
  }
}

function isLikelyOfficialOpportunityLink(item) {
  const text = `${item.title} ${item.summary} ${item.sourceUrl}`.toLowerCase();
  if (!item.sourceUrl || !/^https?:\/\//i.test(item.sourceUrl)) return false;
  if (item.sourceUrl.includes("#")) return false;
  if (/\.(js|css|png|jpg|jpeg|gif|svg|webp|ico|pdf|zip)(\?.*)?$/i.test(item.sourceUrl)) return false;
  if (includesAny(text, ["privacy", "cookie", "terms of use", "contact us", "sign in", "login", "unsubscribe"])) {
    return false;
  }
  return includesAny(text, officialDiscoveryTerms);
}

function parseHtmlLinks(html, page) {
  const pageTitle = metaContent(html, "og:title") || htmlTitle(html) || page.name;
  const pageSummary =
    metaContent(html, "description") ||
    metaContent(html, "og:description") ||
    opportunitySentence(readablePageText(html)) ||
    `${page.name} official page.`;

  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => {
      const url = normalizeUrl(match[1], page.url);
      const title = textOf(match[2]);
      return {
        title,
        summary: `${page.name} official listing.`,
        source: page.name,
        sourceUrl: url,
        date: "Recent",
        location: inferLocation(`${title} ${page.defaultLocation || page.name}`),
        defaultLocation: page.defaultLocation || "",
        sourceType: page.sourceType || "Official",
        discovery: "official-page",
        extractionMethod: "Web Scan"
      };
    })
    .filter((item) => item.title.length > 14 && item.title.length < 140 && item.sourceUrl)
    .filter(isLikelyOfficialOpportunityLink);

  const pageCandidate = {
    title: pageTitle,
    summary: pageSummary,
    source: page.name,
    sourceUrl: page.url,
    date: "Recent",
    location: inferLocation(`${pageTitle} ${pageSummary} ${page.defaultLocation || page.name}`),
    defaultLocation: page.defaultLocation || "",
    sourceType: page.sourceType || "Official",
    discovery: "official-page",
    extractionMethod: "Web Scan"
  };

  return dedupe([pageCandidate, ...links]).slice(0, config.maxItemsPerFeed);
}

function inferLocation(text) {
  const lower = String(text || "").toLowerCase();
  if (includesAny(lower, gujaratTerms)) return "Gujarat, India";
  if (lower.includes("bengaluru") || lower.includes("bangalore")) return "Bengaluru, India";
  if (lower.includes("mumbai")) return "Mumbai, India";
  if (lower.includes("new delhi") || lower.includes("delhi")) return "New Delhi, India";
  if (lower.includes("hyderabad")) return "Hyderabad, India";
  if (lower.includes("dubai")) return "Dubai, UAE";
  if (lower.includes("abu dhabi")) return "Abu Dhabi, UAE";
  if (lower.includes("doha") || lower.includes("qatar")) return "Doha, Qatar";
  if (lower.includes("singapore")) return "Singapore";
  if (lower.includes("tokyo") || lower.includes("osaka") || lower.includes("japan")) return "Japan";
  if (lower.includes("riyadh") || lower.includes("saudi")) return "Saudi Arabia";
  if (lower.includes("san francisco")) return "San Francisco, CA";
  if (lower.includes("san jose")) return "San Jose, CA";
  if (lower.includes("las vegas")) return "Las Vegas, NV";
  if (lower.includes("new york")) return "New York, NY";
  if (lower.includes("london")) return "London, UK";
  if (lower.includes("lisbon")) return "Lisbon, Portugal";
  if (lower.includes("helsinki")) return "Helsinki, Finland";
  if (lower.includes("geneva")) return "Geneva, Switzerland";
  if (includesAny(lower, indiaTerms)) return "India";
  if (includesAny(lower, nearIndiaTerms)) return "MENA / Near India";
  return "Global";
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

function canonicalTitleKey(value = "") {
  return String(value || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+[-–—|]\s+[^-–—|]+$/g, "")
    .replace(/\b(20\d{2})\b/g, "")
    .replace(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{1,2}(?:\s*(?:-|to|–|—)\s*\d{1,2})?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 7)
    .join(" ");
}

function dedupe(items) {
  const seen = new Set();
  return items.filter((item) => {
    const urlKey = (item.sourceUrl || "").toLowerCase().replace(/[?#].*$/, "").replace(/\/+$/, "");
    const titleKey = canonicalTitleKey(item.title);
    if (!item.title || !item.sourceUrl || !titleKey) return false;
    if (seen.has(urlKey) || seen.has(titleKey)) return false;
    seen.add(urlKey);
    seen.add(titleKey);
    return true;
  });
}

function isGenericListingPage(item) {
  if (["curated-event", "flagship-event", "api-event", "sponsored-feed", "funding-news"].includes(item.discovery)) {
    return false;
  }
  const title = (item.title || "").toLowerCase().trim();
  const url = (item.sourceUrl || "").toLowerCase();
  const isFlagshipRoot = includesAny(title, ["summit", "conference", "connect", "gtc", "dreamforce", "re:invent", "expo", "forum", "demo day", "festival"]);

  if (!isFlagshipRoot && genericTitleTerms.includes(title)) return true;
  if (title === "all tech events - techmeme" || title === "techmeme events") return true;
  if (!isFlagshipRoot && title.length < 18 && includesAny(title, ["program", "challenge", "startup", "career"])) return true;
  if (!isFlagshipRoot && genericUrlPatterns.some((pattern) => url.includes(pattern))) return true;

  try {
    const parsed = new URL(item.sourceUrl);
    const pathName = parsed.pathname.replace(/\/+$/, "").toLowerCase();
    if (!isFlagshipRoot && (pathName === "" || pathName === "/" || pathName === "/events" || pathName === "/intl/en-in" || pathName === "/programs")) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

function hasOldStaticYear(text) {
  const years = [...String(text || "").matchAll(/\b(20\d{2})\b/g)].map((match) => Number(match[1]));
  if (years.length === 0) return false;
  const hasCurrentOrFuture = years.some((year) => year >= currentYear && year <= nextYear + 1);
  const hasOld = years.some((year) => year < currentYear);
  return hasOld && !hasCurrentOrFuture;
}

function isPastEventItem(item) {
  if (item.eventEnd) {
    const end = new Date(item.eventEnd);
    if (!Number.isNaN(end.getTime())) return end.getTime() < Date.now();
  }
  if (item.discovery === "flagship-event") return false;
  const text = contentText(item);
  if (!includesAny(text, [...eventTerms, "deadline", "last date", "apply by"])) return false;
  const parsed = extractStructuredDateRange(text);
  if (!parsed) return false;
  return new Date(parsed.end).getTime() < Date.now();
}

function isRecentEnough(item) {
  if (item.discovery === "flagship-event") return !isPastEventItem(item);
  if (item.eventEnd) return !isPastEventItem(item);

  const parsed = item.date && item.date !== "Recent" && item.date !== "Upcoming" ? new Date(item.date) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) {
    return ["Official", "Opportunity", "Curated Events", "Sponsored Directory", "Aggregator Backup"].includes(item.sourceType);
  }
  const ageMs = Date.now() - parsed.getTime();
  const maxAgeMs = (config.maxArticleAgeDays || 14) * 24 * 60 * 60 * 1000;
  return ageMs <= maxAgeMs && ageMs >= -420 * 24 * 60 * 60 * 1000;
}

function isBusinessRelevant(item) {
  const text = contentText(item);
  const headlineAndSummary = `${item.title || ""} ${item.summary || ""}`.toLowerCase();

  // Curated, Flagship, and Structured API events are already validated by their dedicated parsers.
  if (["curated-event", "flagship-event", "api-event"].includes(item.discovery)) {
    if (includesAny(headlineAndSummary, academicBlockTerms)) return false;
    return !isPastEventItem(item);
  }

  // Sponsored directory RSS blogs list student/PhD links in their page sidebars — always check
  // academicBlockTerms on the article's own headline + summary, never on scraped blog sidebars!
  if (item.discovery === "sponsored-feed") {
    if (includesAny(headlineAndSummary, academicBlockTerms)) return false;
    if (includesAny(contentText(item).slice(0, 1200), ["african ceos", "african stars", "for african", "us citizens only", "eu citizens only"])) return false;
    if (hasOldStaticYear(headlineAndSummary)) return false;
    return includesAny(headlineAndSummary, [
      "founder", "startup", "entrepreneur", "business", "corporate", "tech", "techleaders",
      "ai", "artificial intelligence", "innovation", "digital", "marketing", "accelerator",
      "venture", "leadership", "summit", "executive", "impact lab", "intensive", "enterprise",
      "fellowship", "exchange"
    ]);
  }

  if (includesAny(headlineAndSummary, academicBlockTerms)) return false;
  if (includesAny(text, consumerBlockTerms)) return false;
  if (includesAny(text, genericBlockTerms)) return false;
  if (includesAny(text, productSalesBlockTerms)) return false;
  if (includesAny(headlineAndSummary, ["now hiring", "careers at", "jobs at", "open positions"])) return false;
  if (isGenericListingPage(item)) return false;
  if (hasOldStaticYear(headlineAndSummary)) return false;
  if (includesAny(headlineAndSummary, pastVideoTerms)) return false;
  if (isPastEventItem(item)) return false;

  // Newly funded company? Route directly to Rank 4 outreach lane!
  if (detectFundingLead(item).isLead) return true;

  // MNC RSS / news articles need actionable event/program/accelerator focus (not random product PR).
  const isMNC = includesAny(text, ["aws", "amazon", "microsoft", "google", "meta", "salesforce", "adobe", "apple", "nvidia", "openai"]);
  if (isMNC && item.discovery !== "official-page") {
    const isEventOrProgram = includesAny(text, [...eventTerms, ...founderProgramTerms, "applications open", "apply now", "cohort", "register"]);
    if (!isEventOrProgram) return false;
  }

  const hasFocus = includesAny(text, [
    ...gujaratTerms,
    ...founderTerms,
    ...adTechTerms,
    ...founderProgramTerms,
    "ai summit", "tech summit", "startup event", "business conference", "investor networking"
  ]);
  if (!hasFocus) return false;

  if (includesAny(text, passiveCoverageTerms) && !includesAny(text, strongActionTerms)) return false;
  return includesAny(text, actionableTerms);
}

function isCandidateRelevant(item) {
  if (["curated-event", "flagship-event", "api-event"].includes(item.discovery)) {
    return !isPastEventItem(item);
  }
  const headlineAndSummary = `${item.title || ""} ${item.summary || ""}`.toLowerCase();
  const text = contentText(item);
  if (includesAny(headlineAndSummary, academicBlockTerms)) return false;
  if (isGenericListingPage(item)) return false;
  if (hasOldStaticYear(headlineAndSummary)) return false;
  if (isPastEventItem(item)) return false;

  if (item.discovery === "sponsored-feed" || item.discovery === "funding-news") {
    return isBusinessRelevant(item);
  }
  if (["Official", "Opportunity", "Aggregator Backup"].includes(item.sourceType)) {
    return includesAny(text, [...opportunityTerms, ...eventTerms, ...founderTerms, ...adTechTerms, ...aiTopicTerms]);
  }
  return isBusinessRelevant(item);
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
    if (match?.[1]) return textOf(match[1]);
  }
  return "";
}

function htmlTitle(html) {
  return textOf(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
}

function readablePageText(html) {
  return textOf(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<\/(p|li|h1|h2|h3|section|article|div)>/gi, ". ")
  );
}

function opportunitySentence(text) {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 42 && sentence.length < 260);
  return (
    sentences.find((sentence) => includesAny(sentence, [...actionableTerms, ...founderTerms, ...sponsoredTerms])) ||
    sentences[0] ||
    ""
  );
}

function isBoilerplateSummary(value = "") {
  return includesAny(String(value).toLowerCase(), boilerplateSummaries);
}

function stripPublisherSuffix(title = "") {
  const match = title.match(/^(.{25,})\s+[-–—|]\s+([^-–—|]{3,42})$/);
  return match ? match[1].trim() : title;
}

function sanitizeTitle(rawTitle = "") {
  let clean = decodeEntities(rawTitle || "").trim();
  clean = clean.replace(/^Techmeme:\s*/i, "");
  clean = clean.replace(/^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\.?\s*\d{1,2}(?:\s*[-–—to]\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\.?\s*)?\d{1,2})?\s*/i, "");
  clean = clean.replace(/^(?:NEW DATES?|VIRTUAL|HYBRID):\s*/i, "");
  clean = clean.replace(/\s*(?:REGISTER FOR FREE|REGISTER NOW|REGISTER TODAY|APPLY NOW|APPLY TODAY|LEARN MORE|SUBMIT NOW|SAVE THE DATE)$/gi, "");
  clean = clean.replace(/\s+/g, " ").trim();
  return clean;
}

function shouldVerifyCandidatePage(item) {
  // Flagship pages, Luma, and JSON API items are already freshly fetched & structured.
  if (["flagship-event", "api-event"].includes(item.discovery)) return false;
  if (item.extractionMethod === "Next.js Hydration") return false;
  return ["Official", "Opportunity", "Aggregator Backup", "Global News", "News API", "Trusted India", "Sponsored Directory", "Curated Events"]
    .includes(item.sourceType);
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.requestTimeoutMs || 16000);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function verifyCandidatePage(item) {
  if (!shouldVerifyCandidatePage(item)) return item;

  let response;
  try {
    response = await fetchWithTimeout(item.sourceUrl, { headers: defaultFetchHeaders });
  } catch {
    // Keep curated events (Techmeme) even if organizer blocks datacenter fetch.
    return item.discovery === "curated-event" ? item : null;
  }

  if (!response.ok) {
    return item.discovery === "curated-event" ? item : null;
  }

  const resolvedUrl = response.url && /^https?:\/\//i.test(response.url) ? response.url : item.sourceUrl;
  const isGoogleWrapper = /(^|\.)news\.google\.com$/i.test(new URL(resolvedUrl).hostname);
  const html = await response.text();
  const bodyText = readablePageText(html).slice(0, 3200);
  const rawMetaTitle = sanitizeTitle(metaContent(html, "og:title") || htmlTitle(html));
  const rawMetaDesc = metaContent(html, "description") || metaContent(html, "og:description");

  const safeMetaTitle = isGoogleWrapper || rawMetaTitle.toLowerCase() === "google news" ? "" : rawMetaTitle;
  const safeMetaDesc = rawMetaDesc && !isBoilerplateSummary(rawMetaDesc) && rawMetaDesc.length > 24 ? rawMetaDesc.trim() : "";

  const description = safeMetaDesc || (!isGoogleWrapper ? opportunitySentence(bodyText) : "") || (!isBoilerplateSummary(item.summary) ? item.summary : "");

  // Clean title: preserve curated event title or funding headline; upgrade vague scraped anchor labels.
  let finalTitle = sanitizeTitle(item.title);
  if (item.discovery === "official-page" && safeMetaTitle.length > 10 && finalTitle.length < 32) {
    finalTitle = safeMetaTitle;
  }
  if (isGoogleWrapper) {
    finalTitle = stripPublisherSuffix(finalTitle);
  }

  // Extract dates from verified page if none set yet.
  let eventStart = item.eventStart || "";
  let eventEnd = item.eventEnd || "";
  if (!eventStart && item.discovery !== "funding-news") {
    const extracted = extractStructuredDateRange(`${finalTitle} ${description} ${bodyText.slice(0, 800)}`);
    if (extracted) {
      eventStart = extracted.start;
      eventEnd = extracted.end;
    }
  }

  const location = item.location && item.location !== "Global"
    ? item.location
    : inferLocation(`${finalTitle} ${description}`);

  return {
    ...item,
    sourceUrl: resolvedUrl,
    linkIsWrapper: isGoogleWrapper,
    title: finalTitle,
    summary: (description || `${finalTitle} — verified opportunity.`).slice(0, 340),
    eventStart,
    eventEnd,
    location,
    searchText: `${finalTitle} ${description} ${isGoogleWrapper ? "" : bodyText}`.slice(0, 4800)
  };
}

async function mapWithConcurrency(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

async function verifyCandidatePages(items) {
  const slice = items.slice(0, config.maxCandidatePagesToVerify || 600);
  const results = await mapWithConcurrency(slice, config.verifyConcurrency || 8, async (item) => {
    try {
      return await verifyCandidatePage(item);
    } catch {
      return item.discovery === "curated-event" ? item : null;
    }
  });
  return results.filter(Boolean);
}

function buildNextMoves(priority, item) {
  switch (priority.rank) {
    case 1:
      return [
        "Verify exact covered costs (flight, hotel stay, meals, visa letter) on the official page.",
        "Note the application deadline and prepare the HandiAds founder bio + 1-page deck.",
        "Apply early — funded cohorts review rolling submissions."
      ];
    case 2:
      return [
        `Check direct flights from Ahmedabad/Mumbai to ${item.location || "venue"}.`,
        "Request a startup/founder delegate pass before standard pricing closes.",
        "Book 8–10 LinkedIn meetings with exhibitors & founders 2 weeks ahead."
      ];
    case 3:
      return [
        "Review confirmed keynote & speaker roster; shortlist 3 high-value contacts.",
        "Send a short pre-event LinkedIn note referencing their upcoming talk.",
        "Capture authority clips & takeaways at the venue for HandiAds Reels."
      ];
    case 4: {
      const company = priority.signals?.funding?.company || "this startup";
      return [
        `Open ${company}'s Meta Ad Library & Google Ads Transparency Center links below.`,
        "Spot 1 concrete creative, hook, or funnel gap in their current live ads.",
        "Send the customized 3-line founder DM below with a 60-second Loom audit offer."
      ];
    }
    default:
      return [
        "Verify official link and check if it warrants a client alert or Reel breakdown.",
        "Save lead only if it unlocks direct meetings, travel, or client revenue."
      ];
  }
}

function classify(item) {
  const routing = routingText(item);
  const content = contentText(item);
  const priority = assignRank(item);
  const highlights = buildEventHighlights(item, priority);

  const tags = new Set();
  if (priority.signals.sponsorship.level !== "none" || includesAny(content, sponsoredTerms)) tags.add("sponsored");
  if (includesAny(content, aiTopicTerms)) tags.add("ai");
  if (includesAny(content, adTechTerms)) tags.add("ads");
  if (includesAny(routing, gujaratTerms)) tags.add("gujarat");
  if (includesAny(content, marketTerms)) tags.add("founder");
  if (priority.rank === 3) tags.add("vip");
  if (priority.rank === 4) tags.add("funding");

  const reachTier = priority.signals.reach.tier;
  const distanceFromIndia = ["home", "india", "near"].includes(reachTier)
    ? "near"
    : reachTier === "medium"
      ? "medium"
      : reachTier === "remote"
        ? "remote"
        : "far";

  const sponsorship = priority.signals.sponsorship.level === "full"
    ? `Fully covered (${highlights.perks.join(", ") || priority.signals.sponsorship.evidence.join(", ")})`
    : priority.signals.sponsorship.level === "partial"
      ? `Partial support (${highlights.perks.join(", ") || priority.signals.sponsorship.evidence.join(", ")})`
      : priority.rank === 4
        ? "Client outreach lead (no travel needed)"
        : "Self-funded ticket & travel";

  const outreach = priority.rank === 4
    ? buildOutreach({
        company: priority.signals.funding.company,
        text: `${item.title}. ${item.summary}. ${item.searchText || ""}`,
        location: item.location,
        amountUsd: priority.signals.funding.amountUsd,
        indiaBased: priority.signals.funding.indiaBased
      })
    : priority.rank === 3 || priority.rank === 2
      ? buildEventContacts({
          title: item.title,
          text: `${item.title}. ${item.summary}. ${item.searchText || ""}`,
          sourceUrl: item.sourceUrl,
          speakers: [...(item.structuredSpeakers || []), ...(item.hintSpeakers || [])]
        })
      : null;

  const { searchText, hintSpeakers, hintTags, structuredSpeakers, contextNote, ...cleanItem } = item;

  return {
    ...cleanItem,
    id: slugify(`${item.title}-${item.source || ""}`),
    tags: [...tags],
    sponsorship,
    distanceFromIndia,
    highlights,
    why: highlights.whyHandiAds,
    cost: highlights.travelNote,
    nextMoves: buildNextMoves(priority, item),
    outreach,
    priority: {
      ...priority,
      label: priority.rankLabel
    }
  };
}

function isSeenTooLongAgo(item, history, now) {
  // Upcoming events stay visible on the radar until after they happen!
  if (item.discovery === "flagship-event") return false;
  if (item.eventEnd && new Date(item.eventEnd).getTime() > now.getTime()) return false;

  const urlKey = (item.sourceUrl || "").toLowerCase().replace(/[?#].*$/, "");
  const titleKey = canonicalTitleKey(item.title);
  const firstSeen = history[urlKey] || history[titleKey];
  if (!firstSeen) return false;

  const daysOld = (now - new Date(firstSeen)) / (1000 * 60 * 60 * 24);
  return daysOld > (config.repeatSuppressionDays || 10);
}

function selectDailyItems(ranked) {
  const quotas = config.rankQuotas || { 1: 5, 2: 6, 3: 5, 4: 6, 5: 2 };
  const minScores = config.minScoreByRank || { 1: 35, 2: 34, 3: 34, 4: 38, 5: 48 };
  const softCap = config.maxPerSource || 3;
  const hardCap = config.maxPerSourceHard || 5;
  const totalCap = config.maxPerSourceTotal || 8;

  const selected = [];
  const totalBySource = new Map();
  const seenFundingCompanies = new Set();

  for (const rank of [1, 2, 3, 4, 5]) {
    const pool = ranked
      .filter((item) => item.priority.rank === rank)
      .filter((item) => item.priority.score >= (minScores[rank] ?? 0))
      .sort((a, b) => b.priority.score - a.priority.score);

    const laneBySource = new Map();
    let taken = 0;

    for (const pass of [1, 2]) {
      const cap = pass === 1 ? softCap : hardCap;
      for (const item of pool) {
        if (taken >= (quotas[rank] ?? 0)) break;
        if (selected.includes(item)) continue;
        // Deduplicate Rank 4 funded companies (e.g. Prozo covered by both Entrackr and Inc42)
        if (rank === 4) {
          const companyKey = (item.priority?.signals?.funding?.company || "").toLowerCase().trim();
          const isDupCompany = companyKey && [...seenFundingCompanies].some(
            (seen) => seen === companyKey || (companyKey.length >= 4 && seen.endsWith(` ${companyKey}`)) || (seen.length >= 4 && companyKey.endsWith(` ${seen}`))
          );
          if (isDupCompany) continue;
        }
        const inLane = laneBySource.get(item.source) || 0;
        const inFeed = totalBySource.get(item.source) || 0;
        if (inLane >= cap || inFeed >= totalCap) continue;
        selected.push(item);
        if (rank === 4) {
          const companyKey = (item.priority?.signals?.funding?.company || "").toLowerCase().trim();
          if (companyKey) seenFundingCompanies.add(companyKey);
        }
        laneBySource.set(item.source, inLane + 1);
        totalBySource.set(item.source, inFeed + 1);
        taken += 1;
      }
    }
  }

  return selected.sort((a, b) =>
    a.priority.rank - b.priority.rank || b.priority.score - a.priority.score
  );
}

async function researchSelectedLeads(items) {
  const leads = items.filter((item) => item.priority.rank === 4 && item.outreach);
  if (leads.length === 0) return items;

  const fetchPage = async (url) => {
    const response = await fetchWithTimeout(url, { headers: defaultFetchHeaders });
    if (!response.ok) return "";
    return response.text();
  };

  const dossiers = await mapWithConcurrency(leads, config.researchConcurrency || 4, async (item) => {
    try {
      return await buildDossier({
        company: item.outreach.company,
        articleUrl: item.sourceUrl,
        articleText: `${item.title}. ${item.summary}`,
        amountUsd: item.priority.signals?.funding?.amountUsd || 0,
        investors: item.priority.signals?.funding?.investors || [],
        indiaBased: item.priority.signals?.funding?.indiaBased ?? true,
        fetchPage
      });
    } catch {
      return null;
    }
  });

  leads.forEach((item, index) => {
    const dossier = dossiers[index];
    if (!dossier) return;
    item.dossier = dossier;
    if (dossier.people.length > 0) {
      item.outreach.people = dossier.people.map((person) => ({
        ...person,
        linkedInUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${person.name} ${item.outreach.company}`)}`
      }));
    }
    const extraChannels = [];
    if (dossier.website) extraChannels.push({ label: "Official Website", url: dossier.website, kind: "official" });
    if (dossier.googleAdsUrl) extraChannels.push({ label: "Google Ads Transparency", url: dossier.googleAdsUrl, kind: "audit" });
    if (dossier.linkedInCompanyUrl) extraChannels.push({ label: "Company LinkedIn", url: dossier.linkedInCompanyUrl, kind: "linkedin" });
    item.outreach.channels = [...extraChannels, ...item.outreach.channels].slice(0, 6);
  });

  return items;
}

// Deep-digs selected event websites (Ranks 1, 2, 3, 5) to confirm exact funded parts
// (flights vs. hotel vs. pass), locate direct Sponsored / Hosted Buyer / Free Pass URLs,
// extract exact exhibition venues, and attach accurate AMD/BOM flight + venue hotel budgets.
async function enrichEventsWithTravelAndFunding(items) {
  const events = items.filter((item) => item.priority.rank !== 4);
  if (events.length === 0) return items;

  const fetchPage = async (url) => {
    const response = await fetchWithTimeout(url, { headers: defaultFetchHeaders });
    if (!response.ok) return "";
    return response.text();
  };

  const details = await mapWithConcurrency(events, config.researchConcurrency || 4, async (item) => {
    try {
      return await digEventFundingDetails(item, fetchPage);
    } catch {
      return {};
    }
  });

  events.forEach((item, index) => {
    const fundingDetail = details[index] || {};
    const travelPlan = buildTravelBudget(item, fundingDetail);
    if (!travelPlan) return;

    item.travelPlan = travelPlan;
    item.sponsorship = travelPlan.fundingSummary;
    item.cost = travelPlan.flightStatus;

    // Refresh perks strictly from deep-verified coverage (never false positives!)
    const verifiedPerks = [];
    if (travelPlan.coverage.flight === "covered") verifiedPerks.push("Flights Covered");
    if (travelPlan.coverage.hotel === "covered") verifiedPerks.push("Hotel Stay Covered");
    if (travelPlan.coverage.pass === "covered") verifiedPerks.push("Free / Hosted Pass");
    if (travelPlan.coverage.meals === "covered") verifiedPerks.push("Meals / Transfers");

    if (!item.highlights) item.highlights = { perks: [], bullets: [], leaders: [] };
    item.highlights.perks = verifiedPerks;
    item.highlights.travelNote = travelPlan.estimatedOutOfPocketMinInr === 0 && travelPlan.estimatedOutOfPocketMaxInr === 0
      ? "₹0 travel & stay"
      : `Est. ${travelPlan.estimatedOutOfPocketRange} (AMD · ${travelPlan.nights}n)`;

    // Make bullet 1 ultra-specific about exact venue & what part is funded
    const venueLine = travelPlan.venue && travelPlan.venue !== "Exhibition Venue"
      ? `Venue: ${travelPlan.venue} (${item.location}).`
      : "";
    const existingBullets = (item.highlights.bullets || []).filter(
      (b) => !/^covered perks:/i.test(b)
    );
    item.highlights.bullets = [
      travelPlan.fundingSummary,
      venueLine,
      ...existingBullets
    ].filter(Boolean).slice(0, 3);

    // Strip internal helper hints before writing JSON
    delete item.hostedBuyerVerified;
    delete item.fundingHints;
  });

  return items;
}

async function fetchFeed(feed) {
  const response = await fetchWithTimeout(feed.url, { headers: defaultFetchHeaders });
  if (!response.ok) throw new Error(`${feed.name} failed with ${response.status}`);
  const xml = await response.text();
  return parseRss(xml, feed).slice(0, config.maxItemsPerFeed);
}

async function fetchHtmlPage(page) {
  const response = await fetchWithTimeout(page.url, { headers: defaultFetchHeaders });
  if (!response.ok) throw new Error(`${page.name} failed with ${response.status}`);
  const html = await response.text();
  if (page.parser === "techmeme") return parseTechmemeEvents(html, page);
  if (page.parser === "luma") return parseLumaNextData(html, page);
  if (page.parser === "flagship") return parseFlagshipEventPage(html, page);
  return parseHtmlLinks(html, page);
}

async function fetchJsonApi(source) {
  if (source.parser === "microsoft-events") {
    return fetchMicrosoftEventsApi(source, fetchWithTimeout, defaultFetchHeaders);
  }
  if (source.parser === "devpost") {
    return fetchDevpostApi(source, fetchWithTimeout, defaultFetchHeaders);
  }
  return [];
}

async function fetchGdelt() {
  const results = await Promise.allSettled(
    (config.gdeltQueries || []).map(async (query) => {
      const url = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
      url.searchParams.set("query", query);
      url.searchParams.set("mode", "ArtList");
      url.searchParams.set("format", "json");
      url.searchParams.set("maxrecords", "15");
      url.searchParams.set("sort", "HybridRel");
      const response = await fetchWithTimeout(url, { headers: defaultFetchHeaders });
      if (!response.ok) throw new Error(`GDELT failed with ${response.status}`);
      const data = await response.json();
      return (data.articles || []).map((article) => ({
        title: article.title || "",
        summary: article.seendate ? `Global news report (${article.domain || "GDELT"}).` : "Global news report.",
        source: article.domain || "GDELT",
        sourceUrl: article.url,
        date: article.seendate || "Recent",
        location: inferLocation(`${article.title} ${article.domain}`),
        sourceType: "Global News",
        discovery: "api-news",
        extractionMethod: "GDELT API"
      }));
    })
  );
  return results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
}

async function fetchNewsApi() {
  const apiKey = process.env.NEWS_API_KEY;
  if (!apiKey) return [];
  const results = await Promise.allSettled(
    (config.newsApiQueries || []).map(async (query) => {
      const url = new URL("https://newsapi.org/v2/everything");
      url.searchParams.set("q", query);
      url.searchParams.set("language", "en");
      url.searchParams.set("sortBy", "publishedAt");
      url.searchParams.set("pageSize", "30");
      url.searchParams.set("apiKey", apiKey);
      const response = await fetchWithTimeout(url);
      if (!response.ok) return [];
      const data = await response.json();
      return (data.articles || []).map((article) => ({
        title: article.title || "",
        summary: article.description || "",
        source: article.source?.name || "NewsAPI",
        sourceUrl: article.url,
        date: article.publishedAt || "Recent",
        location: inferLocation(`${article.title} ${article.description}`),
        sourceType: "News API",
        discovery: "api-news",
        extractionMethod: "NewsAPI"
      }));
    })
  );
  return results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
}

async function fetchTheNewsApi() {
  const apiKey = process.env.THENEWSAPI_KEY;
  if (!apiKey) return [];
  const results = await Promise.allSettled(
    (config.newsApiQueries || []).map(async (query) => {
      const url = new URL("https://api.thenewsapi.com/v1/news/all");
      url.searchParams.set("api_token", apiKey);
      url.searchParams.set("search", query);
      url.searchParams.set("language", "en");
      url.searchParams.set("limit", "10");
      const response = await fetchWithTimeout(url);
      if (!response.ok) return [];
      const data = await response.json();
      return (data.data || []).map((article) => ({
        title: article.title || "",
        summary: article.description || article.snippet || "",
        source: article.source || article.domain || "TheNewsAPI",
        sourceUrl: article.url,
        date: article.published_at || "Recent",
        location: inferLocation(`${article.title} ${article.description}`),
        sourceType: "News API",
        discovery: "api-news",
        extractionMethod: "TheNewsAPI"
      }));
    })
  );
  return results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
}

function countBy(items, keyFn) {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

async function run() {
  const historyPath = path.join(path.dirname(config.outputPath), "news-history.json");
  let history = {};
  try {
    history = JSON.parse(await readFile(historyPath, "utf8"));
  } catch {
    history = {};
  }
  const now = new Date();

  const sourceJobs = [
    ...(config.jsonApiSources || []).map((source) => ({ source, type: "json-api", job: fetchJsonApi(source) })),
    ...(config.flagshipEventPages || []).map((source) => ({ source: { ...source, parser: "flagship" }, type: "flagship-schema", job: fetchHtmlPage({ ...source, parser: "flagship" }) })),
    ...(config.curatedPages || []).map((source) => ({ source, type: source.parser || "curated", job: fetchHtmlPage(source) })),
    ...(config.officialPages || []).map((source) => ({ source, type: "html", job: fetchHtmlPage(source) })),
    ...(config.trustedRssFeeds || []).map((source) => ({ source, type: "rss", job: fetchFeed(source) })),
    ...(config.googleBackupFeeds || []).map((source) => ({ source, type: "google-rss", job: fetchFeed(source) })),
    { source: { name: "GDELT Global API" }, type: "api", job: fetchGdelt() },
    { source: { name: "NewsAPI Optional" }, type: "api", job: fetchNewsApi() },
    { source: { name: "TheNewsAPI Optional" }, type: "api", job: fetchTheNewsApi() }
  ];

  const results = await Promise.allSettled(sourceJobs.map((entry) => entry.job));
  const failedFeeds = results
    .map((result, index) => ({ result, feed: sourceJobs[index].source }))
    .filter(({ result }) => result.status === "rejected")
    .map(({ result, feed }) => ({
      name: feed.name,
      error: result.reason?.message || "Unknown error"
    }));

  for (const failure of failedFeeds) {
    console.warn(`Feed failed: ${failure.name} - ${failure.error}`);
  }

  const fetched = results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  const uniqueFetched = dedupe(fetched);
  const recentCandidates = uniqueFetched.filter(isRecentEnough);
  const candidates = recentCandidates.filter(isCandidateRelevant);
  const verifiedCandidates = await verifyCandidatePages(candidates);
  const ranked = dedupe(verifiedCandidates)
    .filter(isBusinessRelevant)
    .filter((item) => !isSeenTooLongAgo(item, history, now))
    .map(classify)
    .filter((item) => item.tags.length > 0 || item.priority.rank <= 4);

  const selected = selectDailyItems(ranked);
  await Promise.all([
    researchSelectedLeads(selected),
    enrichEventsWithTravelAndFunding(selected)
  ]);
  const items = selected;

  const fetchedBySource = countBy(fetched, (i) => i.source);
  const candidatesBySource = countBy(candidates, (i) => i.source);
  const verifiedBySource = countBy(verifiedCandidates, (i) => i.source);
  const finalBySource = countBy(items, (i) => i.source);
  const failedBySource = Object.fromEntries(failedFeeds.map((f) => [f.name, f.error]));

  const sourceStats = sourceJobs.map(({ source, type }) => ({
    name: source.name,
    type,
    fetched: fetchedBySource[source.name] || 0,
    candidates: candidatesBySource[source.name] || 0,
    verified: verifiedBySource[source.name] || 0,
    final: finalBySource[source.name] || 0,
    error: failedBySource[source.name] || ""
  }));

  const protocolsUsed = countBy(items, (i) => i.extractionMethod || "Web Scan");

  const output = {
    generatedAt: now.toISOString(),
    timezone: "Asia/Kolkata",
    engineVersion: "2.0-multi-protocol",
    status: "live-multi-protocol-verified",
    searchedFeeds: sourceJobs.length,
    sourcePlan: {
      jsonApiSources: (config.jsonApiSources || []).length,
      flagshipEventPages: (config.flagshipEventPages || []).length,
      curatedPages: (config.curatedPages || []).length,
      officialPages: (config.officialPages || []).length,
      trustedRssFeeds: (config.trustedRssFeeds || []).length,
      googleBackupFeeds: (config.googleBackupFeeds || []).length,
      fetchedSignals: fetched.length,
      uniqueSignals: uniqueFetched.length,
      recentSignals: recentCandidates.length,
      candidatePagesQueued: candidates.length,
      candidatePagesVerified: verifiedCandidates.length,
      rankedSignals: ranked.length,
      finalItems: items.length,
      protocolsUsed,
      newsApiEnabled: Boolean(process.env.NEWS_API_KEY),
      theNewsApiEnabled: Boolean(process.env.THENEWSAPI_KEY)
    },
    rankBreakdown: Object.fromEntries(
      [1, 2, 3, 4, 5].map((rank) => {
        const pool = ranked.filter((item) => item.priority.rank === rank);
        const published = items.filter((item) => item.priority.rank === rank);
        return [
          `rank${rank}`,
          {
            name: RANK_DEFINITIONS[rank].name,
            available: pool.length,
            published: published.length,
            topScores: pool.map((i) => i.priority.score).sort((a, b) => b - a).slice(0, 5)
          }
        ];
      })
    ),
    sourceStats,
    failedFeeds,
    items
  };

  if (items.length === 0 && fetched.length === 0 && failedFeeds.length > 0) {
    try {
      const previous = JSON.parse(await readFile(config.outputPath, "utf8"));
      if (Array.isArray(previous.items) && previous.items.length > 0) {
        previous.status = "using-last-successful-feed";
        previous.lastFailedRefreshAt = output.generatedAt;
        previous.failedFeeds = failedFeeds;
        await writeFile(config.outputPath, JSON.stringify(previous, null, 2));
        console.warn("No fresh items fetched. Kept previous feed.");
        return;
      }
    } catch {
      console.warn("No fresh items fetched and no previous feed available.");
    }
  }

  items.forEach((item) => {
    const urlKey = (item.sourceUrl || "").toLowerCase().replace(/[?#].*$/, "");
    const titleKey = canonicalTitleKey(item.title);
    if (!history[urlKey]) history[urlKey] = now.toISOString();
    if (!history[titleKey]) history[titleKey] = now.toISOString();
  });
  for (const [key, dateStr] of Object.entries(history)) {
    if ((now - new Date(dateStr)) / (1000 * 60 * 60 * 24) > 21) {
      delete history[key];
    }
  }
  await writeFile(historyPath, JSON.stringify(history, null, 2));
  await mkdir(path.dirname(config.outputPath), { recursive: true });
  await writeFile(config.outputPath, JSON.stringify(output, null, 2), "utf8");
  console.log(`Saved ${items.length} items to ${config.outputPath}`);
  console.log("Rank breakdown:", JSON.stringify(
    Object.fromEntries(Object.entries(output.rankBreakdown).map(([k, v]) => [k, `${v.published}/${v.available}`]))
  ));
  console.log("Protocols:", JSON.stringify(protocolsUsed));
}

function runSelfTest() {
  const checks = [];
  const assert = (name, cond) => checks.push({ name, passed: Boolean(cond) });

  // 1. Word-boundary check
  assert("word boundary prevents ai matching dubai", !includesAny("dubai summit", ["ai"]));
  assert("word boundary allows microsoft events mentioning teams", isBusinessRelevant({
    title: "Microsoft AI Summit Bengaluru 2027",
    summary: "Join product teams and founders for Microsoft AI Summit in Bengaluru. Register now.",
    source: "Microsoft Events API",
    sourceUrl: "https://msevents.microsoft.com/event?id=123",
    location: "Bengaluru, India",
    discovery: "api-event",
    eventEnd: "2027-06-10T00:00:00Z"
  }));

  // 2. Exact 4-lane priority order (Pure B2B — zero fellowships/internships/courses)
  const r1 = assignRank({
    title: "Seamless Middle East 2027 Hosted Buyer Program (Dubai)",
    summary: "Complimentary round-trip airfare and hotel stay covered for qualified agency & e-commerce buyers.",
    location: "Dubai, UAE",
    discovery: "flagship-event"
  });
  assert("Rank 1: Sponsored B2B hosted buyer / hotel + flight", r1.rank === 1);

  const r2 = assignRank({
    title: "Affiliate World Dubai 2027",
    summary: "World's #1 performance marketing and e-commerce conference in Dubai, UAE.",
    location: "Dubai, UAE",
    discovery: "flagship-event"
  });
  assert("Rank 2: Near India (Dubai performance marketing summit)", r2.rank === 2);

  const r3President = assignRank({
    title: "European Digital Innovation Summit 2027",
    summary: "Address by the President of France and Cabinet Ministers on AI regulation and entrepreneurship.",
    location: "Paris, France",
    discovery: "curated-event"
  });
  assert("Rank 3: Country President qualifies standalone without Big Tech brand", r3President.rank === 3 && r3President.signals.vip.level === "head-of-state");

  const r3Exec = assignRank({
    title: "Adobe Summit 2027",
    summary: "Chief Marketing Officer and VP of Product keynotes from Adobe and enterprise marketing leaders.",
    location: "Las Vegas, NV",
    discovery: "flagship-event"
  });
  assert("Rank 3: MNC executive role qualifies dynamically", r3Exec.rank === 3);

  const r4Funding = assignRank({
    title: "Prozo raises $38 Mn Series C round led by L Catterton",
    summary: "Indian supply chain startup Prozo raises fresh funding to scale across India.",
    location: "India",
    defaultLocation: "India",
    source: "Entrackr India",
    discovery: "funding-news"
  });
  assert("Rank 4: Funded Indian startup routes to outreach lane", r4Funding.rank === 4 && r4Funding.signals.funding.company === "Prozo");

  // 3. VC fund close should NOT masquerade as startup funding lead
  const vcClose = detectFundingLead({
    title: "Blume Ventures closes fifth fund at $260 Mn",
    summary: "Venture capital firm closes new fund."
  });
  assert("VC fund close excluded from startup outreach", !vcClose.isLead);

  // 4. Fellowships, internships, courses & training programs MUST BE BLOCKED
  assert("M3 Fellowship blocked", !isBusinessRelevant({
    title: "M3 Fellowship 2027 in London, UK (Fully Funded)",
    summary: "1-3 month fully funded AI security fellowship in London.",
    discovery: "rss",
    sourceUrl: "https://example.com/m3-fellowship"
  }));
  assert("Internship & course blocked", !isBusinessRelevant({
    title: "Marketing Internship and AI Training Course 2027",
    summary: "Free online course and internship for young graduates.",
    discovery: "rss",
    sourceUrl: "https://example.com/course"
  }));
  assert("B2B Trade Mission passes", isBusinessRelevant({
    title: "India-UAE Business Delegation & Trade Mission to GITEX Dubai 2027",
    summary: "Applications open for Indian founders and agencies to exhibit at Dubai summit with airfare subsidy.",
    discovery: "rss",
    sourceUrl: "https://example.com/trade-mission"
  }));

  // 5. Techmeme parser
  const parsedTm = parseEventRow("/r2/www.nvidia.com_gtc-a1B2c3D4.htm", "Mar 15-18 NVIDIA GTC San Jose, CA", new Date("2026-12-18"));
  assert("Techmeme row parses date, city, and organizer URL", parsedTm && parsedTm.location === "San Jose, CA" && parsedTm.organiserUrl === "https://www.nvidia.com/gtc");

  // 6. Highlights extraction
  const hl = buildEventHighlights({
    title: "TechLeaders Exchange Program 2027",
    summary: "Round-trip airfare and hotel accommodation provided for tech founders.",
    location: "USA",
    eventStart: "2027-04-10T09:00:00Z",
    eventEnd: "2027-04-14T18:00:00Z"
  }, r1);
  assert("Highlights detect Flights and Hotel perks", hl.perks.includes("Flights / Travel Grant") && hl.perks.includes("Hotel Stay"));

  // 7. Dossier utilities
  assert("Corroboration distinguishes right vs wrong company", corroborationScore("battery swapping network ev india", "Yuma Energy battery swapping network", "Yuma Energy") >= 2);
  assert("Email extractor filters junk", extractEmails("Reach founders@acme.in or noreply@acme.in").length === 1);
  assert("People extractor finds founder name", extractPeople("Co-founder Aarav Mehta said they will scale ads.").length === 1);
  assert("Guess domains returns candidates", guessCompanyDomains("Prozo").includes("prozo.in"));
  assert("Team extractor parses team cards", extractTeamPeople("Nikhil Kamath | Co-Founder").length === 1);
  assert("looksLikeSentence rejects nav menu", !looksLikeSentence("Home About Shop Cart Login"));
  assert("VIP head of state check", detectVipAttendance("Prime Minister inaugurates Global AI Summit").level === "head-of-state");
  assert("Structured date parser handles NVIDIA GTC format", extractStructuredDateRange("NVIDIA GTC AI Conference 2027 | March 15–18 | San Jose, CA") !== null);

  // 8. False-funding trap & accurate AMD/BOM travel + hotel cost engine
  const trapCheck = assignRank({
    title: "Techarena 2027",
    summary: "Paid tickets €229. Agencies buy a ticket. Fully funded ex-scaleups are excluded.",
    location: "Stockholm",
    discovery: "curated-event"
  });
  assert("False funding phrase 'fully funded ex-scaleups' does NOT trigger Rank 1", trapCheck.rank !== 1);

  const dubaiSelf = buildTravelBudget(
    { title: "Seamless Dubai", location: "Dubai, UAE", eventStart: "2027-05-25T00:00:00Z", eventEnd: "2027-05-26T00:00:00Z", priority: { rank: 2 } },
    { flightCovered: false, hotelCovered: false, passCovered: true, venueName: "Dubai World Trade Centre" }
  );
  assert("Dubai self-funded computes AMD direct 3h 20m & DWTC hotel", dubaiSelf.amdFlight.duration.includes("3h 20m") && dubaiSelf.hotelNearVenue.minNightInr === 7500 && dubaiSelf.estimatedOutOfPocketMinInr === 18000 + 3 * 7500);

  const dubaiHotelOnly = buildTravelBudget(
    { title: "Dubai Summit", location: "Dubai, UAE", eventStart: "2027-05-25T00:00:00Z", eventEnd: "2027-05-26T00:00:00Z", priority: { rank: 1 } },
    { flightCovered: false, hotelCovered: true, passCovered: true }
  );
  assert("Hotel-only sponsored zeroes hotel cost and budgets AMD flight only", dubaiHotelOnly.estimatedOutOfPocketMinInr === 18000 && /Hotel Stay Sponsored/i.test(dubaiHotelOnly.hotelStatus));

  const fullyHosted = buildTravelBudget(
    { title: "IMEX Frankfurt Hosted Buyer", location: "Frankfurt, Germany", priority: { rank: 1 } },
    { flightCovered: true, hotelCovered: true, passCovered: true, mealsCovered: true }
  );
  assert("Fully hosted buyer zeroes both flights and hotel", fullyHosted.estimatedOutOfPocketMinInr === 0 && fullyHosted.estimatedOutOfPocketMaxInr === 0);

  const prozoInc42 = detectFundingLead({
    title: "Supply Chain Startup Prozo Raises ₹330 Cr In L Catterton-Led Round",
    summary: "Prozo raised Series C capital."
  });
  assert("Descriptor-prefixed funding headline extracts clean brand name", prozoInc42.isLead && prozoInc42.company === "Prozo");

  const failed = checks.filter((c) => !c.passed);
  if (failed.length > 0) {
    throw new Error(`Self-test failed (${failed.length}): ${failed.map((f) => f.name).join("; ")}`);
  }
  console.log(`Self-test passed (${checks.length} checks).`);
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
} else {
  run()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("News agent failed:", error);
      process.exit(1);
    });
}
