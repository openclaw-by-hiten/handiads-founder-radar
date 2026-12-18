// Builds a verified company research dossier for Rank 4 (Newly Funded Agency Outreach) leads.
// Never scrapes LinkedIn and never invents contacts: corroborates candidate websites against
// article terms so two companies sharing a name are never confused.

import { extractPeople, googleAdsTransparencyUrl, metaAdLibraryUrl } from "./outreach.mjs";

const MEDIA_HOSTS = [
  "inc42.com", "yourstory.com", "techcrunch.com", "entrackr.com", "economictimes.com",
  "indiatimes.com", "livemint.com", "moneycontrol.com", "business-standard.com",
  "venturebeat.com", "theverge.com", "reuters.com", "bloomberg.com", "forbes.com",
  "crunchbase.com", "tracxn.com", "medium.com", "substack.com", "prnewswire.com",
  "businesswire.com", "google.com", "youtube.com", "wikipedia.org", "gov.in"
];

const SOCIAL_HOSTS = [
  "linkedin.com", "twitter.com", "x.com", "facebook.com", "instagram.com",
  "threads.net", "t.me", "whatsapp.com", "reddit.com", "github.com"
];

const PROFILE_PATHS = ["", "/about", "/about-us", "/team", "/our-team", "/leadership", "/contact", "/contact-us", "/company"];

const ROLE_WORDS =
  "founder|co-founder|cofounder|ceo|chief executive|cto|cmo|coo|cfo|chief marketing officer|" +
  "chief growth officer|chief business officer|managing director|president|vice president|" +
  "vp marketing|vp growth|head of growth|head of marketing|head of digital|marketing lead|" +
  "growth lead|business head|country head|director";

const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const JUNK_EMAIL_PREFIXES = ["noreply", "no-reply", "donotreply", "example", "sentry", "wixpress", "u003e"];
const CANDIDATE_TLDS = [".com", ".in", ".co", ".ai", ".io", ".co.in", ".net", ".tech"];

const PARKED_MARKERS = [
  "domain is for sale", "buy this domain", "this domain is parked", "domain parking",
  "godaddy.com/domainsearch", "sedo.com", "hugedomains", "namecheap parking",
  "website coming soon", "under construction"
];

const STOP_TOKENS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "has", "have", "will", "its",
  "raises", "raised", "round", "funding", "startup", "startups", "company", "million",
  "crore", "series", "seed", "expand", "expansion", "launch", "launches", "new",
  "india", "indian", "business", "market", "team", "said", "says", "also", "more"
]);

