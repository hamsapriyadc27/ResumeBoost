import type {
  GitHubRepoSummary,
  LeetCodeStats,
  ProfileImportResult,
} from '../../src/types/resume.ts';

const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const LEETCODE_USERNAME_RE = /^[a-zA-Z0-9_-]{1,40}$/;

export function parseGitHubUsername(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9-]+)/i);
  const candidate = urlMatch ? urlMatch[1] : trimmed.replace(/^@/, '');
  return GITHUB_USERNAME_RE.test(candidate) ? candidate : null;
}

export function parseLeetCodeUsername(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?leetcode\.com\/(?:u\/)?([a-zA-Z0-9_-]+)/i
  );
  const candidate = urlMatch ? urlMatch[1] : trimmed.replace(/^@/, '');
  return LEETCODE_USERNAME_RE.test(candidate) ? candidate : null;
}

export function normalizeLinkedInUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const slugMatch = trimmed.match(
    /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(in|pub)\/([a-zA-Z0-9._%-]+)/i
  );
  if (slugMatch) {
    return `https://www.linkedin.com/${slugMatch[1].toLowerCase()}/${slugMatch[2]}`;
  }
  if (/^[a-zA-Z0-9-]{3,80}$/.test(trimmed)) {
    return `https://www.linkedin.com/in/${trimmed}`;
  }
  return undefined;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function importDeveloperProfiles(params: {
  githubInput?: string;
  leetcodeInput?: string;
  linkedinInput?: string;
}): Promise<ProfileImportResult> {
  const warnings: string[] = [];
  const result: ProfileImportResult = { warnings };

  const linkedinUrl = normalizeLinkedInUrl(params.linkedinInput ?? '');
  if (params.linkedinInput?.trim() && !linkedinUrl) {
    warnings.push('LinkedIn link format looked invalid; please use linkedin.com/in/your-handle.');
  } else if (linkedinUrl) {
    result.linkedinUrl = linkedinUrl;
  }

  // 1. Fetch public GitHub user + repositories (strictly fixed api.github.com origin)
  const ghInput = (params.githubInput ?? '').trim();
  if (ghInput) {
    const ghUser = parseGitHubUsername(ghInput);
    if (!ghUser) {
      warnings.push('GitHub username/URL format was invalid.');
    } else {
      try {
        const headers = {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'ResumeBoost-App',
        };
        const [userRes, reposRes] = await Promise.all([
          fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(ghUser)}`, { headers }),
          fetchWithTimeout(
            `https://api.github.com/users/${encodeURIComponent(ghUser)}/repos?sort=updated&per_page=10`,
            { headers }
          ),
        ]);

        if (!userRes.ok) {
          warnings.push(`Could not load GitHub user "${ghUser}" (status ${userRes.status}).`);
        } else {
          const userData = (await userRes.json()) as {
            login?: string;
            name?: string | null;
            bio?: string | null;
            location?: string | null;
            html_url?: string;
          };
          const rawRepos = reposRes.ok ? ((await reposRes.json()) as unknown[]) : [];
          const repos: GitHubRepoSummary[] = (Array.isArray(rawRepos) ? rawRepos : [])
            .filter(
              (r): r is Record<string, unknown> =>
                typeof r === 'object' && r !== null && !(r as Record<string, unknown>).fork
            )
            .slice(0, 8)
            .map((r) => ({
              name: String(r.name ?? ''),
              description: typeof r.description === 'string' ? r.description.trim() : '',
              language: typeof r.language === 'string' ? r.language.trim() : '',
              topics: Array.isArray(r.topics) ? r.topics.map(String) : [],
              stars: Number(r.stargazers_count ?? 0),
              url: String(r.html_url ?? `https://github.com/${ghUser}/${String(r.name ?? '')}`),
              homepage: typeof r.homepage === 'string' ? r.homepage.trim() : '',
            }))
            .filter((r) => r.name.length > 0);

          const languages = Array.from(
            new Set(repos.map((r) => r.language).filter(Boolean))
          );

          result.github = {
            username: userData.login ?? ghUser,
            name: userData.name ?? '',
            bio: userData.bio ?? '',
            location: userData.location ?? '',
            profileUrl: userData.html_url ?? `https://github.com/${ghUser}`,
            repos,
            languages,
          };
        }
      } catch {
        warnings.push('GitHub API request timed out or was unreachable.');
      }
    }
  }

  // 2. Fetch public LeetCode solved stats (strictly fixed leetcode.com origin)
  const lcInput = (params.leetcodeInput ?? '').trim();
  if (lcInput) {
    const lcUser = parseLeetCodeUsername(lcInput);
    if (!lcUser) {
      warnings.push('LeetCode username/URL format was invalid.');
    } else {
      try {
        const lcRes = await fetchWithTimeout('https://leetcode.com/graphql', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'ResumeBoost-App',
          },
          body: JSON.stringify({
            query:
              'query userProblemsSolved($username: String!) { matchedUser(username: $username) { username submitStatsGlobal { acSubmissionNum { difficulty count } } } }',
            variables: { username: lcUser },
          }),
        });

        if (lcRes.ok) {
          const payload = (await lcRes.json()) as {
            data?: {
              matchedUser?: {
                username?: string;
                submitStatsGlobal?: {
                  acSubmissionNum?: { difficulty: string; count: number }[];
                };
              } | null;
            };
          };
          const matched = payload.data?.matchedUser;
          if (!matched) {
            warnings.push(`LeetCode user "${lcUser}" was not found.`);
          } else {
            const nums = matched.submitStatsGlobal?.acSubmissionNum ?? [];
            const findCount = (diff: string) =>
              nums.find((n) => n.difficulty === diff)?.count ?? 0;

            const stats: LeetCodeStats = {
              username: matched.username ?? lcUser,
              profileUrl: `https://leetcode.com/u/${encodeURIComponent(matched.username ?? lcUser)}`,
              totalSolved: findCount('All'),
              easySolved: findCount('Easy'),
              mediumSolved: findCount('Medium'),
              hardSolved: findCount('Hard'),
            };
            result.leetcode = stats;
          }
        } else {
          warnings.push('LeetCode stats could not be loaded right now; link will still be included.');
        }
      } catch {
        warnings.push('LeetCode lookup timed out; link will still be included.');
      }
    }
  }

  return result;
}
