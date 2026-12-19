// Accurate India Founder Travel & Hotel Cost Engine (Departing Ahmedabad AMD & Mumbai BOM)
// Provides realistic round-trip economy flight duration + INR cost ranges and minimum
// clean 3-star business hotel rates near each event's exact exhibition venue.

import { includesAny } from "./match.mjs";

const HUB_PROFILES = [
  {
    id: "gujarat",
    match: ["gujarat", "ahmedabad", "gandhinagar", "gift city", "gift-city", "surat", "vadodara", "rajkot"],
    cityLabel: "Ahmedabad / Gandhinagar, Gujarat",
    defaultVenue: "GIFT City / Mahatma Mandir Exhibition Centre",
    isLocal: true,
    amd: { duration: "0h (Local road)", stops: "Local", minInr: 0, maxInr: 0 },
    bom: { duration: "1h 15m direct", stops: "Direct", minInr: 5500, maxInr: 9500 },
    hotel: { area: "GIFT City / SG Highway (optional)", minNightInr: 0, maxNightInr: 0, note: "Local — no stay needed" }
  },
  {
    id: "mumbai",
    match: ["mumbai", "navi mumbai", "bkc", "maharashtra"],
    cityLabel: "Mumbai, India",
    defaultVenue: "Jio World Convention Centre, BKC",
    amd: { duration: "1h 15m direct", stops: "Direct", minInr: 5500, maxInr: 9500 },
    bom: { duration: "0h (Local)", stops: "Local", minInr: 0, maxInr: 0 },
    hotel: { area: "BKC / Kurla / Santacruz East (3★ near venue)", minNightInr: 4500, maxNightInr: 7500 }
  },
  {
    id: "delhi",
    match: ["new delhi", "delhi", "gurugram", "gurgaon", "noida", "ncr", "pragati maidan"],
    cityLabel: "New Delhi / NCR, India",
    defaultVenue: "Bharat Mandapam / Yashobhoomi",
    amd: { duration: "1h 40m direct", stops: "Direct", minInr: 7000, maxInr: 12500 },
    bom: { duration: "2h 10m direct", stops: "Direct", minInr: 7500, maxInr: 13500 },
    hotel: { area: "Aerocity / Connaught Place / Gurugram (3★)", minNightInr: 3800, maxNightInr: 6800 }
  },
  {
    id: "bengaluru",
    match: ["bengaluru", "bangalore", "karnataka"],
    cityLabel: "Bengaluru, India",
    defaultVenue: "BIEC / Whitefield Exhibition Zone",
    amd: { duration: "2h 15m direct", stops: "Direct", minInr: 8500, maxInr: 14500 },
    bom: { duration: "1h 45m direct", stops: "Direct", minInr: 6500, maxInr: 11500 },
    hotel: { area: "Yeshwantpur / Whitefield / Indiranagar (3★)", minNightInr: 3500, maxNightInr: 6200 }
  },
  {
    id: "hyderabad",
    match: ["hyderabad", "telangana", "t-hub", "hitex"],
    cityLabel: "Hyderabad, India",
    defaultVenue: "HITEX / HICC / T-Hub, HITEC City",
    amd: { duration: "1h 50m direct", stops: "Direct", minInr: 7500, maxInr: 13000 },
    bom: { duration: "1h 30m direct", stops: "Direct", minInr: 6000, maxInr: 10500 },
    hotel: { area: "HITEC City / Gachibowli (3★ near HITEX)", minNightInr: 3200, maxNightInr: 5800 }
  },
  {
    id: "dubai",
    match: ["dubai", "uae", "united arab emirates"],
    cityLabel: "Dubai, UAE",
    defaultVenue: "Dubai World Trade Centre (DWTC)",
    amd: { duration: "3h 20m direct", stops: "Direct", minInr: 18000, maxInr: 30000 },
    bom: { duration: "3h 10m direct", stops: "Direct", minInr: 17000, maxInr: 28000 },
    hotel: { area: "Trade Centre / Al Satwa / Bur Dubai (3★ near DWTC)", minNightInr: 7500, maxNightInr: 13000 }
  },
  {
    id: "abudhabi",
    match: ["abu dhabi", "adnec"],
    cityLabel: "Abu Dhabi, UAE",
    defaultVenue: "ADNEC Centre Abu Dhabi",
    amd: { duration: "3h 25m direct", stops: "Direct", minInr: 17000, maxInr: 29000 },
    bom: { duration: "3h 15m direct", stops: "Direct", minInr: 16500, maxInr: 27000 },
    hotel: { area: "Capital Centre / Al Rawdah (3★ near ADNEC)", minNightInr: 7000, maxNightInr: 12000 }
  },
  {
    id: "doha",
    match: ["doha", "qatar", "west bay", "decc"],
    cityLabel: "Doha, Qatar",
    defaultVenue: "Doha Exhibition & Convention Center (DECC)",
    amd: { duration: "3h 40m direct", stops: "Direct", minInr: 24000, maxInr: 38000 },
    bom: { duration: "3h 30m direct", stops: "Direct", minInr: 22000, maxInr: 35000 },
    hotel: { area: "West Bay / Al Sadd (3★–4★ near DECC)", minNightInr: 7000, maxNightInr: 12500 }
  },
  {
    id: "riyadh",
    match: ["riyadh", "saudi arabia", "jeddah"],
    cityLabel: "Riyadh, Saudi Arabia",
    defaultVenue: "Riyadh Front Exhibition & Conference Center",
    amd: { duration: "6h–8h (1-stop)", stops: "1-stop", minInr: 28000, maxInr: 44000 },
    bom: { duration: "4h 15m direct", stops: "Direct", minInr: 24000, maxInr: 38000 },
    hotel: { area: "Olaya / Airport Corridor (3★ near expo)", minNightInr: 8500, maxNightInr: 14500 }
  },
  {
    id: "singapore",
    match: ["singapore", "sg"],
    cityLabel: "Singapore",
    defaultVenue: "Singapore EXPO / Marina Bay Sands",
    amd: { duration: "5h 40m direct", stops: "Direct", minInr: 26000, maxInr: 42000 },
    bom: { duration: "5h 30m direct", stops: "Direct", minInr: 24000, maxInr: 38000 },
    hotel: { area: "Changi / Bugis / Lavender (3★ near EXPO MRT)", minNightInr: 9500, maxNightInr: 16000 }
  },
  {
    id: "bangkok",
    match: ["bangkok", "thailand"],
    cityLabel: "Bangkok, Thailand",
    defaultVenue: "QSNCC / Centara Grand Exhibition Center",
    amd: { duration: "4h 20m direct", stops: "Direct", minInr: 17000, maxInr: 28000 },
    bom: { duration: "4h 15m direct", stops: "Direct", minInr: 16500, maxInr: 27000 },
    hotel: { area: "Sukhumvit / Asok (3★ near QSNCC MRT)", minNightInr: 4200, maxNightInr: 7500 }
  },
  {
    id: "jakarta",
    match: ["jakarta", "indonesia", "bali"],
    cityLabel: "Jakarta, Indonesia",
    defaultVenue: "Swissôtel Jakarta PIK Avenue / JCC",
    amd: { duration: "8h 30m–10h (1-stop)", stops: "1-stop", minInr: 30000, maxInr: 46000 },
    bom: { duration: "7h–9h (1-stop)", stops: "1-stop", minInr: 27000, maxInr: 42000 },
    hotel: { area: "PIK / North Jakarta (3★–4★ near venue)", minNightInr: 5000, maxNightInr: 9000 }
  },
  {
    id: "japan",
    match: ["tokyo", "osaka", "kyoto", "japan"],
    cityLabel: "Japan",
    defaultVenue: "Tokyo Big Sight / INTEX Osaka",
    amd: { duration: "11h–13h (1-stop)", stops: "1-stop", minInr: 52000, maxInr: 78000 },
    bom: { duration: "8h 40m direct / 11h", stops: "Direct/1-stop", minInr: 48000, maxInr: 72000 },
    hotel: { area: "Ariake / Shinbashi / Namba (3★ business)", minNightInr: 8000, maxNightInr: 13500 }
  },
  {
    id: "frankfurt",
    match: ["frankfurt", "messe frankfurt"],
    cityLabel: "Frankfurt, Germany",
    defaultVenue: "Messe Frankfurt",
    amd: { duration: "11h–13h (1-stop)", stops: "1-stop", minInr: 56000, maxInr: 84000 },
    bom: { duration: "8h 55m direct", stops: "Direct", minInr: 52000, maxInr: 78000 },
    hotel: { area: "Gallus / Messe / Hauptbahnhof (3★ near Messe)", minNightInr: 12000, maxNightInr: 20000 }
  },
  {
    id: "cologne",
    match: ["cologne", "köln", "koelnmesse", "dmexco", "germany"],
    cityLabel: "Cologne, Germany",
    defaultVenue: "Koelnmesse (Köln-Deutz)",
    amd: { duration: "11h 30m–14h (1-stop)", stops: "1-stop", minInr: 58000, maxInr: 88000 },
    bom: { duration: "8h 55m to FRA + 1h ICE train", stops: "Direct+Rail", minInr: 54000, maxInr: 82000 },
    hotel: { area: "Köln-Deutz / Kalk (3★ fair-week rate)", minNightInr: 14000, maxNightInr: 24000 }
  },
  {
    id: "stockholm",
    match: ["stockholm", "sweden", "techarena"],
    cityLabel: "Stockholm, Sweden",
    defaultVenue: "Strawberry Arena / Solna, Stockholm",
    amd: { duration: "12h 30m–15h (1-stop)", stops: "1-stop", minInr: 62000, maxInr: 92000 },
    bom: { duration: "11h 30m–14h (1-stop)", stops: "1-stop", minInr: 58000, maxInr: 86000 },
    hotel: { area: "Solna / Norrmalm (3★ near arena rail)", minNightInr: 11000, maxNightInr: 18000 }
  },
  {
    id: "lisbon",
    match: ["lisbon", "portugal"],
    cityLabel: "Lisbon, Portugal",
    defaultVenue: "FIL & MEO Arena (Parque das Nações)",
    amd: { duration: "13h 30m–16h (1-stop)", stops: "1-stop", minInr: 65000, maxInr: 96000 },
    bom: { duration: "12h 30m–15h (1-stop)", stops: "1-stop", minInr: 60000, maxInr: 90000 },
    hotel: { area: "Parque das Nações / Oriente (3★ expo week)", minNightInr: 14000, maxNightInr: 23000 }
  },
  {
    id: "barcelona",
    match: ["barcelona", "spain"],
    cityLabel: "Barcelona, Spain",
    defaultVenue: "Fira Gran Via, Barcelona",
    amd: { duration: "12h 30m–15h (1-stop)", stops: "1-stop", minInr: 60000, maxInr: 90000 },
    bom: { duration: "11h 30m–14h (1-stop)", stops: "1-stop", minInr: 56000, maxInr: 84000 },
    hotel: { area: "Hospitalet / Plaça Espanya (3★ near Fira)", minNightInr: 15000, maxNightInr: 25000 }
  },
  {
    id: "cannes",
    match: ["cannes", "nice", "france", "paris"],
    cityLabel: "Cannes / France",
    defaultVenue: "Palais des Festivals, Cannes",
    amd: { duration: "12h 30m–15h (1-stop to NCE/CDG)", stops: "1-stop", minInr: 62000, maxInr: 94000 },
    bom: { duration: "9h 30m direct to CDG + transfer", stops: "Direct/1-stop", minInr: 56000, maxInr: 86000 },
    hotel: { area: "Cannes / Antibes / Juan-les-Pins (3★)", minNightInr: 18000, maxNightInr: 32000 }
  },
  {
    id: "london",
    match: ["london", "uk", "united kingdom"],
    cityLabel: "London, UK",
    defaultVenue: "ExCeL London / Olympia",
    amd: { duration: "9h 50m direct (Air India)", stops: "Direct", minInr: 55000, maxInr: 85000 },
    bom: { duration: "9h 30m direct", stops: "Direct", minInr: 52000, maxInr: 80000 },
    hotel: { area: "Canning Town / Stratford (3★ near ExCeL)", minNightInr: 13000, maxNightInr: 22000 }
  },
  {
    id: "helsinki",
    match: ["helsinki", "finland", "slush"],
    cityLabel: "Helsinki, Finland",
    defaultVenue: "Messukeskus Helsinki",
    amd: { duration: "12h 30m–15h (1-stop)", stops: "1-stop", minInr: 64000, maxInr: 95000 },
    bom: { duration: "11h–13h 30m (1-stop)", stops: "1-stop", minInr: 58000, maxInr: 88000 },
    hotel: { area: "Pasila / Kallio (3★ near Messukeskus)", minNightInr: 12000, maxNightInr: 19500 }
  },
  {
    id: "san_jose",
    match: ["san jose", "santa clara", "menlo park", "palo alto", "mountain view"],
    cityLabel: "San Jose / Silicon Valley, CA",
    defaultVenue: "San Jose McEnery Convention Center",
    amd: { duration: "20h–23h (1-stop to SFO/SJC)", stops: "1-stop", minInr: 85000, maxInr: 135000 },
    bom: { duration: "16h 30m direct to SFO", stops: "Direct (SFO)", minInr: 78000, maxInr: 125000 },
    hotel: { area: "Downtown San Jose / Airport (3★ GTC week)", minNightInr: 18000, maxNightInr: 29000 }
  },
  {
    id: "san_francisco",
    match: ["san francisco", "sf", "moscone"],
    cityLabel: "San Francisco, CA",
    defaultVenue: "Moscone Center, San Francisco",
    amd: { duration: "20h–23h (1-stop)", stops: "1-stop", minInr: 85000, maxInr: 135000 },
    bom: { duration: "16h 30m direct (Air India)", stops: "Direct", minInr: 78000, maxInr: 125000 },
    hotel: { area: "SoMa / Union Square / Civic Center (3★)", minNightInr: 19000, maxNightInr: 30000 }
  },
  {
    id: "las_vegas",
    match: ["las vegas", "nevada", "nv"],
    cityLabel: "Las Vegas, NV",
    defaultVenue: "Venetian Expo / Las Vegas Convention Center",
    amd: { duration: "22h–25h (1–2 stops)", stops: "1-2 stops", minInr: 90000, maxInr: 142000 },
    bom: { duration: "20h–23h (1-stop)", stops: "1-stop", minInr: 84000, maxInr: 132000 },
    hotel: { area: "Convention Center / Off-Strip (3★ incl. resort fee)", minNightInr: 14000, maxNightInr: 24000 }
  },
  {
    id: "vancouver",
    match: ["vancouver", "canada"],
    cityLabel: "Vancouver, Canada",
    defaultVenue: "Vancouver Convention Centre (Canada Place)",
    amd: { duration: "20h–24h (1–2 stops)", stops: "1-2 stops", minInr: 92000, maxInr: 145000 },
    bom: { duration: "18h 30m–22h (1-stop)", stops: "1-stop", minInr: 85000, maxInr: 135000 },
    hotel: { area: "Downtown / West End / Burnaby SkyTrain (3★)", minNightInr: 18000, maxNightInr: 28000 }
  },
  {
    id: "new_york",
    match: ["new york", "nyc", "manhattan", "lauderdale", "miami", "austin", "seattle", "usa", "united states"],
    cityLabel: "United States",
    defaultVenue: "City Convention Center",
    amd: { duration: "18h–22h (1-stop)", stops: "1-stop", minInr: 80000, maxInr: 128000 },
    bom: { duration: "15h 40m direct to JFK/EWR", stops: "Direct", minInr: 72000, maxInr: 118000 },
    hotel: { area: "Near Convention Center / Midtown (3★)", minNightInr: 16500, maxNightInr: 27000 }
  },
  {
    id: "india_other",
    match: ["india", "pune", "chennai", "kolkata", "jaipur", "kochi"],
    cityLabel: "India",
    defaultVenue: "City Exhibition Centre",
    amd: { duration: "1h 45m–2h 30m direct", stops: "Direct", minInr: 7500, maxInr: 13500 },
    bom: { duration: "1h 30m–2h direct", stops: "Direct", minInr: 6500, maxInr: 12000 },
    hotel: { area: "Business District near venue (3★)", minNightInr: 3500, maxNightInr: 6000 }
  }
];

