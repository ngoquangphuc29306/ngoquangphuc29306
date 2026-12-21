import { mkdir, writeFile } from "node:fs/promises";
import config from "./config.json" with { type: "json" };

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log(
    "No GITHUB_TOKEN. Keeping cached data or rendering labeled samples.",
  );
  process.exit(0);
}
async function query(fields, variables = {}, params = "") {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query:
        "query($login:String!" +
        params +
        "){user(login:$login){" +
        fields +
        "}}",
      variables: { login: config.username, ...variables },
    }),
  });
  if (!res.ok) throw Error("GitHub HTTP " + res.status);
  const { data, errors } = await res.json();
  if (errors || !data?.user)
    throw Error(JSON.stringify(errors ?? "Unknown user"));
  return data.user;
}
const { followers, contributionsCollection: c } = await query(`
  followers { totalCount }
  contributionsCollection {
    totalCommitContributions totalPullRequestContributions totalIssueContributions
    contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } }
  }`);
const languages = {};
let cursor = null,
  stars = 0,
  repos = 0;
const sizes =
  "languages(first:100,after:$lang){edges{size node{name}} pageInfo{hasNextPage endCursor}}";
do {
  const { repositories } = await query(
    `repositories(first:25,after:$cursor,privacy:PUBLIC,ownerAffiliations:[OWNER],isFork:false){
    nodes{name stargazerCount ${sizes}} pageInfo{hasNextPage endCursor}}`,
    { cursor, lang: null },
    ", $cursor:String,$lang:String",
  );
  for (const repo of repositories.nodes) {
    repos++;
    stars += repo.stargazerCount;
    let page = repo.languages;
    while (page) {
      for (const { node, size } of page.edges)
        languages[node.name] = (languages[node.name] ?? 0) + size;
      if (!page.pageInfo.hasNextPage) break;
      page = (
        await query(
          "repository(name:$repo){" + sizes + "}",
          { repo: repo.name, lang: page.pageInfo.endCursor },
          ",$repo:String!,$lang:String",
        )
      ).repository.languages;
    }
  }
  cursor = repositories.pageInfo.hasNextPage
    ? repositories.pageInfo.endCursor
    : null;
} while (cursor);
const data = {
  followers: followers.totalCount,
  commits: c.totalCommitContributions,
  prs: c.totalPullRequestContributions,
  issues: c.totalIssueContributions,
  stars,
  repos,
  languages,
  total: c.contributionCalendar.totalContributions,
  days: c.contributionCalendar.weeks.flatMap((w) => w.contributionDays),
};
await mkdir(new URL("./data/", import.meta.url), { recursive: true });
await writeFile(
  new URL("./data/github.json", import.meta.url),
  JSON.stringify(data, null, 2),
);
