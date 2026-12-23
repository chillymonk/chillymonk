const fs = require('fs');

const USERNAME = process.env.GITHUB_REPOSITORY_OWNER || 'chillymonk';
const TOKEN = process.env.GITHUB_TOKEN;

// Safely escapes &, <, > so SVG never throws "Invalid image source"
const escapeXml = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

async function generate() {
  let user = { public_repos: 0, followers: 0, name: 'Chilly Monk' };
  let totalStars = 0;
  let recentEvents = 0;

  const headers = {
    'User-Agent': 'ChillyMonk-Living-Identity',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
  };

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://github.com{USERNAME}`, { headers }),
      fetch(`https://github.com{USERNAME}/repos?per_page=100`, { headers }),
      fetch(`https://github.com{USERNAME}/events/public?per_page=100`, { headers })
    ]);

    if (userRes.ok) user = await userRes.json();
    if (reposRes.ok) {
      const repos = await reposRes.json();
      totalStars = repos.reduce((acc, repo) => acc + (repo.stargazers_count || 0), 0);
    }
    if (eventsRes.ok) {
      const events = await eventsRes.json();
      recentEvents = events.length;
    }
  } catch (err) {
    console.error('Failed to fetch GitHub data:', err);
  }

  // Replace 0 or low stats with funny text & ASCII characters
  const formatStat = (count, type) => {
    if (count === 0) {
      const zeroJokes = {
        repos: '(╯°□°)╯︵ ┻━┻  0 (Classified)',
        stars: '☆ 0 (Too underground)',
        contribs: '(－_－) zzZ  Taking a nap',
        followers: '¯\\_(ツ)_/¯  Solo monk'
      };
      return escapeXml(zeroJokes[type]);
    }
    if (count <= 3) {
      const lowJokes = {
        repos: `${count} (Quality > Quantity)`,
        stars: `${count} ★ (Mom & me)`,
        contribs: `${count} (It depends...)`,
        followers: `${count} (Inner circle)`
      };
      return escapeXml(lowJokes[type]);
    }
    return escapeXml(count.toLocaleString());
  };

  const tagline = recentEvents === 0
    ? escapeXml('> Will there be code today? It depends.')
    : escapeXml(`> Detected ${recentEvents} recent moves. Still chilling.`);

  const displayName = escapeXml(user.name || USERNAME);

  const svg = `<svg xmlns="http://w3.org" width="1000" height="570" viewBox="0 0 1000 570" role="img">
  <title>${displayName} — Living Identity</title>
  <defs>
    <linearGradient id="edge" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop stop-color="#68ddff"/>
      <stop offset="1" stop-color="#b594ff"/>
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="#8a9bb9" stroke-opacity=".08"/>
    </pattern>
    <radialGradient id="halo">
      <stop stop-color="#68ddff" stop-opacity=".16"/>
      <stop offset="1" stop-color="#68ddff" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <style>
    @keyframes arrive { 0%, 5% { opacity: 0; transform: translateY(18px); } 24%, 92% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; } }
    @keyframes name { 0%, 18% { opacity: 0; transform: translateX(-15px); } 34%, 92% { opacity: 1; transform: translateX(0); } 100% { opacity: 0; } }
    @keyframes scan { 0% { transform: translateY(0); opacity: 0; } 8% { opacity: .8; } 30% { transform: translateY(330px); opacity: 0; } 100% { transform: translateY(330px); opacity: 0; } }
    @keyframes orbit { to { transform: rotate(360deg); } }
    @keyframes breathe { 50% { opacity: .35; } }
    @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }

    .portrait { animation: arrive 16s ease-in-out infinite; }
    .name { animation: name 16s ease-in-out infinite; }
    .scan { animation: scan 16s linear infinite; }
    .orbit { transform-origin: 790px 285px; animation: orbit 48s linear infinite; }
    .pulse { animation: breathe 5s ease-in-out infinite; }
    .cursor { animation: blink 1.2s infinite; }
  </style>

  <!-- Card Background -->
  <rect width="1000" height="570" rx="24" fill="#080c18"/>
  <rect x="1" y="1" width="998" height="568" rx="23" fill="url(#grid)" stroke="#68ddff" stroke-opacity=".3"/>
  <ellipse cx="790" cy="285" rx="260" ry="245" fill="url(#halo)"/>

  <!-- Header -->
  <g font-family="monospace" fill="#8a9bb9">
    <text x="48" y="48" font-size="11" letter-spacing="3">LIVING IDENTITY // LIVE TELEMETRY</text>
    <text x="952" y="48" text-anchor="end" font-size="11" fill="#68ddff">@${escapeXml(USERNAME)}</text>
  </g>

  <!-- Left Content -->
  <g class="name" font-family="monospace">
    <rect x="48" y="115" width="175" height="26" rx="13" fill="#68ddff" fill-opacity="0.1" stroke="#68ddff" stroke-opacity="0.3"/>
    <circle cx="66" cy="128" r="4" fill="#68ddff" class="pulse"/>
    <text x="80" y="132" font-size="11" fill="#68ddff" letter-spacing="1.5">REALTIME: SYNCED</text>

    <text x="48" y="200" font-size="54" font-weight="bold" fill="#ecf4ff" letter-spacing="-1">${displayName}</text>
    <rect x="48" y="224" width="120" height="3" rx="1.5" fill="url(#edge)"/>

    <!-- Dynamic Funny Line -->
    <text x="48" y="272" font-size="17" fill="#b594ff">
      ${tagline}<tspan class="cursor" fill="#68ddff">_</tspan>
    </text>

    <!-- Real-Time Stats Grid -->
    <g transform="translate(48, 345)" font-size="11" fill="#8a9bb9">
      <text x="0" y="0" letter-spacing="2">REPOSITORIES</text>
      <text x="0" y="24" fill="#ecf4ff" font-size="15">${formatStat(user.public_repos, 'repos')}</text>

      <text x="290" y="0" letter-spacing="2">STARS EARNED</text>
      <text x="290" y="24" fill="#ecf4ff" font-size="15">${formatStat(totalStars, 'stars')}</text>

      <text x="0" y="75" letter-spacing="2">RECENT ACTIVITY</text>
      <text x="0" y="99" fill="#ecf4ff" font-size="15">${formatStat(recentEvents, 'contribs')}</text>

      <text x="290" y="75" letter-spacing="2">FOLLOWERS</text>
      <text x="290" y="99" fill="#ecf4ff" font-size="15">${formatStat(user.followers, 'followers')}</text>
    </g>
  </g>

  <!-- Right Orbital & ASCII Portrait Area -->
  <g class="orbit" fill="none" stroke="url(#edge)" stroke-opacity=".5">
    <circle cx="790" cy="285" r="181" stroke-dasharray="90 28 2 28"/>
    <circle cx="790" cy="285" r="195" stroke-opacity=".15"/>
  </g>

  <g transform="translate(640, 135)">
    <g class="portrait" font-family="monospace">
      <circle cx="150" cy="150" r="130" fill="#0d1326" stroke="#68ddff" stroke-opacity="0.2" stroke-dasharray="4 4"/>
      <text x="150" y="95" text-anchor="middle" fill="#68ddff" font-size="12" letter-spacing="2">. - ~ * ~ - .</text>
      <text x="150" y="120" text-anchor="middle" fill="#b594ff" font-size="14">(  o   o  )</text>
      <text x="150" y="142" text-anchor="middle" fill="#ecf4ff" font-size="14">|    ^    |</text>
      <text x="150" y="164" text-anchor="middle" fill="#b594ff" font-size="14">\\  ---  /</text>
      <text x="150" y="190" text-anchor="middle" fill="#68ddff" font-size="13">/[  ZEN  ]\\</text>
      <text x="150" y="215" text-anchor="middle" fill="#8a9bb9" font-size="11">[ LIVE MODE ]</text>
    </g>
    <rect class="scan" x="20" y="0" width="260" height="2" fill="url(#edge)"/>
  </g>
</svg>`;

  fs.writeFileSync('identity.svg', svg);
  console.log('Successfully generated valid identity.svg');
}

generate();
