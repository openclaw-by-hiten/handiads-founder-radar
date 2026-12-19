// Deep Site Digger for Sponsored / Hosted Buyer / Free Pass Application Pages,
// Real Ticket Pricing, Exact Exhibition Venue Names, and Specific Funded-Part Breakdowns.
// Never hallucinates coverage: explicitly filters out traps like "fully funded ex-scaleups",
// "become a sponsor", and "book your hotel block".

const SUBPAGE_PATTERNS = [
  { kind: "hosted-buyer", priority: 10, rx: /hosted[\s-]?buyer|hosted[\s-]?founder|hosted[\s-]?delegate|buyers?\b/i },
  { kind: "startup-apply", priority: 8, rx: /startup[\s-]?(?:program|programme|pod|alpha|apply|scaleup)|\/startups\/?$/i },
  { kind: "pricing", priority: 6, rx: /\/(?:pricing|tickets?|passes?|pass-picker|register|registration)\b/i },
  { kind: "venue", priority: 5, rx: /\/(?:venue|travel-and-venue|hotels?|location|getting-to-the-venue)\b/i }
];

// Traps that mention "funded" / "hotel" / "sponsor" in NON-sponsored contexts
const FALSE_FUNDING_TRAPS = [
  /fully[\s-]?funded\s+(?:ex-?)?(?:scaleups?|startups?|companies|firms|ventures)/gi,
  /become\s+a\s+sponsor|sponsor\s*\/\s*exhibit|sponsorship\s+(?:inquiries|packages|opportunities)|our\s+sponsors/gi,
  /(?:book|reserve)\s+your\s+hotel|discounted\s+hotel|official\s+hotel\s+(?:partner|block|rates?)/gi
];

