// Converts leads into direct decision-maker paths & live ad-audit shortcuts for HandiAds.

const ROLE_WORDS =
  "founder|co-founder|cofounder|ceo|chief executive|cto|cmo|coo|chief marketing officer|" +
  "chief growth officer|managing director|md|president|vp|vice president|head of growth|" +
  "head of marketing|general partner|managing partner";

const ROLE_SCAN = new RegExp(`\\b(${ROLE_WORDS})\\b`, "gi");
const NAME_AFTER = /^[\s,:-]*(?:and\s+[\w-]+\s+)?([A-Z][a-z]+(?:\s+[A-Z][A-Za-z'.-]+){1,2})/;
const NAME_BEFORE = /([A-Z][a-z]+(?:\s+[A-Z][A-Za-z'.-]+){1,2})\s*,\s*(?:the\s+)?$/;

const NOT_A_NAME = new Set([
  "series a", "series b", "series c", "new delhi", "the company", "last year",
  "united states", "south korea", "hong kong", "silicon valley", "north america",
  "prime minister", "chief minister", "union minister", "general partner", "managing partner"
]);

function titleCase(value) {
  return value.replace(/\b\w/g, (character) => character.toUpperCase());
}

function isPlausibleName(name) {
  const lower = name.toLowerCase();
  if (NOT_A_NAME.has(lower)) return false;
  if (name.split(/\s+/).length < 2) return false;
  return /^[A-Z][a-z]+(\s+[A-Z][a-z'.-]+){1,2}$/.test(name);
}

export function extractPeople(text = "") {
  const found = new Map();

  for (const match of text.matchAll(ROLE_SCAN)) {
    const role = titleCase(match[1]);
    const after = text.slice(match.index + match[0].length).match(NAME_AFTER);
    if (after && isPlausibleName(after[1]) && !found.has(after[1])) {
      found.set(after[1], role);
      continue;
    }
    const before = text.slice(0, match.index).match(NAME_BEFORE);
    if (before && isPlausibleName(before[1]) && !found.has(before[1])) {
      found.set(before[1], role);
    }
  }

  return [...found.entries()].slice(0, 4).map(([name, role]) => ({ name, role }));
}

function linkedInPeopleSearch(keywords) {
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(keywords)}`;
}

function googleSearch(query) {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function metaAdLibraryUrl(company, indiaBased = true) {
  const country = indiaBased ? "IN" : "ALL";
  return `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(company)}`;
}

export function googleAdsTransparencyUrl(domainOrCompany, indiaBased = true) {
  const region = indiaBased ? "IN" : "anywhere";
  const cleanHost = String(domainOrCompany || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/.*$/, "");
  return `https://adstransparency.google.com/?region=${region}&domain=${encodeURIComponent(cleanHost)}`;
}

export function buildOutreach({ company = "", text = "", location = "", amountUsd = 0, indiaBased = true } = {}) {
  const people = extractPeople(text).map((person) => ({
    ...person,
    linkedInUrl: linkedInPeopleSearch(company ? `${person.name} ${company}` : person.name)
  }));

  const target = company || "";
  const millions = amountUsd ? (amountUsd >= 1e6 ? `$${Number((amountUsd / 1e6).toFixed(1))}M` : `$${Math.round(amountUsd / 1e3)}K`) : "";

  const channels = target
    ? [
        {
          label: people.length ? `LinkedIn: ${people[0].name}` : "Find Founder on LinkedIn",
          url: people.length ? people[0].linkedInUrl : linkedInPeopleSearch(`${target} founder CEO`),
          kind: "linkedin"
        },
        {
          label: "Head of Growth / Marketing",
          url: linkedInPeopleSearch(`${target} head of marketing growth performance`),
          kind: "linkedin"
        },
        {
          label: "Audit Meta Ad Library",
          url: metaAdLibraryUrl(target, indiaBased),
          kind: "audit"
        },
        {
          label: "Company & Press Contact",
          url: googleSearch(`"${target}" official website contact`),
          kind: "search"
        }
      ]
    : [];

  const pitchAngle = [
    `${target || "This company"} just closed${millions ? ` a ${millions} round` : " fresh funding"}${location && location !== "Global" ? ` (${location})` : ""}.`,
    "Check their Meta Ad Library creatives first, spot 1 creative or landing-page leak, and send a 3-line teardown to the founder or growth lead."
  ].join(" ");

  return { company, people, channels, pitchAngle, indiaBased };
}

export function buildEventContacts({ title = "", text = "", sourceUrl = "", speakers = [] } = {}) {
  const extracted = extractPeople(text);
  const seeded = (speakers || [])
    .filter((s) => typeof s === "string" && s.trim().length > 2)
    .map((name) => ({ name: name.trim(), role: "Speaker / Host" }));

  const seen = new Set();
  const people = [...extracted, ...seeded]
    .filter((p) => {
      const k = p.name.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 5)
    .map((person) => ({
      ...person,
      linkedInUrl: linkedInPeopleSearch(person.name)
    }));

  return {
    people,
    channels: [
      { label: "Speakers on LinkedIn", url: linkedInPeopleSearch(`${title} speaker`), kind: "linkedin" },
      { label: "Agenda & Speakers", url: googleSearch(`"${title}" speakers agenda`), kind: "search" },
      ...(sourceUrl ? [{ label: "Official Event Page", url: sourceUrl, kind: "official" }] : [])
    ]
  };
}
