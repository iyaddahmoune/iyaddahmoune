import fs from 'node:fs';
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: keeping sample data.'); process.exit(0); }
const { username } = JSON.parse(fs.readFileSync('profile/config.json'));
const query = `query($u:String!){user(login:$u){followers{totalCount}
 pullRequests{totalCount} issues{totalCount}
 contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
 repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){totalCount nodes{name stargazerCount primaryLanguage{name}
  languages(first:10){edges{size node{name}}}}}}}`;
const res = await fetch('https://api.github.com/graphql', { method: 'POST',
  headers: { Authorization: `bearer ${token}` }, body: JSON.stringify({ query, variables: { u: username } }) });
const json = await res.json();
if (!res.ok || json.errors) throw new Error(JSON.stringify(json));
const u = json.data.user, c = u.contributionsCollection, repos = u.repositories.nodes;
const langs = {};
for (const r of repos) for (const e of r.languages.edges) langs[e.node.name] = (langs[e.node.name] || 0) + e.size;
fs.mkdirSync('profile/data', { recursive: true });
fs.writeFileSync('profile/data/github.json', JSON.stringify({
  commits: c.totalCommitContributions, prs: u.pullRequests.totalCount, issues: u.issues.totalCount,
  stars: repos.reduce((s, r) => s + r.stargazerCount, 0), repos: u.repositories.totalCount,
  total: c.contributionCalendar.totalContributions,
  days: c.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => [d.date, d.contributionCount])),
  langs, repoLang: Object.fromEntries(repos.map(r => [r.name, r.primaryLanguage?.name]))
}));
