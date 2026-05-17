import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const token = process.env.GH_TOKEN;
if (!token) {
  throw new Error("GH_TOKEN is required.");
}

const ownerFromEnv = process.env.OWNER;
const repoLimit = Number(process.env.REPO_LIMIT || 20);
const outFile = process.env.OUT_FILE || "data/dashboard.json";

const headers = {
  Accept: "application/vnd.github+json",
  Authorization: `Bearer ${token}`,
  "X-GitHub-Api-Version": "2022-11-28"
};

async function gh(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub API error ${res.status} for ${url}\n${body}`);
  }
  return res.json();
}

async function resolveOwner() {
  if (ownerFromEnv) return ownerFromEnv;
  const me = await gh("https://api.github.com/user");
  return me.login;
}

async function resolveOwnerType(owner) {
  const info = await gh(`https://api.github.com/users/${owner}`);
  return info.type === "Organization" ? "org" : "user";
}

async function listRepos(owner, ownerType) {
  const base =
    ownerType === "org"
      ? `https://api.github.com/orgs/${owner}/repos`
      : `https://api.github.com/users/${owner}/repos`;
  const url = `${base}?sort=updated&per_page=${repoLimit}&type=owner`;
  return gh(url);
}

async function searchCount(q) {
  const url = `https://api.github.com/search/issues?q=${encodeURIComponent(q)}&per_page=1`;
  const data = await gh(url);
  return data.total_count || 0;
}

async function countCommits(owner, repo, days) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const url = `https://api.github.com/repos/${owner}/${repo}/commits?since=${encodeURIComponent(since)}&per_page=100`;
  const commits = await gh(url);
  return Array.isArray(commits) ? commits.length : 0;
}

async function run() {
  const owner = await resolveOwner();
  const ownerType = await resolveOwnerType(owner);
  const scope = ownerType === "org" ? `org:${owner}` : `user:${owner}`;
  const repos = await listRepos(owner, ownerType);

  const openIssues = await searchCount(`${scope} type:issue state:open`);
  const openPullRequests = await searchCount(`${scope} type:pr state:open`);

  let commitsLast7Days = 0;
  let commitsLast30Days = 0;
  for (const repo of repos) {
    commitsLast7Days += await countCommits(owner, repo.name, 7);
    commitsLast30Days += await countCommits(owner, repo.name, 30);
  }

  const payload = {
    owner,
    updatedAt: new Date().toISOString(),
    metrics: {
      totalRepositories: repos.length,
      openIssues,
      openPullRequests,
      commitsLast7Days,
      commitsLast30Days
    },
    notes: {
      repoLimit,
      info: "commits metrics are based on the most recently updated repositories within repoLimit."
    }
  };

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Updated ${outFile} for ${owner}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

