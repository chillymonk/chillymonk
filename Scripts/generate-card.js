const fs = require('fs');

const USERNAME = process.env.GITHUB_REPOSITORY_OWNER || 'chillymonk';
const TOKEN = process.env.GITHUB_TOKEN;

const SVG_NS = ['http:/', 'www.w3.org', '2000', 'svg'].join('/');
const API_HOST = ['api', 'github', 'com'].join('.');
const API_BASE = `https://${API_HOST}/users/${USERNAME}`;
const GRAPHQL_URL = `https://${API_HOST}/graphql`;

const escapeXml = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

async function fetchContributions(username, token) {
  if (!token) {
    console.warn('No GITHUB_TOKEN found; skipping GraphQL contributionCalendar query.');
    return null;
  }

  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
          }
        }
      }
    }
  `;

  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'ChillyMonk-Living-Identity'
    },
    body: JSON.stringify({ query, variables: { login: username } })
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GraphQL HTTP ${res.status}: ${body.slice(0, 200)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }

  return json.data?.user?.contributionsCollection?.contributionCalendar?.totalContributions ?? 0;
}

async function generate() {
  let user = { public_repos: 0, followers: 0, name: 'Chilly Monk' };
  let totalStars = 0;
  let recentEvents = 0;
  let contributions = 0;

  const headers = {
    'User-Agent': 'ChillyMonk-Living-Identity',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
  };

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetch(API_BASE, { headers }),
      fetch(`${API_BASE}/repos?per_page=100`, { headers }),
      fetch(`${API_BASE}/events/public?per_page=100`, { headers })
    ]);

    if (userRes.ok) {
      user = await userRes.json();
    } else {
      console.error(`REST user fetch failed: ${userRes.status}`);
    }

    if (reposRes.ok) {
      const repos = await reposRes.json();
      totalStars = repos.reduce((acc, repo) => acc + (repo.stargazers_count || 0), 0);
    } else {
      console.error(`REST repos fetch failed: ${reposRes.status}`);
    }

    if (eventsRes.ok) {
      const events = await eventsRes.json();
      recentEvents = events.length;
    } else {
      console.error(`REST events fetch failed: ${eventsRes.status}`);
    }
  } catch (err) {
    console.error('Failed to fetch GitHub REST data:', err);
  }

  try {
    const gqlTotal = await fetchContributions(USERNAME, TOKEN);
    contributions = typeof gqlTotal === 'number' ? gqlTotal : recentEvents;
  } catch (err) {
    console.error('GraphQL contributions failed, using events fallback:', err);
    contributions = recentEvents;
  }

  // Extract your exact colored ASCII portrait from hero.svg
  let portraitMarkup = '';
  if (fs.existsSync('hero.svg')) {
    const rawSvg = fs.readFileSync('hero.svg', 'utf8');
    const match = rawSvg.match(/<g class="portrait"[\s\S]*?<\/g>/);
    if (match) {
      portraitMarkup = match[0];
    }
  }

  // Fallback ASCII Monk if hero.svg isn't uploaded yet
  if (!portraitMarkup) {
    portraitMarkup = `<g class="portrait" font-family="monospace">
      <text x="160" y="130" text-anchor="middle" fill="#68ddff" font-size="14">(  o   o  )</text>
      <text x="160" y="155" text-anchor="middle" fill="#ecf4ff" font-size="14">|    ^    |</text>
      <text x="160" y="180" text-anchor="middle" fill="#b594ff" font-size="14">\\  ---  /</text>
    </g>`;
  }

  // Smart funny fallbacks when stats are 0 or low
  const formatStat = (count, type) => {
    if (count === 0) {
      const zeroJokes = {
        repos: '0 (Classified)',
        stars: '0 (Underground)',
        contribs: '0 (Napping)',
        followers: '0 (Solo monk)'
      };
      return escapeXml(zeroJokes[type]);
    }
    if (count <= 3) {
      const lowJokes = {
        repos: `${count} (Quality > Qty)`,
        stars: `${count} (Mom & me)`,
        contribs: `${count} (It depends...)`,
        followers: `${count} (Inner circle)`
      };
      return escapeXml(lowJokes[type]);
    }
    return escapeXml(count.toLocaleString());
  };

  const tagline =
    contributions === 0
      ? escapeXml('Will there be code today? It depends.')
      : escapeXml(`Logged ${contributions.toLocaleString()} contributions. Still chilling.`);

  const svg = `<svg xmlns="${SVG_NS}" width="1000" height="570" viewBox="0 0 1000 570" role="img">
  <title>Chilly Monk — Living Identity</title>
  <defs>
    <linearGradient id="edge" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop stop-color="#68ddff"/>
      <stop offset="1" stop-color="#b594ff"/>
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="#8a9bb9" stroke-opacity=".08"/>
    </pattern>
    <pattern id="asciiFill" width="5" height="7" patternUnits="userSpaceOnUse">
      <text y="6" font-family="monospace" font-size="7" fill="#ecf4ff">#</text>
    </pattern>
    <radialGradient id="halo">
      <stop stop-color="#68ddff" stop-opacity=".16"/>
      <stop offset="1" stop-color="#68ddff" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <style>
    @keyframes arrive { 0%, 5% { opacity: 0; transform: translateY(18px); } 24%, 92% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(0); } }
    @keyframes name { 0%, 18% { opacity: 0; transform: translateX(-15px); } 34%, 92% { opacity: 1; transform: translateX(0); } 100% { opacity: 0; } }
    @keyframes scan { 0% { transform: translateY(0); opacity: 0; } 8% { opacity: .8; } 30% { transform: translateY(330px); opacity: 0; } 100% { transform: translateY(330px); opacity: 0; } }
    @keyframes orbit { to { transform: rotate(360deg); } }
    @keyframes breathe { 50% { opacity: .35; } }

    .portrait { animation: arrive 16s ease-in-out infinite; }
    .name { animation: name 16s ease-in-out infinite; }
    .scan { animation: scan 16s linear infinite; }
    .orbit { transform-origin: 790px 250px; animation: orbit 48s linear infinite; }
    .pulse { animation: breathe 5s ease-in-out infinite; }
  </style>

  <!-- Background -->
  <rect width="1000" height="570" rx="24" fill="#080c18"/>
  <rect x="1" y="1" width="998" height="568" rx="23" fill="url(#grid)" stroke="#68ddff" stroke-opacity=".3"/>
  <ellipse cx="790" cy="245" rx="260" ry="245" fill="url(#halo)"/>

  <!-- Top Header (No GitSkins Promotion) -->
  <g font-family="monospace" fill="#8a9bb9">
    <text x="48" y="44" font-size="11" letter-spacing="3">LIVING IDENTITY</text>
    <text x="952" y="44" text-anchor="end" font-size="11">@${escapeXml(USERNAME)}</text>
  </g>

  <!-- Left Side: Greeting, ASCII Outlined Name, Funny Tagline -->
  <g class="name" font-family="monospace">
    <text x="48" y="118" font-size="12" fill="#68ddff" letter-spacing="3">HELLO, WORLD. I'M</text>

    <text x="48" y="198" font-size="76" font-weight="900" fill="url(#asciiFill)" stroke="#ecf4ff" stroke-width="1.2" letter-spacing="2">Chilly</text>
    <text x="48" y="276" font-size="76" font-weight="900" fill="url(#asciiFill)" stroke="#ecf4ff" stroke-width="1.2" letter-spacing="2">Monk</text>

    <text x="48" y="336" font-size="17" font-weight="bold" fill="#ecf4ff">${tagline}</text>
    <text x="48" y="362" font-size="13" fill="#8a9bb9">// Currently meditating on whether to push to main</text>
  </g>

  <!-- Right Side: Orbital Rings & Your Original Colored ASCII Portrait -->
  <g class="orbit" fill="none" stroke="url(#edge)" stroke-opacity=".5">
    <circle cx="790" cy="250" r="181" stroke-dasharray="90 28 2 28"/>
    <circle cx="790" cy="250" r="190" stroke-opacity=".15"/>
  </g>

  <g transform="translate(630 98)">
    ${portraitMarkup}
    <rect class="scan" x="20" y="0" width="280" height="2" fill="url(#edge)"/>
  </g>

  <!-- Bottom Divider Line -->
  <line x1="48" y1="445" x2="952" y2="445" stroke="#8a9bb9" stroke-opacity=".15"/>

  <!-- Bottom 4-Column Live Stats Bar -->
  <g transform="translate(48, 480)" font-family="monospace">
    <circle cx="4" cy="-4" r="2.5" fill="#68ddff" class="pulse"/>
    <text x="16" y="0" font-size="10" fill="#8a9bb9" letter-spacing="2">REPOSITORIES</text>
    <text x="0" y="28" font-size="18" font-weight="bold" fill="#ecf4ff">${formatStat(user.public_repos, 'repos')}</text>

    <circle cx="244" cy="-4" r="2.5" fill="#b594ff" class="pulse"/>
    <text x="256" y="0" font-size="10" fill="#8a9bb9" letter-spacing="2">STARS</text>
    <text x="240" y="28" font-size="18" font-weight="bold" fill="#ecf4ff">${formatStat(totalStars, 'stars')}</text>

    <circle cx="484" cy="-4" r="2.5" fill="#68ddff" class="pulse"/>
    <text x="496" y="0" font-size="10" fill="#8a9bb9" letter-spacing="2">CONTRIBUTIONS</text>
    <text x="480" y="28" font-size="18" font-weight="bold" fill="#ecf4ff">${formatStat(contributions, 'contribs')}</text>

    <circle cx="724" cy="-4" r="2.5" fill="#b594ff" class="pulse"/>
    <text x="736" y="0" font-size="10" fill="#8a9bb9" letter-spacing="2">FOLLOWERS</text>
    <text x="720" y="28" font-size="18" font-weight="bold" fill="#ecf4ff">${formatStat(user.followers, 'followers')}</text>
  </g>
</svg>`;

  fs.writeFileSync('identity.svg', svg);
  console.log(`Successfully generated identity.svg (contributions: ${contributions})`);
}

generate();
