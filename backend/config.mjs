export const config = {
  outputPath: "data/daily-feed.json",
  maxItemsPerFeed: 20,
  maxArticleAgeDays: 14,
  requestTimeoutMs: 16000,
  maxCandidatePagesToVerify: 600,
  verifyConcurrency: 8,
  researchConcurrency: 4,

  // Upcoming business events stay visible until they finish; news articles suppress repeats after 10 days.
  repeatSuppressionDays: 10,

  // Exact Founder 4-Lane Priority Quotas (Pure B2B / Agency Networking / Client Acquisition — Zero Fellowships/Courses):
  //   1 = Sponsored Business Trips (Hosted Buyer / Trade Missions / Airfare & Hotel Covered)
  //   2 = Near India (Gujarat / India / Dubai / UAE / Qatar / Singapore)
  //   3 = MNC VIPs, CMOs & Heads of State (Global Flagship Rooms)
  //   4 = Newly Funded Startups (Agency Pitch Leads)
  //   5 = Watchlist (Optional)
  rankQuotas: { 1: 4, 2: 6, 3: 6, 4: 6, 5: 2 },
  minScoreByRank: { 1: 35, 2: 34, 3: 34, 4: 38, 5: 48 },

  maxPerSource: 3,
  maxPerSourceHard: 5,
  maxPerSourceTotal: 8,

  companyContext:
    "HandiAds is a performance marketing agency in Gujarat, India. The founder only wants high-leverage B2B business opportunities to connect, exhibit, show HandiAds in the market, and win clients: (1) sponsored business trips / hosted buyer programs / government trade missions with hotel & flight support, (2) near-India marketing, tech & founder summits (Gujarat, India, Dubai, Qatar, Singapore), (3) global rooms with MNC executives, CMOs & country presidents/ministers, and (4) newly funded companies to pitch performance marketing. Strictly zero fellowships, internships, courses, trainings, bootcamps, or student programs.",

  // 1. Public Structured JSON APIs
  jsonApiSources: [
    {
      name: "Microsoft Events API",
      url: "https://www.microsoft.com/msonecloudapi/events/cards?locale=en-us&top=80",
      parser: "microsoft-events",
      sourceType: "Official"
    }
  ],

  // 2. Flagship B2B Performance Marketing, AdTech, Hosted Buyer, MNC & Founder Summits
  flagshipEventPages: [
    // --- Verified Official B2B Hosted Buyer Programs (Complimentary Flights + Hotel + Pass) ---
    {
      name: "IMEX Frankfurt Hosted Buyer",
      url: "https://imex-frankfurt.com/hosted-buyers",
      defaultLocation: "Frankfurt, Germany",
      sourceType: "Official",
      hostedBuyerVerified: true,
      fundingHints: "hosted buyer programme complimentary flights hotel accommodation airport transfers free vip pass",
      hintSpeakers: ["Global Agency & Event Buyers", "Corporate Marketing Directors"],
      contextNote: "IMEX Frankfurt 2027 Hosted Buyer Programme Messe Frankfurt Germany complimentary flights hotel accommodation marketing agency decision makers."
    },
    {
      name: "ITB Asia Hosted Buyer",
      url: "https://www.itb-asia.com/buyers",
      defaultLocation: "Jakarta, Indonesia",
      sourceType: "Official",
      hostedBuyerVerified: true,
      fundingHints: "hosted buyer programme complimentary hotel accommodation free delegate pass flight support",
      hintSpeakers: ["APAC Brand & Travel Marketing Buyers", "Agency Founders"],
      contextNote: "ITB Asia Select Indonesia 2027 Hosted Buyer Programme Swissotel Jakarta PIK Avenue complimentary accommodation travel buyer networking."
    },

    // --- HandiAds Core Market: Performance Marketing, E-Commerce & AdTech Flagships ---
    {
      name: "Affiliate World Dubai",
      url: "https://affiliateworldconferences.com/dubai",
      defaultLocation: "Dubai, UAE",
      sourceType: "Official",
      hintSpeakers: ["Top Performance Marketers", "E-Commerce & AdTech Founders"],
      contextNote: "Affiliate World Dubai performance marketing affiliate ecommerce adtech media buying conference Dubai UAE near India registration open."
    },
    {
      name: "Seamless Middle East",
      url: "https://www.terrapinn.com/exhibition/seamless-middle-east/",
      defaultLocation: "Dubai, UAE",
      sourceType: "Official",
      fundingHints: "free visitor pass registration",
      hintSpeakers: ["MENA Retail & E-Commerce CMOs", "Digital Marketing Leaders"],
      contextNote: "Seamless Digital Commerce Middle East Dubai digital marketing retail ecommerce payments enterprise CMOs near India."
    },
    {
      name: "STEP Conference Dubai",
      url: "https://stepconference.com/",
      defaultLocation: "Dubai, UAE",
      sourceType: "Official",
      hintSpeakers: ["MENA Startup Founders", "Regional VCs & Tech Executives"],
      contextNote: "STEP Conference Dubai technology startup founders investors exhibition near India."
    },
    {
      name: "Affiliate World Asia",
      url: "https://affiliateworldconferences.com/asia",
      defaultLocation: "Bangkok, Thailand",
      sourceType: "Official",
      hintSpeakers: ["Global Media Buyers", "D2C & Performance Marketing Leaders"],
      contextNote: "Affiliate World Asia Bangkok performance marketing ecommerce adtech conference registration open."
    },
    {
      name: "DMEXCO",
      url: "https://dmexco.com/",
      defaultLocation: "Cologne, Germany",
      sourceType: "Official",
      hintSpeakers: ["Global Agency CEOs", "CMOs & AdTech Decision-Makers"],
      contextNote: "DMEXCO Digital Marketing Exposition Conference chief marketing officer agencies commerce adtech industry leaders keynote."
    },
    {
      name: "Cannes Lions",
      url: "https://www.canneslions.com/",
      defaultLocation: "Cannes, France",
      sourceType: "Official",
      hintSpeakers: ["Global Brand CMOs", "Holding-Company & Agency CEOs"],
      contextNote: "Cannes Lions International Festival of Creativity marketing advertising chief marketing officer CEO global brand leaders."
    },
    {
      name: "Adobe Summit",
      url: "https://summit.adobe.com/na/",
      defaultLocation: "Las Vegas, NV & Online",
      sourceType: "Official",
      hintSpeakers: ["Shantanu Narayen (Adobe CEO)", "Global CMOs & Marketing Leaders"],
      contextNote: "Adobe Summit customer experience performance marketing digital experience conference chief marketing officer Adobe CEO keynote registration open."
    },

    // --- Near India Flagship Tech, Startup & Investor Summits ---
    {
      name: "Web Summit Qatar",
      url: "https://qatar.websummit.com/",
      defaultLocation: "Doha, Qatar",
      sourceType: "Official",
      hintSpeakers: ["Global Founders & VCs", "Government & Tech Ministers"],
      contextNote: "Web Summit Qatar Doha 30,000 entrepreneurs investors startups AI summit near India direct flight."
    },
    {
      name: "GITEX AI Asia",
      url: "https://www.gitexasia.com/",
      defaultLocation: "Singapore",
      sourceType: "Official",
      hintSpeakers: ["Asia Tech Leaders", "Enterprise AI Buyers & Ministers"],
      contextNote: "GITEX AI Asia Singapore Expo startups AI summit enterprise leaders government ministers."
    },
    {
      name: "GITEX Global",
      url: "https://www.gitex.com/",
      defaultLocation: "Dubai, UAE",
      sourceType: "Official",
      hintSpeakers: ["Global Tech CEOs", "UAE Ministers & AI Leaders"],
      contextNote: "GITEX Global Dubai UAE largest tech AI startup exhibition government ministers CEOs hosted buyer."
    },
    {
      name: "Global Fintech Fest India",
      url: "https://www.globalfintechfest.com/",
      defaultLocation: "Mumbai, India",
      sourceType: "Official",
      hintSpeakers: ["Union Ministers & Regulators", "Fintech CEOs"],
      contextNote: "Global Fintech Fest Mumbai India fintech AI summit government ministers global leaders."
    },
    {
      name: "Singapore FinTech Festival",
      url: "https://www.fintechfestival.sg/",
      defaultLocation: "Singapore",
      sourceType: "Official",
      hintSpeakers: ["Heads of State & Central Bank Leaders", "Global Tech CEOs"],
      contextNote: "Singapore FinTech Festival Singapore EXPO policy leaders government ministers AI finance summit."
    },
    {
      name: "Money20/20 Asia",
      url: "https://asia.money2020.com/",
      defaultLocation: "Bangkok, Thailand",
      sourceType: "Official",
      hintSpeakers: ["APAC Fintech CEOs", "Retail & Payments Executives"],
      contextNote: "Money20/20 Asia Bangkok fintech payments retailers executives business partnerships CEOs."
    },

    // --- Big MNC & Global Executive Flagship Summits ---
    {
      name: "NVIDIA GTC",
      url: "https://www.nvidia.com/gtc/",
      defaultLocation: "San Jose, CA",
      sourceType: "Official",
      hintSpeakers: ["Jensen Huang (NVIDIA CEO)", "AI & Enterprise Leaders"],
      contextNote: "NVIDIA GTC AI Conference keynote speaker Jensen Huang CEO NVIDIA artificial intelligence business leaders enterprise summit registration open."
    },
    {
      name: "Google Cloud Next",
      url: "https://cloud.withgoogle.com/next/",
      defaultLocation: "Las Vegas, NV",
      sourceType: "Official",
      hintSpeakers: ["Google Cloud Executives", "Enterprise AI Leaders"],
      contextNote: "Google Cloud Next conference AI cloud startups enterprise keynote speaker Google CEO executives registration open."
    },
    {
      name: "AWS Global Summits",
      url: "https://aws.amazon.com/events/summits/",
      defaultLocation: "India & Global",
      sourceType: "Official",
      fundingHints: "free to attend complimentary pass",
      hintSpeakers: ["AWS Executives", "Cloud & Startup Leaders"],
      contextNote: "AWS Global Summits Amazon Web Services cloud AI startups conference Mumbai Bengaluru Singapore Dubai complimentary pass."
    },
    {
      name: "Salesforce Dreamforce",
      url: "https://www.salesforce.com/dreamforce/",
      defaultLocation: "San Francisco, CA",
      sourceType: "Official",
      hintSpeakers: ["Marc Benioff (Salesforce CEO)", "Enterprise AI Executives"],
      contextNote: "Salesforce Dreamforce conference Marc Benioff CEO enterprise AI marketing cloud keynote speaker."
    },
    {
      name: "MWC Barcelona",
      url: "https://www.mwcbarcelona.com/",
      defaultLocation: "Barcelona, Spain",
      sourceType: "Official",
      hintSpeakers: ["Telecom & Big Tech CEOs", "Ministers & Heads of State"],
      contextNote: "MWC Barcelona GSMA mobile tech connectivity CEOs government ministers enterprise exhibition."
    },
    {
      name: "Web Summit Lisbon",
      url: "https://websummit.com/",
      defaultLocation: "Lisbon, Portugal",
      sourceType: "Official",
      hintSpeakers: ["Global Tech CEOs", "Heads of State & VCs"],
      contextNote: "Web Summit Lisbon tech conference founders investors CEOs AI startups."
    },
    {
      name: "TechCrunch Disrupt",
      url: "https://techcrunch.com/events/tc-disrupt-2026/",
      defaultLocation: "San Francisco, CA",
      sourceType: "Official",
      hintSpeakers: ["Tier-1 Silicon Valley VCs", "Startup Founders"],
      contextNote: "TechCrunch Disrupt startup conference venture capital investors founders executive leaders."
    },
    {
      name: "Slush",
      url: "https://slush.org/",
      defaultLocation: "Helsinki, Finland",
      sourceType: "Official",
      hintSpeakers: ["Tier-1 Global VCs", "Unicorn Founders"],
      contextNote: "Slush Helsinki startup founder investor conference VC matchmaking."
    }
  ],

  // 3. Curated Calendars & Luma Next.js Hydration Hubs
  curatedPages: [
    {
      name: "Techmeme Events",
      url: "https://www.techmeme.com/events",
      sourceType: "Curated Events",
      parser: "techmeme",
      discovery: "curated-event"
    },
    {
      name: "Luma Bengaluru",
      url: "https://lu.ma/bengaluru",
      defaultLocation: "Bengaluru, India",
      sourceType: "Curated Events",
      parser: "luma",
      discovery: "curated-event"
    },
    {
      name: "Luma Mumbai",
      url: "https://lu.ma/mumbai",
      defaultLocation: "Mumbai, India",
      sourceType: "Curated Events",
      parser: "luma",
      discovery: "curated-event"
    },
    {
      name: "Luma Dubai",
      url: "https://lu.ma/dubai",
      defaultLocation: "Dubai, UAE",
      sourceType: "Curated Events",
      parser: "luma",
      discovery: "curated-event"
    },
    {
      name: "Luma Singapore",
      url: "https://lu.ma/singapore",
      defaultLocation: "Singapore",
      sourceType: "Curated Events",
      parser: "luma",
      discovery: "curated-event"
    }
  ],

  // 4. Clean Official Startup Ecosystem & Trade Hub Pages
  officialPages: [
    {
      name: "Google for Startups Programs",
      url: "https://startup.google.com/programs/",
      sourceType: "Official"
    },
    {
      name: "Google Cloud Events",
      url: "https://cloud.google.com/events",
      sourceType: "Official"
    },
    {
      name: "AWS Startup Events",
      url: "https://aws.amazon.com/startups/events/",
      sourceType: "Official"
    },
    {
      name: "NVIDIA Inception Startups",
      url: "https://www.nvidia.com/en-us/startups/",
      sourceType: "Official"
    },
    {
      name: "Salesforce Events",
      url: "https://www.salesforce.com/events/",
      sourceType: "Official"
    },
    {
      name: "JETRO Startups Japan",
      url: "https://www.jetro.go.jp/en/invest/",
      sourceType: "Official"
    },
    {
      name: "iCreate Gujarat",
      url: "https://www.icreate.org.in/",
      defaultLocation: "Ahmedabad, Gujarat",
      sourceType: "Official"
    },
    {
      name: "T-Hub Hyderabad",
      url: "https://t-hub.co/",
      defaultLocation: "Hyderabad, India",
      sourceType: "Official"
    }
  ],

  // 5. Verified Live RSS Feeds: Big MNC Newsrooms + India/Global Funding + Ad Tech (ZERO fellowship blogs!)
  trustedRssFeeds: [
    {
      name: "Google India Blog",
      url: "https://blog.google/intl/en-in/rss/",
      sourceType: "Official",
      defaultLocation: "India"
    },
    {
      name: "Google for Startups Blog",
      url: "https://blog.google/outreach-initiatives/entrepreneurs/rss/",
      sourceType: "Official"
    },
    {
      name: "NVIDIA Newsroom",
      url: "https://nvidianews.nvidia.com/releases.xml",
      sourceType: "Official"
    },
    {
      name: "AWS Startups Blog",
      url: "https://aws.amazon.com/blogs/startups/feed/",
      sourceType: "Official"
    },
    {
      name: "Microsoft Official Blog",
      url: "https://blogs.microsoft.com/feed/",
      sourceType: "Official"
    },
    {
      name: "Meta Newsroom",
      url: "https://about.fb.com/news/feed/",
      sourceType: "Official"
    },
    {
      name: "Salesforce News",
      url: "https://www.salesforce.com/news/feed/",
      sourceType: "Official"
    },
    {
      name: "OpenAI News",
      url: "https://openai.com/news/rss.xml",
      sourceType: "Official"
    },

    // Rank 4 India-First & Global Startup Funding Feeds (HandiAds Client Pitch Targets)
    {
      name: "Inc42 India",
      url: "https://inc42.com/feed/",
      sourceType: "Trusted India",
      discovery: "funding-news",
      defaultLocation: "India"
    },
    {
      name: "Entrackr India",
      url: "https://entrackr.com/rss",
      sourceType: "Trusted India",
      discovery: "funding-news",
      defaultLocation: "India"
    },
    {
      name: "YourStory India",
      url: "https://yourstory.com/feed",
      sourceType: "Trusted India",
      discovery: "funding-news",
      defaultLocation: "India"
    },
    {
      name: "TechCrunch Startups",
      url: "https://techcrunch.com/category/startups/feed/",
      sourceType: "Trusted Tech",
      discovery: "funding-news"
    },
    {
      name: "AdExchanger",
      url: "https://www.adexchanger.com/feed/",
      sourceType: "Trusted Marketing"
    }
  ],

  // 6. Focused B2B Google News Queries (Hosted Buyer, Business Delegations, AdTech Summits — Zero Fellowships/Courses!)
  googleBackupFeeds: [
    {
      name: "Google News · Hosted Buyer & Business Delegations",
      url: "https://news.google.com/rss/search?q=%28%22hosted%20buyer%22%20OR%20%22trade%20mission%22%20OR%20%22business%20delegation%22%20OR%20%22startup%20delegation%22%20OR%20%22sponsored%20booth%22%29%20%28India%20OR%20Gujarat%20OR%20Dubai%20OR%20Singapore%20OR%20tech%20OR%20startup%29%20-fellowship%20-internship%20-course%20-scholarship%20-student&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup",
      defaultLocation: "India"
    },
    {
      name: "Google News · AdTech & Performance Marketing Summits",
      url: "https://news.google.com/rss/search?q=%28%22ad%20tech%22%20OR%20%22performance%20marketing%22%20OR%20%22martech%22%20OR%20%22digital%20marketing%22%29%20%28summit%20OR%20conference%20OR%20expo%29%20%28India%20OR%20Mumbai%20OR%20Bengaluru%20OR%20Dubai%20OR%20Singapore%20OR%202027%29%20-course%20-internship%20-fellowship%20-scholarship&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup",
      defaultLocation: "India"
    },
    {
      name: "Google News · Gujarat Business & Startup Expos",
      url: "https://news.google.com/rss/search?q=%28Gujarat%20OR%20Ahmedabad%20OR%20Gandhinagar%20OR%20Surat%20OR%20%22GIFT%20City%22%29%20%28startup%20summit%20OR%20business%20expo%20OR%20founder%20conference%20OR%20investor%20summit%29%20%28register%20OR%20apply%20OR%202027%20OR%20exhibit%29%20-fellowship%20-internship%20-course%20-student&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup",
      defaultLocation: "Gujarat, India"
    },
    {
      name: "Google News · MNC VIPs & Heads of State Summits",
      url: "https://news.google.com/rss/search?q=%28%22AI%20summit%22%20OR%20%22tech%20summit%22%20OR%20%22marketing%20summit%22%29%20%28%22Prime%20Minister%22%20OR%20%22President%22%20OR%20%22CEO%22%20OR%20%22CMO%22%20OR%20%22NVIDIA%22%20OR%20%22Adobe%22%20OR%20%22Google%22%29%20%282027%20OR%20register%20OR%20keynote%29%20-fellowship%20-course%20-internship&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup"
    }
  ],

  newsApiQueries: [
    '("hosted buyer" OR "trade mission" OR "business delegation") (startup OR marketing OR tech) (India OR Dubai OR Singapore)',
    '(NVIDIA OR Adobe OR Google OR Microsoft OR AWS OR "Affiliate World" OR Seamless OR DMEXCO) (summit OR conference OR expo) 2027'
  ],

  gdeltQueries: [
    '"hosted buyer" OR "trade mission" OR "business delegation" startup OR tech summit',
    '"Affiliate World" OR "Seamless Middle East" OR "DMEXCO" OR "AdTech" conference 2027'
  ]
};