const ROLE_SCAN = new RegExp(`\\b(?:${ROLE_WORDS})\\b(?:\\s*(?:and|&)\\s*(?:${ROLE_WORDS})\\b)?`, "gi");
const NAME_BEFORE_ROLE = /([A-Z][a-z]+(?:\s+[A-Z][A-Za-z'.-]+){1,2})\s*[,|/·:-]{0,3}\s*$/;
const NAME_AFTER_ROLE = /^[\s,|/·:-]*([A-Z][a-z]+(?:\s+[A-Z][A-Za-z'.-]+){1,2})/;

const NAME_STOPWORDS = new Set([
  "team", "meet", "our", "the", "leadership", "about", "contact", "home", "careers",
  "board", "management", "founders", "people", "company", "us", "read", "more", "email",
  "founder", "cofounder", "ceo", "cto", "cmo", "coo", "cfo", "president", "director",
  "chief", "officer", "head", "vp", "managing", "lead", "partner",
  "advisor", "advisors", "advisory", "corner", "mentor", "investor", "investors",
  "story", "blog", "news", "press", "join", "welcome", "message", "note"
]);

const NOT_A_DESCRIPTION = [
  "outdated browser", "upgrade your browser", "enable javascript", "cookie",
  "skip to content", "add to cart", "sign in", "your browser"
];

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function normalise(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function domainMatchScore(host, companyName) {
  const company = normalise(companyName);
  if (!company || !host) return 0;

  const bare = normalise(host.split(".").slice(0, -1).join(""));
  const first = normalise(host.split(".")[0]);

  if (bare === company) return 100;
  if (first === company) return 95;
  if (bare.startsWith(company) || company.startsWith(bare)) return 80;

  const head = normalise(String(companyName).split(/\s+/)[0]);
  if (head.length >= 4 && first === head) return 70;
  if (head.length >= 4 && bare.includes(head)) return 55;
  return 0;
}

export function guessCompanyDomains(companyName) {
  const words = String(companyName || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const full = normalise(companyName);
  const head = normalise(words[0]);
  const hyphen = words.map(normalise).filter(Boolean).join("-");

  const stems = [...new Set([full, hyphen, words.length > 1 && head.length >= 4 ? head : ""])].filter(
    (stem) => stem && stem.length >= 4
  );

  const domains = [];
  for (const stem of stems) {
    for (const tld of CANDIDATE_TLDS) domains.push(`${stem}${tld}`);
  }
  return domains.slice(0, 12);
}

export function corroborationScore(pageText, articleText, companyName = "") {
  const pageWords = new Set(String(pageText).toLowerCase().split(/[^a-z0-9]+/));
  const nameWords = new Set(String(companyName).toLowerCase().split(/[^a-z0-9]+/));

  const tokens = new Set(
    String(articleText)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length >= 5 && !STOP_TOKENS.has(word) && !nameWords.has(word))
  );

  let hits = 0;
  for (const token of tokens) {
    if (pageWords.has(token)) hits += 1;
  }
  return hits;
}

export function pageConfirmsCompany(html, companyName) {
  if (!html || html.length < 400) return false;
  const lower = html.toLowerCase();
  if (PARKED_MARKERS.some((marker) => lower.includes(marker))) return false;

  const text = lower.replace(/<[^>]+>/g, " ");
  const full = String(companyName).toLowerCase();
  const squashed = normalise(companyName);
  return text.includes(full) || normalise(text).includes(squashed);
}

export function findCompanySite(html, companyName, articleUrl) {
  const articleHost = hostOf(articleUrl);
  const seen = new Map();

  for (const match of html.matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["']/gi)) {
    const host = hostOf(match[1]);
    if (!host || host === articleHost) continue;
    if (MEDIA_HOSTS.some((media) => host === media || host.endsWith(`.${media}`))) continue;
    if (SOCIAL_HOSTS.some((social) => host === social || host.endsWith(`.${social}`))) continue;

    const score = domainMatchScore(host, companyName);
    if (score > 0 && score > (seen.get(host) || 0)) seen.set(host, score);
  }

  const best = [...seen.entries()].sort((a, b) => b[1] - a[1])[0];
  return best ? { url: `https://${best[0]}`, host: best[0], confidence: best[1] } : null;
}

export async function discoverCompanySite({ company, articleHtml, articleUrl, articleText = "", fetchPage }) {
  const fromArticle = articleHtml ? findCompanySite(articleHtml, company, articleUrl) : null;
  if (fromArticle) return fromArticle;

  let weakMatch = null;
  for (const domain of guessCompanyDomains(company)) {
    let html = "";
    try {
      html = await fetchPage(`https://${domain}`);
    } catch {
      continue;
    }
    if (!pageConfirmsCompany(html, company)) continue;

    const text = html.replace(/<[^>]+>/g, " ");
    const hits = corroborationScore(text, articleText, company);
    if (hits >= 2) {
      return { url: `https://${domain}`, host: domain, confidence: 75, html, corroboration: hits };
    }
    if (!weakMatch) {
      weakMatch = { url: `https://${domain}`, host: domain, confidence: 30, html, corroboration: hits };
    }
  }

  return weakMatch;
}

function cleanName(candidate) {
  const words = candidate.split(/\s+/);
  while (words.length > 2 && NAME_STOPWORDS.has(words[0].toLowerCase())) words.shift();
  while (words.length > 2 && NAME_STOPWORDS.has(words[words.length - 1].toLowerCase())) words.pop();
  const name = words.join(" ");
  if (words.length < 2 || words.some((word) => NAME_STOPWORDS.has(word.toLowerCase()))) return "";
  return name;
}

export function extractTeamPeople(text) {
  const found = new Map();
  for (const match of text.matchAll(ROLE_SCAN)) {
    const role = match[0].trim().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const end = match.index + match[0].length;

    const before = text.slice(Math.max(0, match.index - 60), match.index).match(NAME_BEFORE_ROLE);
    const beforeName = before ? cleanName(before[1]) : "";
    if (beforeName && !found.has(beforeName)) {
      found.set(beforeName, role);
      continue;
    }

    const after = text.slice(end, end + 60).match(NAME_AFTER_ROLE);
    const afterName = after ? cleanName(after[1]) : "";
    if (afterName && !found.has(afterName)) found.set(afterName, role);
  }
  return [...found.entries()].map(([name, role]) => ({ name, role }));
}

export function extractEmails(text) {
  return [...new Set((text.match(EMAIL_PATTERN) || []).map((email) => email.toLowerCase()))]
    .filter((email) => !JUNK_EMAIL_PREFIXES.some((junk) => email.startsWith(junk)))
    .filter((email) => !/\.(png|jpg|jpeg|gif|svg|webp|css|js)$/i.test(email))
    .slice(0, 4);
}

export function extractLinkedInCompany(html) {
  const match = html.match(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/company\/[A-Za-z0-9_.-]+/i);
  return match ? match[0].replace(/\/$/, "") : "";
}

function mergePeople(...lists) {
  const merged = new Map();
  for (const list of lists) {
    for (const person of list || []) {
      const key = person.name.toLowerCase();
      if (!merged.has(key)) merged.set(key, person);
    }
  }
  return [...merged.values()].slice(0, 6);
}

export function looksLikeSentence(text) {
  const value = String(text || "").trim();
  if (value.length < 45 || value.length > 320) return false;
  if (NOT_A_DESCRIPTION.some((marker) => value.toLowerCase().includes(marker))) return false;
  const words = value.split(/\s+/);
  if (words.length < 8) return false;
  const connectors = words.filter((word) =>
    ["a", "an", "the", "and", "or", "for", "with", "to", "of", "in", "on", "that", "our", "we", "you"].includes(
      word.toLowerCase()
    )
  ).length;
  if (connectors < 2) return false;
  const capitalised = words.filter((word) => /^[A-Z]/.test(word)).length;
  return capitalised / words.length < 0.55;
}

function pickDescription(candidates) {
  return candidates.map((text) => String(text || "").trim()).find(looksLikeSentence) || "";
}

function trimWords(value = "", maxLen = 120) {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen).replace(/\s+\S*$/, "").replace(/[,;:\-]+$/, "");
  return `${cut}…`;
}

export function buildConversationOpener({ company, people, amountUsd, investors, description, city }) {
  const person = people[0];
  const amountLabel = amountUsd
    ? amountUsd >= 1e6
      ? `$${Number((amountUsd / 1e6).toFixed(1))}M`
      : `$${Math.round(amountUsd / 1e3)}K`
    : "fresh";

  const who = person ? `Hi ${person.name.split(" ")[0]}` : `Hi ${company || "team"}`;
  const backer = investors?.length ? ` backed by ${investors[0]}` : "";
  const locationHint = city ? ` (${city})` : "";
  const what = description ? ` Saw how you position it: "${trimWords(description, 120)}".` : "";

  return `${who} — congrats on the ${amountLabel} round${backer}${locationHint}.${what} I ran a quick check on ${company || "your"} paid acquisition funnel from HandiAds (Gujarat) and spotted 2 quick CAC wins worth testing as you scale spend this quarter. Open to a 60-second Loom audit?`
    .replace(/\s+/g, " ")
    .trim();
}

export async function buildDossier({ company, articleUrl, articleText = "", amountUsd = 0, investors = [], indiaBased = true, fetchPage }) {
  const dossier = {
    company,
    website: "",
    websiteConfidence: 0,
    description: "",
    city: "",
    people: [],
    emails: [],
    linkedInCompanyUrl: "",
    metaAdLibraryUrl: company ? metaAdLibraryUrl(company, indiaBased) : "",
    googleAdsUrl: "",
    sources: [],
    notes: []
  };

  const peopleFromArticle = extractPeople(articleText).map((person) => ({ ...person, via: "article" }));

  let articleHtml = "";
  try {
    articleHtml = await fetchPage(articleUrl);
    if (articleHtml) dossier.sources.push(articleUrl);
  } catch {
    dossier.notes.push("Could not re-open article body.");
  }

  const site = company ? await discoverCompanySite({ company, articleHtml, articleUrl, articleText, fetchPage }) : null;
  if (!site) {
    dossier.people = mergePeople(peopleFromArticle);
    dossier.notes.push("Company website not auto-confirmed — use the search links below.");
    dossier.conversationOpener = buildConversationOpener({
      company, people: dossier.people, amountUsd, investors, description: "", city: ""
    });
    return dossier;
  }

  dossier.website = site.url;
  dossier.websiteConfidence = site.confidence;
  dossier.corroboration = site.corroboration ?? null;
  dossier.googleAdsUrl = googleAdsTransparencyUrl(site.host, indiaBased);

  const pageTexts = [];
  let peopleFromSite = [];

  for (const path of PROFILE_PATHS) {
    let html = "";
    if (path === "" && site.html) {
      html = site.html;
    } else {
      try {
        html = await fetchPage(`${site.url}${path}`);
      } catch {
        continue;
      }
    }
    if (!html) continue;

    dossier.sources.push(`${site.url}${path}`);
    const text = html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");

    pageTexts.push(text);
    peopleFromSite = mergePeople(peopleFromSite, extractTeamPeople(text).map((p) => ({ ...p, via: "company site" })));
    dossier.emails = [...new Set([...dossier.emails, ...extractEmails(text)])].slice(0, 4);
    if (!dossier.linkedInCompanyUrl) dossier.linkedInCompanyUrl = extractLinkedInCompany(html);

    const meta =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1];
    if (meta && !dossier.description) dossier.description = meta.trim();

    if (peopleFromSite.length >= 3 && dossier.emails.length > 0) break;
  }

  dossier.description = pickDescription([dossier.description, ...pageTexts.map((t) => t.slice(0, 300))]);
  dossier.people = mergePeople(peopleFromArticle, peopleFromSite);

  const cityMatch = pageTexts.join(" ").match(
    /\b(Ahmedabad|Bengaluru|Bangalore|Mumbai|New Delhi|Delhi|Gurugram|Gurgaon|Noida|Hyderabad|Chennai|Pune|Kolkata|Jaipur|Surat|Dubai|Singapore|London|New York|San Francisco)\b/
  );
  dossier.city = cityMatch ? cityMatch[1] : "";

  if (dossier.people.length === 0) dossier.notes.push("No team names on site — use LinkedIn links.");
  if (dossier.emails.length === 0) dossier.notes.push("No public email listed on site.");
  if (site.confidence < 50) {
    dossier.notes.push("Name-only website match — verify company before emailing.");
  }

  dossier.conversationOpener = buildConversationOpener({
    company,
    people: dossier.people,
    amountUsd,
    investors,
    description: dossier.description,
    city: dossier.city
  });

  return dossier;
}
