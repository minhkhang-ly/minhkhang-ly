import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const OUTPUT_PATH = path.join(ROOT, 'profile', 'data', 'github.json');

const GRAPHQL_QUERY = `
  query($login: String!, $after: String) {
    user(login: $login) {
      followers {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(
        first: 100
        after: $after
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  let longest = { count: 0, start: null, end: null };
  let run = { count: 0, start: null, end: null };

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (run.count === 0) run.start = day.date;
      run.count += 1;
      run.end = day.date;
      if (run.count > longest.count) {
        longest = { ...run };
      }
    } else {
      run = { count: 0, start: null, end: null };
    }
  }

  // Current streak counts backwards from today (allowing today to be 0 if yesterday was active)
  let current = { count: 0, start: null, end: null };
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (current.count === 0) current.end = days[idx].date;
    current.start = days[idx].date;
    current.count += 1;
    idx -= 1;
  }

  return { current, longest };
}

async function fetchGraphQL(token, login, after = null) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${login}-profile-cards`,
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login, after },
    }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  if (!json.data?.user) {
    throw new Error(`GitHub user "${login}" not found`);
  }
  return json.data.user;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('No GITHUB_TOKEN set; skipping GitHub fetch (cards will render with Sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;

  let after = null;
  let userSnapshot = null;
  const repoNodes = [];

  do {
    const user = await fetchGraphQL(token, login, after);
    if (!userSnapshot) userSnapshot = user;
    repoNodes.push(...user.repositories.nodes);
    const page = user.repositories.pageInfo;
    after = page.hasNextPage ? page.endCursor : null;
  } while (after);

  const contrib = userSnapshot.contributionsCollection;
  const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  const langMap = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name || !edge.size) continue;
      const prev = langMap.get(name) || { name, size: 0, color: edge.node.color || '#0F766E' };
      prev.size += edge.size;
      langMap.set(name, prev);
    }
  }

  const totalBytes = [...langMap.values()].reduce((s, l) => s + l.size, 0);
  const languages = [...langMap.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      ...l,
      percentage: totalBytes > 0 ? Number(((l.size / totalBytes) * 100).toFixed(2)) : 0,
    }));

  const weeks = contrib.contributionCalendar.weeks;
  const streaks = computeStreaks(weeks);

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: login,
    stats: {
      totalContributions: contrib.contributionCalendar.totalContributions,
      commits: contrib.totalCommitContributions,
      prs: contrib.totalPullRequestContributions,
      issues: contrib.totalIssueContributions,
      stars,
      repos: userSnapshot.repositories.totalCount,
      followers: userSnapshot.followers.totalCount,
    },
    streaks,
    calendar: contrib.contributionCalendar,
    languages,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Fetched GitHub data for @${login}: ${repoNodes.length} public non-fork repos, ${payload.stats.totalContributions} contributions.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
