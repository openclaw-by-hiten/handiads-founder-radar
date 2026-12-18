// Dedicated parser for https://www.techmeme.com/events
// Decodes exact date ranges, event titles, cities, and real organizer URLs from /r2/ paths.

const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec"
];

const MONTH_ALT = MONTHS.join("|");

const DATE_PREFIX = new RegExp(
  `^\\s*(${MONTH_ALT})[a-z]*\\.?\\s+(\\d{1,2})` +
    `(?:\\s*(?:-|–|—|to)\\s*(?:(${MONTH_ALT})[a-z]*\\.?\\s+)?(\\d{1,2}))?\\s+`,
  "i"
);

const REDIRECT_PATH = /^\/r2\/(.+)-[A-Za-z0-9_-]{8}\.htm$/;

const INLINE_MARKERS = [
  "NEW DATES:",
  "NEW DATE:",
  "VIRTUAL:",
  "HYBRID:",
  "CANCELED:",
  "CANCELLED:",
  "POSTPONED:",
  "REGISTER FOR FREE",
  "REGISTER NOW",
  "REGISTER TODAY",
  "APPLY NOW",
  "SAVE THE DATE",
  "SOLD OUT"
];

const KNOWN_LOCATIONS = [
  "Abu Dhabi", "Ahmedabad", "Amsterdam", "Anaheim, CA", "Austin", "Bengaluru", "Bangalore",
  "Barcelona", "Berlin", "Boston", "Brussels", "Cambridge, MA", "Chicago", "Copenhagen",
  "Dallas", "Delhi", "Doha", "Dubai", "Dublin", "Frankfurt", "Geneva", "Gurugram",
  "Half Moon Bay, CA", "Helsinki", "Hong Kong", "Houston", "Hyderabad", "Jakarta",
  "Kuala Lumpur", "Kyoto", "Las Vegas", "Lisbon", "London", "Long Beach, CA", "Los Angeles",
  "Madrid", "Manila", "Melbourne", "Menlo Park, CA", "Menlo Park", "Miami Beach", "Miami",
  "Milan", "Montreal", "Mountain View, CA", "Mumbai", "Munich", "Nashville", "New Delhi",
  "New York", "Orlando", "Osaka", "Palo Alto, CA", "Paris", "Phoenix", "Portland",
  "Riyadh, Saudi Arabia", "Riyadh", "Rome", "San Diego", "San Francisco", "San Jose, CA", "San Jose",
  "Santa Clara, CA", "Sao Paulo", "Seattle", "Seoul", "Shanghai", "Singapore", "Stockholm",
  "Sydney", "Taipei", "Tel Aviv", "Tokyo", "Toronto", "Vancouver", "Vienna",
  "Washington, DC", "Zurich",
  "India", "Japan", "Singapore", "UAE", "Saudi Arabia", "Qatar", "Online", "Virtual"
].sort((a, b) => b.length - a.length);

function endOfDay(year, monthIndex, day) {
  const date = new Date(year, monthIndex, day);
  date.setHours(23, 59, 59, 999);
  return date;
}

function resolveYear(monthIndex, now) {
  const year = now.getFullYear();
  const drift = monthIndex - now.getMonth();
  if (drift < -2) return year + 1;
  return year;
}

export function decodeRedirectUrl(href) {
  const match = href.match(REDIRECT_PATH);
  if (!match) return "";
  try {
    return new URL(`https://${match[1].replace(/_/g, "/")}`).toString().replace(/\/+$/, "");
  } catch {
    return "";
  }
}

export function splitLocation(text) {
  for (const location of KNOWN_LOCATIONS) {
    if (text.toLowerCase().endsWith(location.toLowerCase())) {
      return {
        name: text.slice(0, text.length - location.length).trim().replace(/[,\s]+$/, ""),
        location
      };
    }
  }
  const stateMatch = text.match(/^(.*)\s+((?:[A-Z][\w.]*\s+){0,2}[A-Z][\w.]*,\s*[A-Z]{2})$/);
  if (stateMatch && stateMatch[1].trim()) {
    return { name: stateMatch[1].trim(), location: stateMatch[2].trim() };
  }
  return { name: text, location: "" };
}

export function parseEventRow(href, linkText, now = new Date()) {
  const text = linkText.replace(/\s+/g, " ").trim();
  const dateMatch = text.match(DATE_PREFIX);
  if (!dateMatch) return null;

  const [, startMonth, startDay, endMonth, endDay] = dateMatch;
  const startIndex = MONTHS.indexOf(startMonth.slice(0, 3).toLowerCase());
  const endIndex = endMonth ? MONTHS.indexOf(endMonth.slice(0, 3).toLowerCase()) : startIndex;
  if (startIndex < 0) return null;

  const startYear = resolveYear(startIndex, now);
  const endYear = endIndex < startIndex ? startYear + 1 : resolveYear(endIndex, now);
  const startDate = endOfDay(startYear, startIndex, Number(startDay));
  const endDate = endOfDay(endYear, endIndex, Number(endDay || startDay));

  let rest = text.slice(dateMatch[0].length).trim();
  if (/^earnings\b/i.test(rest)) return null;
  if (/\b(?:canceled|cancelled)\b/i.test(rest)) return null;

  const flags = [];
  for (const marker of INLINE_MARKERS) {
    const pattern = new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig");
    if (pattern.test(rest)) {
      flags.push(marker.replace(/:$/, ""));
      rest = rest.replace(pattern, " ");
    }
  }
  rest = rest.replace(/\s+/g, " ").trim();
  if (rest.length < 4) return null;

  const { name, location } = splitLocation(rest);
  if (!name) return null;

  return {
    name,
    location,
    startDate,
    endDate,
    flags,
    organiserUrl: decodeRedirectUrl(href),
    fallbackUrl: new URL(href, "https://www.techmeme.com").toString()
  };
}

export function parseTechmemeEvents(html, page, now = new Date()) {
  const anchors = [
    ...html.matchAll(/<a\b[^>]*href=["'](\/r2\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)
  ];

  const events = [];
  const seen = new Set();

  for (const [, href, inner] of anchors) {
    const linkText = inner
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
    const parsed = parseEventRow(href, linkText, now);
    if (!parsed) continue;
    if (parsed.endDate.getTime() < now.getTime()) continue;

    const sourceUrl = parsed.organiserUrl || parsed.fallbackUrl;
    if (seen.has(sourceUrl)) continue;
    seen.add(sourceUrl);

    events.push({
      title: parsed.name,
      summary: `${parsed.name}${parsed.location ? ` in ${parsed.location}` : ""} (${formatRange(parsed.startDate, parsed.endDate)}).`,
      source: page.name,
      sourceUrl,
      fallbackUrl: parsed.fallbackUrl,
      date: parsed.startDate.toISOString(),
      eventStart: parsed.startDate.toISOString(),
      eventEnd: parsed.endDate.toISOString(),
      location: parsed.location || "Global",
      sourceType: page.sourceType || "Curated Events",
      discovery: "curated-event",
      extractionMethod: "Curated Calendar",
      flags: parsed.flags
    });
  }

  return events;
}

function formatRange(start, end) {
  const options = { day: "numeric", month: "short" };
  const from = start.toLocaleDateString("en-GB", options);
  const to = end.toLocaleDateString("en-GB", options);
  const year = end.getFullYear();
  return from === to ? `${from} ${year}` : `${from} – ${to} ${year}`;
}
