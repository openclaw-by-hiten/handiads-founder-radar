// Word-boundary term matching and clean separation between content text (used for
// filtering/rejecting) and routing text (used only for topic/source tagging).

const regexCache = new Map();

function toRegex(term) {
  const cached = regexCache.get(term);
  if (cached) return cached;

  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const left = /^[a-z0-9]/i.test(term) ? "\\b" : "";
  const right = /[a-z0-9]$/i.test(term) ? "\\b" : "";
  const regex = new RegExp(`${left}${escaped}${right}`, "i");

  regexCache.set(term, regex);
  return regex;
}

export function hasTerm(text, term) {
  return toRegex(term).test(text || "");
}

export function includesAny(text, terms) {
  const target = text || "";
  return terms.some((term) => toRegex(term).test(target));
}

export function matchedTerms(text, terms) {
  const target = text || "";
  return terms.filter((term) => toRegex(term).test(target));
}

// Text a filter is allowed to reject on. Excludes `source` and `sourceUrl` so configured
// source names like "Google for Startups Programs" never trip block terms.
export function contentText(item) {
  return `${item.title || ""} ${item.summary || ""} ${item.searchText || ""}`.toLowerCase();
}

// Text used for topic tagging and ecosystem detection only. Never used to reject.
export function routingText(item) {
  return `${contentText(item)} ${item.source || ""} ${item.sourceUrl || ""}`.toLowerCase();
}