function stripHtml(html = "") {
  return String(html)
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeFundingText(text = "") {
  let clean = String(text || "");
  for (const trap of FALSE_FUNDING_TRAPS) {
    clean = clean.replace(trap, " ");
  }
  return clean;
}

function isCleanVenueName(candidate = "") {
  const v = String(candidate || "").trim();
  if (v.length < 6 || v.length > 80) return false;
  if (/\b(?:faq|faqs|location|exhibit|register|menu|home|about|sponsor|sponsors|partner|partners|search|ticket|login|overview)\b/i.test(v)) return false;
  const words = v.toLowerCase().split(/\s+/);
  // Reject repeated nav words like "Exhibit Exhibit Expo"
  if (new Set(words).size < Math.max(2, words.length - 1)) return false;
  return true;
}

function extractVenueName(html = "", plainText = "", item = {}) {
  if (/overview|summits$/i.test(item.title || "") || /india\s*&\s*global/i.test(item.location || "")) {
    return "";
  }
  // 1. Prefer JSON-LD Place.name
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const list = Array.isArray(parsed) ? parsed : parsed["@graph"] ? parsed["@graph"] : [parsed];
      for (const node of list) {
        if (!node || !String(node["@type"] || "").toLowerCase().includes("event")) continue;
        const loc = Array.isArray(node.location) ? node.location[0] : node.location;
        if (loc?.name && isCleanVenueName(loc.name)) {
          return String(loc.name).trim();
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }

  // 2. Known convention center / exhibition hall phrase extraction
  const venueMatch = plainText.match(
    /\b([A-Z][A-Za-z0-9&'.-]+(?:\s+[A-Z][A-Za-z0-9&'.-]+){1,5}\s+(?:Convention Center|Convention Centre|World Trade Centre|World Trade Center|Exhibition Centre|Exhibition Center|Singapore EXPO|Venetian Expo|MEO Arena|Strawberry Arena|Palais des Festivals|Koelnmesse|Messe Frankfurt))\b/
  );
  if (venueMatch && isCleanVenueName(venueMatch[1])) {
    return venueMatch[1].trim();
  }
  return "";
}

function extractTicketPriceNote(plainText = "") {
  if (/\bfree\s+(?:visitor|expo|exhibition|general|attendee|conference)\s+(?:pass|ticket|registration|entry)\b/i.test(plainText)) {
    return "Free visitor pass";
  }
  if (/\b(?:attend|register)\s+for\s+free\b|\bfree\s+to\s+attend\b|\bno\s+cost\s+to\s+attend\b/i.test(plainText)) {
    return "Free registration";
  }
  // Extract realistic ticket prices like "$2,172", "€149", "£495", skipping "save up to $350" discounts!
  const priceHits = [...plainText.matchAll(/(?:conference|pass|ticket|early[\s-]?bird|delegate|full\s+access|general|days)[^$€£₹]{0,45}(\$|€|£|₹)\s*([\d,]{2,6})\b/gi)];
  for (const hit of priceHits) {
    const snippetBefore = plainText.slice(Math.max(0, hit.index), hit.index + hit[0].length);
    if (/\b(?:save|discount|off|up to)\s*(?:\$|€|£|₹)?\s*[\d,]*$/i.test(snippetBefore.replace(hit[1] + hit[2], ""))) {
      continue;
    }
    const val = Number(hit[2].replace(/,/g, ""));
    if (val >= 99 && val <= 15000) {
      return `~${hit[1]}${hit[2]} pass`;
    }
  }
  return "";
}

function discoverSubLinks(html, baseUrl) {
  let baseHost = "";
  try {
    baseHost = new URL(baseUrl).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return [];
  }

  const found = [];
  const seen = new Set([baseUrl.replace(/\/+$/, "")]);

  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let abs = "";
    try {
      abs = new URL(match[1], baseUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(abs)) continue;
    if (/\.(pdf|png|jpg|jpeg|svg|zip|css|js)(\?.*)?$/i.test(abs)) continue;
    const cleanKey = abs.replace(/\/+$/, "");
    if (seen.has(cleanKey)) continue;

    let linkHost = "";
    try {
      linkHost = new URL(abs).hostname.replace(/^www\./, "").toLowerCase();
    } catch {
      continue;
    }

    const label = stripHtml(match[2]).slice(0, 65);
    const probe = `${abs} ${label}`;

    // Skip generic cloud product pricing (like AWS S3/EC2/RDS pricing) or sponsorship sales pages
    if (/aws\.amazon\.com\/(?:[\w-]+\/)?pricing|\/s3\/|\/ec2\/|\/rds\/|\/bedrock\/|savingsplans|become-a-sponsor|sponsor-exhibit|partners-and-sponsors/i.test(abs)) {
      continue;
    }

    // Keep same-domain or official registration subdomains (register.*, event.*, visit.*, secure.terrapinn.com)
    const isSameFamily =
      linkHost === baseHost ||
      linkHost.endsWith(`.${baseHost}`) ||
      baseHost.endsWith(`.${linkHost}`) ||
      /^(register|event|visit|tickets|secure)\./i.test(linkHost);
    if (!isSameFamily) continue;

    for (const pat of SUBPAGE_PATTERNS) {
      if (pat.rx.test(probe)) {
        seen.add(cleanKey);
        found.push({ url: abs, label, kind: pat.kind, priority: pat.priority });
        break;
      }
    }
  }

  return found.sort((a, b) => b.priority - a.priority);
}

export function analyzeFundingSignals(cleanText = "", item = {}) {
  const safe = sanitizeFundingText(cleanText).toLowerCase();
  const hints = `${item.fundingHints || ""}`.toLowerCase();
  const probe = `${safe} ${hints}`;

  const isHostedBuyer = /\bhosted\s+buyer(?:s)?\s+(?:program|programme|benefits|apply|application|qualify|package)\b/i.test(probe) ||
    Boolean(item.hostedBuyerVerified);

  const flightCovered =
    isHostedBuyer ||
    /\b(?:complimentary|free|covered|reimbursed|sponsored|included)\s+(?:round-?trip\s+|return\s+)?(?:flights?|airfare|air\s+tickets?)\b/i.test(probe) ||
    /\b(?:flights?|airfare|air\s+tickets?)\s+(?:are\s+)?(?:covered|included|provided|reimbursed|paid\s+for)\b/i.test(probe) ||
    /\b(?:airfare\s+reimbursement|flight\s+grant|travel\s+grant\s+covering\s+airfare)\b/i.test(probe);

  const hotelCovered =
    isHostedBuyer ||
    /\b(?:complimentary|free|covered|sponsored|included)\s+(?:\d+\s+nights?\s+)?(?:hotel|accommodation|lodging|hotel\s+stay)\b/i.test(probe) ||
    /\b(?:hotel\s+stay|hotel\s+accommodation|accommodation|lodging)\s+(?:is\s+|are\s+)?(?:covered|provided|included|paid\s+for)\b/i.test(probe);

  const passCovered =
    isHostedBuyer ||
    /\b(?:complimentary|free)\s+(?:visitor|delegate|expo|exhibition|conference|attendee|vip|buyer)\s+(?:pass|ticket|entry|registration)\b/i.test(probe) ||
    /\bfree\s+to\s+attend\b|\bno\s+cost\s+to\s+attend\b|\bregister\s+for\s+free\b/i.test(probe);

  const mealsCovered =
    isHostedBuyer ||
    /\b(?:complimentary|free)\s+(?:lunch|meals|catering|airport\s+transfers?)\b/i.test(probe);

  return {
    isHostedBuyer,
    flightCovered,
    hotelCovered,
    passCovered,
    mealsCovered
  };
}

export async function digEventFundingDetails(item, fetchPage) {
  let homeHtml = "";
  try {
    homeHtml = await fetchPage(item.sourceUrl);
  } catch {
    homeHtml = "";
  }

  const homeText = stripHtml(homeHtml).slice(0, 8000);
  let venueName = extractVenueName(homeHtml, homeText, item);
  let ticketPriceNote = extractTicketPriceNote(homeText);

  const subLinks = homeHtml ? discoverSubLinks(homeHtml, item.sourceUrl) : [];
  const pagesToDig = subLinks.slice(0, 2);

  const subTexts = [];
  for (const sub of pagesToDig) {
    try {
      const subHtml = await fetchPage(sub.url);
      if (!subHtml) continue;
      const subText = stripHtml(subHtml).slice(0, 6000);
      subTexts.push(subText);
      if (!venueName) venueName = extractVenueName(subHtml, subText, item);
      if (!ticketPriceNote) ticketPriceNote = extractTicketPriceNote(subText);
    } catch {
      // ignore unreachable sub-page
    }
  }

  const combinedText = `${item.title || ""} ${item.summary || ""} ${homeText} ${subTexts.join(" ")}`;
  const flags = analyzeFundingSignals(combinedText, item);
  // If an event has a steep paid in-person pass (e.g. Adobe Summit ~$2,295) alongside a free
  // online livestream, do NOT label the in-person trip as "Free Pass" unless free visitor pass is verified.
  if (ticketPriceNote && /~\$|~€|~£/.test(ticketPriceNote) && !flags.isHostedBuyer && !/free visitor|free to attend/i.test(item.fundingHints || "")) {
    flags.passCovered = false;
  }

  // Pick the most actionable direct application URL found on the site
  const hostedLink = subLinks.find((l) => l.kind === "hosted-buyer");
  const startupLink = subLinks.find((l) => l.kind === "startup-apply");
  const pricingLink = subLinks.find((l) => l.kind === "pricing");

  let applyUrl = "";
  let applyLabel = "";
  if (flags.isHostedBuyer && hostedLink) {
    applyUrl = hostedLink.url;
    applyLabel = "Apply Hosted Buyer";
  } else if (flags.isHostedBuyer) {
    applyUrl = item.sourceUrl;
    applyLabel = "Apply Hosted Buyer";
  } else if (startupLink) {
    applyUrl = startupLink.url;
    applyLabel = "Startup Program / Apply";
  } else if (pricingLink) {
    applyUrl = pricingLink.url;
    applyLabel = flags.passCovered ? "Get Free Pass" : "Tickets & Register";
  }

  return {
    ...flags,
    venueName,
    ticketPriceNote,
    applyUrl,
    applyLabel,
    inspectedSubpages: pagesToDig.map((p) => p.url)
  };
}
