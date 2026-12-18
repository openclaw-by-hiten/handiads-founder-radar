export const config = {
  outputPath: "data/daily-feed.json",
  maxItemsPerFeed: 20,
  maxArticleAgeDays: 14,
  requestTimeoutMs: 16000,
  maxCandidatePagesToVerify: 600,
  verifyConcurrency: 8,
  researchConcurrency: 4,

  // Upcoming events stay visible until they finish; news/articles suppress repeats after 10 days.
  repeatSuppressionDays: 10,

  // Exact Founder 4-Lane Priority Quotas:
  //   1 = Sponsored Trips (Hotel & Flight)
  //   2 = Near India (Low Travel Cost)
  //   3 = MNC VIPs & Heads of State
  //   4 = Newly Funded Startups (Agency Pitch Leads)
  //   5 = Watchlist (Optional)
  rankQuotas: { 1: 5, 2: 6, 3: 6, 4: 6, 5: 2 },
  minScoreByRank: { 1: 35, 2: 34, 3: 34, 4: 38, 5: 48 },

  maxPerSource: 3,
  maxPerSourceHard: 5,
  maxPerSourceTotal: 8,

  companyContext:
    "HandiAds is a performance marketing agency in Gujarat, India. Priority 1: sponsored hotel/flight trips & founder grants. Priority 2: Gujarat, India, UAE, Qatar, Singapore events. Priority 3: MNC executive leaders & country presidents/ministers (role-based). Priority 4: newly funded startups to pitch performance marketing.",

  // 1. Public Structured JSON APIs (Zero HTML fragility)
  jsonApiSources: [
    {
      name: "Microsoft Events API",
      url: "https://www.microsoft.com/msonecloudapi/events/cards?locale=en-us&top=80",
      parser: "microsoft-events",
      sourceType: "Official"
    },
    {
      name: "Devpost Hackathons API",
      url: "https://devpost.com/api/hackathons?status[]=upcoming&status[]=open",
      parser: "devpost",
      sourceType: "Opportunity"
    }
  ],

  // 2. Flagship MNC & Global Summits (Schema.org JSON-LD @type: "Event" + Structured Page Parser)
  // Solves NVIDIA, Adobe, Web Summit, GITEX, Global Fintech Fest, Singapore FinTech Festival, Cloud Next, Dreamforce!
  flagshipEventPages: [
    {
      name: "NVIDIA GTC",
      url: "https://www.nvidia.com/gtc/",
      defaultLocation: "San Jose, CA",
      sourceType: "Official",
      hintSpeakers: ["Jensen Huang (NVIDIA CEO)", "AI & Enterprise Leaders"],
      contextNote: "NVIDIA GTC AI Conference keynote speaker Jensen Huang CEO NVIDIA artificial intelligence business leaders enterprise summit registration open."
    },
    {
      name: "Adobe Summit",
      url: "https://summit.adobe.com/na/",
      defaultLocation: "Las Vegas, NV & Online",
      sourceType: "Official",
      hintSpeakers: ["Shantanu Narayen (Adobe CEO)", "Global CMOs & Marketing Leaders"],
      contextNote: "Adobe Summit customer experience performance marketing digital experience conference chief marketing officer Adobe CEO keynote."
    },
    {
      name: "Google Cloud Next",
      url: "https://cloud.withgoogle.com/next/",
      defaultLocation: "Las Vegas, NV",
      sourceType: "Official",
      hintSpeakers: ["Google Cloud Executives", "Enterprise AI Leaders"],
      contextNote: "Google Cloud Next conference AI cloud startups enterprise keynote speaker Google CEO executives."
    },
    {
      name: "AWS Global Summits",
      url: "https://aws.amazon.com/events/summits/",
      defaultLocation: "Global & India",
      sourceType: "Official",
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
      contextNote: "GITEX Global Dubai UAE largest tech AI startup exhibition government ministers CEOs."
    },
    {
      name: "Expand North Star",
      url: "https://www.expandnorthstar.com/",
      defaultLocation: "Dubai, UAE",
      sourceType: "Official",
      hintSpeakers: ["1,200+ Global VCs", "Startup Founders"],
      contextNote: "Expand North Star Dubai Harbour startup investor pitch competition accelerator near India."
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
      name: "Web Summit Lisbon",
      url: "https://websummit.com/",
      defaultLocation: "Lisbon, Portugal",
      sourceType: "Official",
      hintSpeakers: ["Global Tech CEOs", "Heads of State & VCs"],
      contextNote: "Web Summit Lisbon tech conference founders investors CEOs AI startups."
    },
    {
      name: "Web Summit Vancouver",
      url: "https://vancouver.websummit.com/",
      defaultLocation: "Vancouver, Canada",
      sourceType: "Official",
      hintSpeakers: ["North America Tech CEOs & VCs"],
      contextNote: "Web Summit Vancouver tech conference startups AI investors founders."
    },
    {
      name: "Slush",
      url: "https://slush.org/",
      defaultLocation: "Helsinki, Finland",
      sourceType: "Official",
      hintSpeakers: ["Tier-1 Global VCs", "Unicorn Founders"],
      contextNote: "Slush Helsinki startup founder investor conference VC matchmaking."
    },
    {
      name: "TiE Global Summit",
      url: "https://www.tieglobalsummit.org/",
      defaultLocation: "India",
      sourceType: "Official",
      hintSpeakers: ["Indian Unicorn Founders", "Global Investors & Ministers"],
      contextNote: "TiE Global Summit India entrepreneurs startups investors government ministers."
    },
    {
      name: "Japan Youth Summit",
      url: "https://japanyouthsummit.com/",
      defaultLocation: "Osaka, Japan",
      sourceType: "Official",
      hintSpeakers: ["International Youth & Innovation Leaders"],
      contextNote: "Japan Youth Summit Osaka fully funded partially funded international leadership innovation conference."
    },
    {
      name: "ITU AI for Good Global Summit",
      url: "https://aiforgood.itu.int/",
      defaultLocation: "Geneva, Switzerland",
      sourceType: "Official",
      hintSpeakers: ["UN Leaders & Heads of State", "Global AI Scientists"],
      contextNote: "ITU AI for Good Global Summit United Nations Geneva government leaders heads of state AI keynote."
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

  // 4. Clean Official Startup Program Pages (Only verified 200 OK non-blocked URLs)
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
      name: "Google Developers Events",
      url: "https://developers.google.com/events",
      sourceType: "Official"
    },
    {
      name: "Microsoft for Startups",
      url: "https://www.microsoft.com/en-us/startups",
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
    },
    {
      name: "Global AI Summit",
      url: "https://globalaisummit.org/en/",
      sourceType: "Official"
    }
  ],

  // 5. Verified Live RSS Feeds: Sponsored Trips + Big MNC Newsrooms + India/Global Funding + Ad Tech
  trustedRssFeeds: [
    // Rank 1 Dedicated Sponsored / Fully-Funded Conferences, Fellowships & Grants
    {
      name: "OpportunityDesk Conferences",
      url: "https://opportunitydesk.org/category/conferences/feed/",
      sourceType: "Sponsored Directory",
      discovery: "sponsored-feed"
    },
    {
      name: "OpportunityDesk Fellowships",
      url: "https://opportunitydesk.org/category/fellowships/feed/",
      sourceType: "Sponsored Directory",
      discovery: "sponsored-feed"
    },
    {
      name: "OpportunitiesCorners",
      url: "https://opportunitiescorners.com/feed/",
      sourceType: "Sponsored Directory",
      discovery: "sponsored-feed"
    },
    {
      name: "OYAOP Funded Programs",
      url: "https://oyaop.com/feed/",
      sourceType: "Sponsored Directory",
      discovery: "sponsored-feed"
    },
    {
      name: "OpportunitiesForYouth",
      url: "https://opportunitiesforyouth.org/feed/",
      sourceType: "Sponsored Directory",
      discovery: "sponsored-feed"
    },

    // Official Big MNC Blogs & Newsrooms (NVIDIA, Adobe, Google, AWS, Microsoft, Meta, Salesforce, OpenAI)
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
      name: "NVIDIA Blog",
      url: "https://blogs.nvidia.com/feed/",
      sourceType: "Official"
    },
    {
      name: "Adobe Newsroom",
      url: "https://news.adobe.com/rss/news-releases.xml",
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

    // Rank 4 India-First & Global Startup Funding Feeds (for HandiAds Performance Marketing Outreach)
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
      name: "TechCrunch AI",
      url: "https://techcrunch.com/category/artificial-intelligence/feed/",
      sourceType: "Trusted Tech"
    },
    {
      name: "VentureBeat AI",
      url: "https://venturebeat.com/category/ai/feed/",
      sourceType: "Trusted Tech"
    },
    {
      name: "AdExchanger",
      url: "https://www.adexchanger.com/feed/",
      sourceType: "Trusted Marketing"
    }
  ],

  // 6. Focused Google News Backup Queries (high-intent only, excluding student scholarships)
  googleBackupFeeds: [
    {
      name: "Google News · Gujarat Founders & Summits",
      url: "https://news.google.com/rss/search?q=%28Gujarat%20OR%20Ahmedabad%20OR%20Gandhinagar%20OR%20Surat%20OR%20%22GIFT%20City%22%29%20%28startup%20OR%20founder%20OR%20accelerator%20OR%20AI%20summit%29%20%28apply%20OR%20registration%20OR%20summit%20OR%20conference%20OR%20grant%29%20-scholarship%20-student%20-university&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup",
      defaultLocation: "Gujarat"
    },
    {
      name: "Google News · India Startup Programs",
      url: "https://news.google.com/rss/search?q=%28India%20OR%20%22Startup%20India%22%29%20%28founder%20OR%20startup%20OR%20SaaS%29%20%28%22applications%20open%22%20OR%20%22apply%20now%22%20OR%20accelerator%20OR%20grant%20OR%20summit%29%20-scholarship%20-student%20-university%20-master&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup",
      defaultLocation: "India"
    },
    {
      name: "Google News · Fully Funded Founder Trips",
      url: "https://news.google.com/rss/search?q=%28%22fully%20funded%22%20OR%20%22all%20expenses%20paid%22%20OR%20%22travel%20grant%22%29%20%28founder%20OR%20entrepreneur%20OR%20startup%20OR%20delegation%20OR%20summit%29%20%28apply%20OR%20open%29%20-undergraduate%20-phd%20-masters%20-student&hl=en-US&gl=US&ceid=US:en",
      sourceType: "Aggregator Backup"
    },
    {
      name: "Google News · Dubai & Singapore Startup Summits",
      url: "https://news.google.com/rss/search?q=%28Dubai%20OR%20UAE%20OR%20Singapore%20OR%20Doha%29%20%28startup%20OR%20AI%20summit%20OR%20accelerator%29%20%28register%20OR%20apply%20OR%20delegate%20OR%20grant%29%20-scholarship%20-student&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup"
    },
    {
      name: "Google News · MNC VIPs & Heads of State Summits",
      url: "https://news.google.com/rss/search?q=%28%22AI%20summit%22%20OR%20%22tech%20summit%22%20OR%20%22startup%20summit%22%29%20%28%22Prime%20Minister%22%20OR%20%22President%22%20OR%20%22CEO%22%20OR%20%22NVIDIA%22%20OR%20%22Google%22%20OR%20%22Microsoft%22%20OR%20%22Adobe%22%29%20%282027%20OR%20register%20OR%20keynote%29&hl=en-IN&gl=IN&ceid=IN:en",
      sourceType: "Aggregator Backup"
    }
  ],

  newsApiQueries: [
    '"fully funded" (summit OR delegation OR startup OR founder) apply',
    '"all expenses paid" (founder OR business OR entrepreneur) summit',
    '(NVIDIA OR Adobe OR Google OR Microsoft OR AWS OR Meta) (summit OR conference OR accelerator) 2027'
  ],

  gdeltQueries: [
    '"fully funded" founder OR startup OR delegation summit apply',
    '"travel grant" startup OR entrepreneur conference apply',
    'NVIDIA OR Adobe OR Google startup summit conference 2027'
  ]
};