function formatInrShort(amount) {
  if (!amount || amount <= 0) return "₹0";
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${Number(lakhs.toFixed(2))}L`;
  }
  const k = amount / 1000;
  return `₹${Number(k.toFixed(1)).toString().replace(/\.0$/, "")}k`;
}

export function formatInrRange(minInr, maxInr) {
  if (minInr <= 0 && maxInr <= 0) return "₹0";
  return `${formatInrShort(minInr)}–${formatInrShort(maxInr)}`;
}

function calculateNights(eventStart, eventEnd) {
  if (!eventStart) return 3;
  const start = new Date(eventStart);
  const end = eventEnd ? new Date(eventEnd) : start;
  if (Number.isNaN(start.getTime())) return 3;
  const diffDays = Number.isNaN(end.getTime())
    ? 1
    : Math.max(1, Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1);
  // Typical trip: event days + 1 buffer night for travel/meetings (clamped 2–5 nights)
  return Math.max(2, Math.min(5, diffDays + 1));
}

export function findDestinationHub(locationText = "", titleText = "", venueText = "") {
  const probe = `${locationText} ${venueText} ${titleText}`.toLowerCase();
  if (/^(online|virtual)$/i.test(String(locationText || "").trim())) {
    return {
      id: "online",
      isVirtual: true,
      cityLabel: "Online / Virtual",
      defaultVenue: "Virtual / Online",
      amd: { duration: "0h (Online)", stops: "Virtual", minInr: 0, maxInr: 0 },
      bom: { duration: "0h (Online)", stops: "Virtual", minInr: 0, maxInr: 0 },
      hotel: { area: "No hotel required (Virtual)", minNightInr: 0, maxNightInr: 0 }
    };
  }
  for (const hub of HUB_PROFILES) {
    if (includesAny(probe, hub.match)) return hub;
  }
  // Safe fallback for unmapped international cities
  return {
    id: "international",
    cityLabel: locationText || "International",
    defaultVenue: venueText || "Exhibition Venue",
    amd: { duration: "10h–14h (1-stop)", stops: "1-stop", minInr: 55000, maxInr: 90000 },
    bom: { duration: "9h–12h (1-stop)", stops: "1-stop", minInr: 50000, maxInr: 82000 },
    hotel: { area: "Near Exhibition Venue (3★ min)", minNightInr: 11000, maxNightInr: 18000 }
  };
}

export function buildTravelBudget(item, fundingDetail = {}) {
  const rank = Number(item?.priority?.rank) || 5;
  if (rank === 4) {
    return null; // Rank 4 is remote startup funding outreach — no travel needed
  }

  const venue = fundingDetail.venueName || "";
  const hub = findDestinationHub(item.location, item.title, venue);
  const resolvedVenue = venue || hub.defaultVenue;
  const nights = hub.isLocal || hub.isVirtual ? 0 : calculateNights(item.eventStart, item.eventEnd);

  const flightCovered = Boolean(fundingDetail.flightCovered);
  const hotelCovered = Boolean(fundingDetail.hotelCovered);
  const passCovered = Boolean(fundingDetail.passCovered);
  const mealsCovered = Boolean(fundingDetail.mealsCovered);

  const hotelMinTotal = nights * (hub.hotel.minNightInr || 0);
  const hotelMaxTotal = nights * (hub.hotel.maxNightInr || 0);

  const estFlightMin = flightCovered || hub.isVirtual || hub.isLocal ? 0 : hub.amd.minInr;
  const estFlightMax = flightCovered || hub.isVirtual || hub.isLocal ? 0 : hub.amd.maxInr;
  const estHotelMin = hotelCovered || hub.isVirtual || hub.isLocal ? 0 : hotelMinTotal;
  const estHotelMax = hotelCovered || hub.isVirtual || hub.isLocal ? 0 : hotelMaxTotal;

  const totalMinInr = estFlightMin + estHotelMin;
  const totalMaxInr = estFlightMax + estHotelMax;

  // Build exact human-readable flight & hotel summary lines
  const flightStatus = hub.isVirtual
    ? "Virtual — No flight needed (₹0)"
    : hub.isLocal
      ? "Local Gujarat — No flight needed (₹0)"
      : flightCovered
        ? "Flight Sponsored by Organiser (₹0)"
        : `AMD: ${hub.amd.duration} (${formatInrRange(hub.amd.minInr, hub.amd.maxInr)} RT) · BOM: ${hub.bom.duration} (${formatInrRange(hub.bom.minInr, hub.bom.maxInr)} RT)`;

  const hotelStatus = hub.isVirtual
    ? "Virtual — No hotel needed (₹0)"
    : hub.isLocal
      ? "Local Gujarat — No hotel needed (₹0)"
      : hotelCovered
        ? "Hotel Stay Sponsored by Organiser (₹0)"
        : `Min 3★ near ${resolvedVenue}: ${formatInrRange(hub.hotel.minNightInr, hub.hotel.maxNightInr)}/night (~${formatInrRange(hotelMinTotal, hotelMaxTotal)} for ${nights}n)`;

  // Specific breakdown telling Hiten EXACTLY which part is funded vs self-funded
  const coveredParts = [];
  const selfParts = [];
  if (!hub.isVirtual && !hub.isLocal) {
    (flightCovered ? coveredParts : selfParts).push("flights");
    (hotelCovered ? coveredParts : selfParts).push("hotel stay");
  }
  if (passCovered) coveredParts.push("event pass");
  else selfParts.push(fundingDetail.ticketPriceNote ? `ticket (${fundingDetail.ticketPriceNote})` : "event ticket");
  if (mealsCovered) coveredParts.push("meals/transfers");

  let fundingSummary = "";
  if (flightCovered && hotelCovered) {
    fundingSummary = `Organiser covers ${coveredParts.join(", ")}. Apply via the direct sponsored/hosted link below.`;
  } else if (hotelCovered && !flightCovered) {
    fundingSummary = `Only hotel stay${passCovered ? " & pass" : ""} covered — HandiAds pays flights from AMD (${hub.amd.duration}, ${formatInrRange(hub.amd.minInr, hub.amd.maxInr)} RT) or BOM (${hub.bom.duration}, ${formatInrRange(hub.bom.minInr, hub.bom.maxInr)} RT).`;
  } else if (flightCovered && !hotelCovered) {
    fundingSummary = `Flights covered — HandiAds pays min hotel near ${resolvedVenue} (${formatInrRange(hub.hotel.minNightInr, hub.hotel.maxNightInr)}/night, ~${formatInrRange(hotelMinTotal, hotelMaxTotal)} for ${nights}n).`;
  } else if (passCovered) {
    fundingSummary = `Free/complimentary event pass available; flights & min hotel near ${resolvedVenue} are self-funded.`;
  } else {
    fundingSummary = `Self-funded (${selfParts.join(", ")} not covered by organiser).`;
  }

  return {
    venue: resolvedVenue,
    nights,
    isVirtual: Boolean(hub.isVirtual),
    isLocal: Boolean(hub.isLocal),
    coverage: {
      flight: flightCovered ? "covered" : hub.isVirtual || hub.isLocal ? "not-needed" : "self-funded",
      hotel: hotelCovered ? "covered" : hub.isVirtual || hub.isLocal ? "not-needed" : "self-funded",
      pass: passCovered ? "covered" : "self-funded",
      meals: mealsCovered ? "covered" : "unknown"
    },
    amdFlight: {
      duration: hub.amd.duration,
      stops: hub.amd.stops,
      costRange: formatInrRange(hub.amd.minInr, hub.amd.maxInr),
      minInr: hub.amd.minInr,
      maxInr: hub.amd.maxInr
    },
    bomFlight: {
      duration: hub.bom.duration,
      stops: hub.bom.stops,
      costRange: formatInrRange(hub.bom.minInr, hub.bom.maxInr),
      minInr: hub.bom.minInr,
      maxInr: hub.bom.maxInr
    },
    hotelNearVenue: {
      area: hub.hotel.area,
      perNightRange: formatInrRange(hub.hotel.minNightInr, hub.hotel.maxNightInr),
      nights,
      totalRange: formatInrRange(hotelMinTotal, hotelMaxTotal),
      minNightInr: hub.hotel.minNightInr,
      maxNightInr: hub.hotel.maxNightInr
    },
    ticketPriceNote: fundingDetail.ticketPriceNote || "",
    applyUrl: fundingDetail.applyUrl || "",
    applyLabel: fundingDetail.applyLabel || "",
    flightStatus,
    hotelStatus,
    fundingSummary,
    estimatedOutOfPocketRange: formatInrRange(totalMinInr, totalMaxInr),
    estimatedOutOfPocketMinInr: totalMinInr,
    estimatedOutOfPocketMaxInr: totalMaxInr
  };
}
