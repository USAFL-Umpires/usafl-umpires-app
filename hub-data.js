/* USAFL Umpires hub: sample data and training content.
   Everything in DATA is made up and shaped like the Supabase tables it will come from
   (supabase/migrations/0001_hub_core.sql), so going live means replacing this file's values, not the screens. */
(function () {
  "use strict";
  const DAY = 864e5, today = new Date();
  const inDays = (n, h = 0, m = 0) => { const d = new Date(today.getTime() + n * DAY); d.setHours(h, m, 0, 0); return d; };
  // Games are on weekends: the k-th Sunday from now (always at least two days away).
  const sunday = (k, h, m = 0) => { const d = inDays(2, h, m); d.setDate(d.getDate() + ((7 - d.getDay()) % 7) + (k - 1) * 7); return d; };

  // The real USAFL ladder. Four steps, four posts.
  const LADDER = ["Candidate", "Introductory", "Development", "Advanced"];

  // Club name -> logo file in img/clubs (copied from the Nationals app).
  const CLUBS = { "Arizona Hawks": "azh", "Austin Crows": "aus", "Baltimore Dockers": "bal", "Baton Rouge Tigers": "btr", "Boston Demons": "bos", "Calgary Kangaroos": "cal", "Charlotte Blue Heelers": "cha", "Chicago Swans": "chi", "Cleveland Cannons": "cle", "Columbus Cats": "cbc", "D.C. Eagles": "dce", "Denver Bulldogs": "den", "Des Moines Roosters": "dsm", "Finger Lakes Blue Herons": "flk", "Golden Gate Iron Maidens": "ggm", "Golden Gate Roos": "ggr", "Houston Lonestars": "hou", "Jacksonville Saints": "jax", "Kansas City Power": "kc", "Los Angeles Dragons": "lad", "Maine Cats": "mai", "Minnesota Freeze": "min", "Nashville Kangaroos": "nas", "New York Magpies": "nym", "North Carolina Tigers": "nct", "North Star Blue Ox": "nsbo", "North Texas Devils": "ntd", "Oklahoma Buffaloes": "okb", "Orange County Giants": "oc", "Philadelphia Hawks": "phi", "Portland Steelheads": "por", "Rome Redbacks": "rom", "Sacramento Suns": "sac", "San Diego Lions": "sdl", "Seattle Grizzlies": "sea", "St. Louis AFC": "stl", "Tampa Bay Tiger Sharks": "tbs", "Virginia Lions": "val", "Wasatch WarGulls": "was", "Wilmington Bombers": "wil", "Wisconsin Wombats": "wis" };

  const DATA = {
    today, inDays, LADDER, CLUBS,
    profile: { preferred_name: "Sam", full_name: "Sam Carter", email: "sam.carter@example.com", phone: "", home_club: "Austin Crows", city: "Austin", state: "TX", disciplines: ["field", "boundary"], bio: "" },
    // accreditations: level is the index into LADDER
    accreditations: [
      { discipline: "field", level: 2, expires_on: inDays(480), games: 14 },
      { discipline: "boundary", level: 1, expires_on: inDays(210), games: 9 },
      { discipline: "goal", level: -1, games: 0 },
    ],
    accHistory: [
      { discipline: "field", level: 2, awarded_on: inDays(-250), by: "Jo Mercer" },
      { discipline: "boundary", level: 1, awarded_on: inDays(-520), by: "Ravi Patel" },
      { discipline: "field", level: 1, awarded_on: inDays(-610), by: "Ravi Patel" },
    ],
    // compliance_requirements + member_compliance
    compliance: [
      { id: "safesport", name: "SafeSport", status: "missing", due: inDays(27), renew_months: 12, requires_upload: true },
      { id: "rules", name: "Rules test", status: "approved", completed: inDays(-200), renew_months: 12 },
      { id: "background", name: "Background check", status: "approved", completed: inDays(-310), renew_months: 24, requires_upload: true },
      { id: "concussion", name: "Concussion course", status: "approved", completed: inDays(-150), renew_months: 12, requires_upload: true },
    ],
    // appointments + events
    appointments: [
      { id: "g1", starts_at: sunday(1, 10, 30), home: "Austin Crows", away: "Denver Bulldogs", position: "field", venue: "Field 2", place: "Zilker Park, Austin, TX", event: "Metro round 3", with: ["Jo Mercer", "Leo Brandt"] },
      { id: "g2", starts_at: sunday(1, 13), home: "Houston Lonestars", away: "North Texas Devils", position: "boundary", venue: "Field 1", place: "Zilker Park, Austin, TX", event: "Metro round 3", with: ["Ravi Patel", "Grace Liu"] },
      { id: "g3", starts_at: sunday(2, 11), home: "Austin Crows", away: "Houston Lonestars", position: "field", venue: "Field 1", place: "Zilker Park, Austin, TX", event: "Metro round 4", with: ["Hannah Ruiz", "Tyler Brooks"] },
    ],
    played: [
      { id: "p1", starts_at: new Date(2026, 9, 18, 13), title: "Division 2 grand final", position: "boundary", venue: "Field 3", event: "Nationals 2026" },
      { id: "p2", starts_at: new Date(2026, 9, 18, 9), title: "Division 3 semi final", position: "field", venue: "Field 5", event: "Nationals 2026" },
      { id: "p3", starts_at: new Date(2026, 9, 17, 14), title: "Division 2 pool game", position: "field", venue: "Field 2", event: "Nationals 2026" },
      { id: "p4", starts_at: new Date(2026, 9, 17, 10), title: "Women's Division 1 pool game", position: "boundary", venue: "Field 6", event: "Nationals 2026" },
      { id: "p5", starts_at: new Date(2026, 8, 19, 12), home: "Austin Crows", away: "North Texas Devils", position: "field", venue: "Field 1", event: "Metro round 1" },
    ],
    gamesThisYear: 23,
    byMonth: [0, 1, 2, 3, 3, 2, 1, 2, 3, 5, 1, 0], // this year's games, January first
    events: [
      { name: "Metro round 3", starts_on: sunday(1, 0), location: "Austin, TX", appointed: 9, published: true },
      { name: "Metro round 4", starts_on: sunday(2, 0), location: "Austin, TX", appointed: 8, published: true },
      { name: "Preseason skills day", starts_on: sunday(5, 0), location: "Zilker Park, Austin, TX", appointed: 4, published: true },
      { name: "2027 season launch", starts_on: sunday(11, 0), location: "Online", appointed: 0, published: true },
      { name: "Nationals 2027", starts_on: new Date(2027, 9, 15), ends_on: new Date(2027, 9, 17), location: "Warren County, Ohio", appointed: 0, published: true },
    ],
    // announcements (audience null = everyone; draft = published_at is null)
    announcements: [
      { title: "Preseason fitness testing dates", body: "Testing runs across three weekends in February. Pick the session closest to you.", days: 0, audience: "umpire", draft: true },
      { title: "2027 registrations are open", body: "Renew before the new year to keep your accreditation active for preseason appointments.", days: 1, pinned: true },
      { title: "New guidance on the stand rule", body: "The committee has published its interpretation, with video examples from Nationals.", days: 3 },
      { title: "Nationals 2026 wrap-up", body: "Thanks to the 60 umpires who covered the weekend in Sarasota. Coach feedback goes out this week.", days: 9 },
    ],
    // applications (own) + onboarding_steps / onboarding_progress
    application: { status: "under_review", submitted_days: 4,
      answers: [["Have you umpired before?", "A season of junior soccer refereeing, a long time ago."], ["What's your footy background?", "Three seasons playing for the Austin Crows."], ["Which disciplines interest you?", "Field, and boundary while I learn."], ["Where can you travel?", "Texas, and one tournament a year further away."]] },
    onboarding: [
      { title: "Read the Laws of the Game summary", body: "20 min", done: true },
      { title: "Do your first training module", body: "5 min", done: true },
      { title: "Complete SafeSport", body: "Needed before your first game", done: false },
      { title: "Order your uniform", body: "Shirt, shorts, socks, whistle", done: false },
      { title: "Meet your regional coach", body: "Video call", done: false },
    ],
    // A visiting Australian's answers (applications.answers, track "nationals-2027") and their to-do list.
    visit: { track: "nationals-2027", state: "VIC", league: "Northern Football Netball League", disciplines: ["field"], years: "6 to 10 years", level: "Community seniors", been: "First time", heard: "A mate or another umpire", note: "" },
    visitStatus: "submitted",
    visitMessage: "",
    visitStage: 1,
    visitDates: null, // { arrive, leave } as "2027-10-14"
    // how: what to do, in order. links: [label, address]; %PORT% becomes the umpire's home airport.
    visitSteps: [
      { title: "Make your profile", art: "person", done: true, group: "Get ready" },
      { title: "Book your flights", art: "plane", body: "Fly into Cincinnati or Dayton", done: false, group: "Get ready",
        rows: [["CVG", "Cincinnati, about 1 hour's drive from the ground"], ["DAY", "Dayton, about 45 minutes' drive"], ["CMH", "Columbus, about 1.5 hours' drive"]],
        how: ["You'll change planes in a bigger US city on the way. Leave plenty of time there, because that's where you go through US immigration.", "Aim to land by Thursday 14 October and fly home on Monday 18 October."],
        links: [["Flights to Cincinnati", "https://www.google.com/travel/flights?q=flights%20from%20%PORT%%20to%20CVG"], ["Flights to Dayton", "https://www.google.com/travel/flights?q=flights%20from%20%PORT%%20to%20DAY"]] },
      { title: "Get your ESTA", art: "passport", body: "Your approval to enter the US", done: false, group: "Get ready",
        how: ["Most Australians can visit the US for up to 90 days with an ESTA instead of a visa. You need a passport with the chip symbol on the cover.", "Apply as soon as you've booked, as it can take a few days to come through. It costs about US$40 and lasts 2 years, or until your passport expires.", "Use the official site below. Other sites charge extra to fill in the same form.", "If you can't get an ESTA, you'll need a visa. Start early, because it takes longer."],
        links: [["Apply for your ESTA", "https://esta.cbp.dhs.gov/"], ["US visas", "https://travel.state.gov/"], ["Smartraveller advice", "https://www.smartraveller.gov.au/destinations/americas/united-states-america"]] },
      { title: "Get travel insurance", art: "shield", body: "Cover for your whole trip", done: false, group: "Get ready",
        how: ["It's a good idea to buy it when you book your flights, in case your plans change.", "Smartraveller has a simple guide to choosing a policy."],
        links: [["Smartraveller insurance guide", "https://www.smartraveller.gov.au/travel-essentials/travel-insurance"]] },
      { title: "Sort out where you're staying", art: "bed", body: "4 nights in an umpires' hotel", done: false, group: "Get ready",
        how: ["We will endeavour to get you accommodation for 4 nights in an umpires' hotel. We'll email you the details.", "Staying longer, or bringing someone? Let us know."],
        links: [["Email us", "mailto:liam.usafl@gmail.com?subject=Nationals%202027%20accommodation"]] },
      { title: "Tell us your dates", art: "calendar", body: "When you reach Cincinnati and when you leave", done: false, group: "Get ready", dates: true,
        how: ["You don't need to tell us about your whole trip. Just tell us when you'll arrive in Cincinnati and when you plan to leave.", "This helps us organise transport for you and decide which hotel to put you in."], links: [] },
    ],
    roster: { field: 34, boundary: 17, goal: 12 },
    // profiles + accreditations + member_compliance, one line per member
    members: [
      ["Jo Mercer", "Austin Crows", "Austin, TX", "admin", { field: 3 }, "aaaa", 9, 21],
      ["Ravi Patel", "Denver Bulldogs", "Denver, CO", "coach", { field: 3, boundary: 2 }, "aaaa", 9, 18],
      ["Dana Okafor", "Houston Lonestars", "Houston, TX", "umpire", { boundary: 1 }, "aaap", 30, 4],
      ["Leo Brandt", "Austin Crows", "Austin, TX", "umpire", { field: 2, goal: 1 }, "apaa", 9, 15],
      ["Hannah Ruiz", "North Texas Devils", "Dallas, TX", "umpire", { field: 1 }, "aaap", 30, 7],
      ["Chris Vale", "Minnesota Freeze", "Minneapolis, MN", "umpire", { boundary: 2 }, "apaa", 44, 10],
      ["Mei Tanaka", "Seattle Grizzlies", "Seattle, WA", "umpire", { field: 2 }, "aaap", 30, 12],
      ["Owen Hartley", "Nashville Kangaroos", "Nashville, TN", "umpire", { goal: 2 }, "aaap", 58, 8],
      ["Ben Calloway", "Sacramento Suns", "Sacramento, CA", "umpire", { field: 1, boundary: 1 }, "amaa", 72, 5],
      ["Grace Liu", "Austin Crows", "Austin, TX", "umpire", { goal: 2 }, "aaaa", 9, 16],
      ["Tyler Brooks", "Houston Lonestars", "Houston, TX", "umpire", { goal: 1, field: 1 }, "aaaa", 30, 9],
      ["Nadia Haddad", "Portland Steelheads", "Portland, OR", "umpire", { boundary: 2 }, "aaaa", 30, 13, 17],
    ].map((m) => ({ id: m[0].toLowerCase().replace(" ", "-"), name: m[0], club: m[1], where: m[2], role: m[3], acc: m[4], comp: m[5], last: m[6], games: m[7], expiring: m[8] || 0, email: m[0].toLowerCase().replace(" ", ".") + "@example.com", assigned: [] })),
    // applications + profiles + staff_notes. The questions are placeholders until the real form is in.
    applications: [
      { id: "priya-nair", name: "Priya Nair", where: "Denver, CO", wants: "field", days: 9, status: "under_review", club: "Denver Bulldogs",
        answers: [["Have you umpired before?", "Two seasons of metro footy in Denver, mostly field, plus a handful of boundary games."], ["What's your footy background?", "Played four seasons for the Lady Bulldogs before a knee injury. I'd like to stay in the game."], ["Which disciplines interest you?", "Field first, boundary if you're short."], ["Where can you travel?", "Anywhere in the Mountain West, and Nationals."], ["Anything else we should know?", "I already hold a current SafeSport certificate through my day job as a PE teacher."]],
        notes: [{ author: "Jo Mercer", days: 3, body: "Spoke to the Denver coach. Reliable, good game sense. Keen to see her at the preseason skills day." }] },
      { id: "tom-whitlock", name: "Tom Whitlock", where: "Melbourne, VIC, moving to Seattle", wants: "field", days: 5, status: "under_review", club: "None yet",
        answers: [["Have you umpired before?", "Eight years in the Northern Football Netball League in Melbourne, senior field panel for the last three."], ["What's your footy background?", "Junior footy to under 18s, then straight into umpiring."], ["Which disciplines interest you?", "Field. Happy to coach newer umpires too."], ["Where can you travel?", "Moving to Seattle in January. West coast is easy, east coast with notice."], ["Anything else we should know?", "I can send my AFL Victoria accreditation record and a reference from my umpiring coach."]],
        notes: [] },
      { id: "jess-tran", name: "Jess Tran", where: "VIC, Australia", email: "jess.tran@example.com", wants: "boundary", wantsAll: "Boundary, Goal", days: 3, status: "submitted", club: "Geelong & District FL", track: "nationals-2027", stage: 2, stage_days: 1, arrive: "2027-10-13", leave: "2027-10-18",
        answers: [["Home state", "Victoria"], ["League", "Geelong & District FL"], ["Umpires", "Boundary, Goal"], ["Experience", "3 to 5 years"], ["Highest level", "Community seniors"], ["USAFL Nationals", "First time"], ["Heard about us from", "My league or umpiring group"], ["Anything else", "Travelling with a mate who umpires field."]],
        notes: [] },
      { id: "marcus-bell", name: "Marcus Bell", where: "Nashville, TN", wants: "goal", days: 2, status: "submitted", club: "Nashville Kangaroos",
        answers: [["Have you umpired before?", "No. I've run the scoreboard and timekeeping for Nashville for two years."], ["What's your footy background?", "Found the sport through a friend in 2023. Never played, love watching."], ["Which disciplines interest you?", "Goal umpiring."], ["Where can you travel?", "Home games and anything within a day's drive."], ["Anything else we should know?", "Nothing to add."]],
        notes: [] },
      { id: "erin-kowalski", name: "Erin Kowalski", where: "Minneapolis, MN", wants: "boundary", days: 1, status: "submitted", club: "Minnesota Freeze",
        answers: [["Have you umpired before?", "I referee high school soccer, eleven years."], ["What's your footy background?", "My partner plays for the Freeze, so I've watched a lot of it."], ["Which disciplines interest you?", "Boundary to start. I'd like to work towards field."], ["Where can you travel?", "Midwest tournaments and Nationals."], ["Anything else we should know?", "I run about 40 km a week, so fitness won't be the problem."]],
        notes: [] },
      { id: "will-doyle", name: "Will Doyle", where: "SA, Australia", email: "will.doyle@example.com", wants: "field", days: 20, status: "approved", club: "Adelaide Footy League", track: "nationals-2027", stage: 3, stage_days: 2, arrive: "2027-10-14", leave: "2027-10-19", decided_days: 18, decided_by: "Jo Mercer",
        answers: [["League", "Adelaide Footy League"], ["Experience", "More than 10 years"]], notes: [] },
      { id: "mia-papas", name: "Mia Papas", where: "VIC, Australia", email: "mia.papas@example.com", wants: "goal", days: 14, status: "approved", club: "Essendon District FL", track: "nationals-2027", stage: 1, stage_days: 6, decided_days: 12, decided_by: "Jo Mercer",
        answers: [["League", "Essendon District FL"], ["Experience", "3 to 5 years"]], notes: [] },
      { id: "ned-farrell", name: "Ned Farrell", where: "WA, Australia", email: "ned.farrell@example.com", wants: "boundary", days: 12, status: "approved", club: "Perth Football League", track: "nationals-2027", stage: 0, stage_days: 9, decided_days: 10, decided_by: "Jo Mercer",
        answers: [["League", "Perth Football League"], ["Experience", "1 to 2 years"]], notes: [] },
      { id: "tara-singh", name: "Tara Singh", where: "NSW, Australia", email: "tara.singh@example.com", wants: "field", days: 10, status: "approved", club: "Sydney AFL", track: "nationals-2027", stage: 1, stage_days: 4, decided_days: 8, decided_by: "Jo Mercer",
        answers: [["League", "Sydney AFL"], ["Experience", "6 to 10 years"]], notes: [] },
      { id: "dana-okafor", name: "Dana Okafor", where: "Houston, TX", wants: "boundary", days: 24, status: "approved", club: "Houston Lonestars", decided_days: 16, decided_by: "Jo Mercer", decision_message: "Welcome aboard, Dana. Your regional coach will be in touch this week.",
        answers: [["Have you umpired before?", "One season of boundary at local level."], ["Which disciplines interest you?", "Boundary."]], notes: [] },
      { id: "alex-pruitt", name: "Alex Pruitt", where: "Portland, OR", wants: "field", days: 31, status: "declined", club: "None", decided_days: 20, decided_by: "Jo Mercer", decision_message: "Thanks for registering your interest. We need umpires who can commit to at least four game days a season. Please apply again when your schedule opens up.",
        answers: [["Have you umpired before?", "No."], ["Where can you travel?", "I can only do one weekend this year."]], notes: [] },
    ],
    get queue() { return this.applications.filter((a) => a.status === "submitted" || a.status === "under_review"); },
    // member_compliance + compliance_requirements + profiles (files live in the compliance-evidence bucket)
    evidence: [
      { id: "d1", name: "Dana Okafor", item: "SafeSport certificate", file: "safesport-okafor.pdf", days: 6, completed: inDays(-8), renew_months: 12, status: "pending_review" },
      { id: "d2", name: "Leo Brandt", item: "Background check", file: "ncsi-clearance.pdf", days: 4, completed: inDays(-11), renew_months: 24, status: "pending_review" },
      { id: "d3", name: "Hannah Ruiz", item: "SafeSport certificate", file: "IMG_2291.jpg", days: 2, completed: inDays(-3), renew_months: 12, status: "pending_review" },
      { id: "d4", name: "Chris Vale", item: "Background check", file: "background-vale.pdf", days: 1, completed: inDays(-20), renew_months: 24, status: "pending_review" },
      { id: "d5", name: "Mei Tanaka", item: "SafeSport certificate", file: "SafeSport_Refresher.pdf", days: 1, completed: inDays(-1), renew_months: 12, status: "pending_review" },
      { id: "d6", name: "Owen Hartley", item: "SafeSport certificate", file: "certificate.png", days: 0, completed: inDays(-400), renew_months: 12, status: "pending_review" },
      { id: "d7", name: "Priya Nair", item: "SafeSport certificate", file: "safesport-2026.pdf", days: 12, completed: inDays(-30), renew_months: 12, status: "approved", reviewed_days: 10 },
      { id: "d8", name: "Ben Calloway", item: "Background check", file: "scan0003.jpg", days: 15, completed: inDays(-16), renew_months: 24, status: "rejected", reviewed_days: 13 },
    ],
    get docsWaiting() { return this.evidence.filter((e) => e.status === "pending_review"); },
  };

  /* Training. Each module is a run of cards: { t, p } teaches, { q, o, a, why } asks.
     The laws come from the quiz and guide already used in the Nationals 2026 app (nationals/content.js).
     assigned = learning_assignments; stats = the committee's roll-up. */
  const TRAINING = [
    { id: "holding-the-ball", title: "Holding the ball", for: "field", min: 5, img: "holding", focus: "50% 35%", assigned: inDays(9), stats: [20, 14, 3], cards: [
      { t: "Start with one question", p: "Did the player have prior opportunity? Had they the time and space to get rid of the ball before the tackle landed?" },
      { t: "If they did", p: "Prior opportunity, a legal tackle and no genuine attempt to dispose of it is holding the ball. Reward the tackler, straight away." },
      { q: "A player with prior opportunity is legally tackled and makes no genuine attempt to dispose of the ball. Your call?", o: ["Ball-up", "Free kick to the tackler", "Play on", "50 metre penalty"], a: 1, why: "Prior opportunity and no genuine attempt is holding the ball." },
      { t: "If they didn't", p: "No prior opportunity means they need a genuine attempt. If the ball is pinned and they're trying, it's a ball-up." },
      { q: "No prior opportunity, ball pinned in the tackle, and the player is clearly trying to get it out. Your call?", o: ["Free kick to the tackler", "Ball-up", "Play on"], a: 1, why: "They made a genuine attempt, so nobody is penalised." } ] },
    { id: "advantage", title: "Advantage", for: "field", min: 4, img: "advantage", focus: "55% 30%", assigned: inDays(23), stats: [24, 18, 3], cards: [
      { t: "Let the good play live", p: "A free kick is there to help the team that was wronged. If they're already away with the ball, stopping them hurts them twice." },
      { t: "Call it early", p: "Signal and call play on, advantage, as soon as you see it. A late call leaves everyone guessing." },
      { q: "There's a free kick, but the offended team sweeps the ball forward into space. Best umpiring?", o: ["Always bring it back", "Call play on, advantage, early and clearly", "Wait and decide at the next stoppage", "Ball it up"], a: 1, why: "Advantage has to be immediate and clear." },
      { t: "When it isn't real", p: "If the advantage never comes, bring it back to the mark. It only counts if the team was better off." } ] },
    { id: "throw-ins", title: "Boundary throw-ins", for: "boundary", min: 4, img: "throwins", focus: "50% 30%", stats: [12, 9, 2], done: true, cards: [
      { t: "All of it, over all of it", p: "The ball is out only when the whole ball is over the whole line. A ball on the line is still in play." },
      { q: "The ball is kicked over the boundary on the full. What's the call?", o: ["Throw-in", "Ball-up", "Free kick against the kicker", "Play on"], a: 2, why: "Out on the full is a free kick to the other team where it crossed." },
      { q: "Under no real pressure, a defender knocks the ball over the line with no attempt to keep it in. Call?", o: ["Throw-in", "Free kick", "Ball-up"], a: 1, why: "Not enough intent to keep the ball in play is a free kick." } ] },
    { id: "goal-signals", title: "Goal Umpire signals", for: "goal", min: 3, img: "signals", focus: "50% 20%", stats: [6, 3, 0], cards: [
      { t: "Wait for the all clear", p: "Before any signal, look to the Field Umpire. No flags until they've given you the all clear." },
      { q: "When do you wave the flags?", o: ["As soon as the ball crosses", "After the Field Umpire's all clear", "When the crowd reacts", "Only for goals"], a: 1, why: "Always wait for the all clear." },
      { t: "Two flags, one flag", p: "Both flags for a goal. One flag for a behind. Hold it long enough for the scorers and the umpire at the other end to see." } ] },
    { id: "stoppages", title: "Ball-ups", for: "field", min: 3, img: "stoppages", focus: "50% 25%", stats: [18, 15, 0], done: true, cards: [
      { t: "One ruck each", p: "Ask for the rucks before you throw it up. One player from each team, and everyone else stays out of the contest." },
      { q: "How many players may contest the ruck at a ball-up?", o: ["As many as want to", "Two, one from each team", "Three", "Two from each team"], a: 1, why: "A third player in the contest gives away a free kick." } ] },
    { id: "marks", title: "Paying the mark", for: "field", min: 3, img: "marks", focus: "50% 40%", stats: [0, 0, 0], cards: [
      { t: "Distance, touch, control", p: "Three checks on every mark. The kick travelled far enough, nobody touched it on the way, and the player controlled it." },
      { q: "How far must a kick travel, untouched, for a mark?", o: ["10 metres", "15 metres", "20 metres", "Any distance"], a: 1, why: "15 metres, untouched, and controlled." } ] },
    { id: "nationals-day", title: "Game day at Nationals", for: "", min: 4, img: "gameday", focus: "50% 25%", stats: [0, 0, 0], visitor: true, cards: [
      { t: "Games run on the hour", p: "Go out as a team, Field and Goal Umpires together, and be ready to start on time." },
      { t: "The footy is yours", p: "Bring the right game ball, men's or women's. Collect it at half-time and again at the final siren." },
      { q: "The final siren goes. What do you do first?", o: ["Sign the goal cards", "Shake hands", "Get the ball and take it to Umpire Central", "Check the score with the timekeeper"], a: 2, why: "Ball first, then back to Umpire Central." },
      { t: "Best and fairest votes", p: "Three, two and one, with the team and number, written on the goal cards. Talk about them at half-time so it's quick at the end." },
      { q: "You show a red card and you're umpiring again next hour. What's true?", o: ["Nothing changes", "You may be swapped out", "The game is replayed"], a: 1, why: "The tribunal has to finish before the player's next game, so let someone know." } ] },
  ];

  window.HUB = { DATA, TRAINING };
})();
