export interface GithubRepoContext {
  owner: string;
  repo: string;
  name: string;
  fullName: string;
  htmlUrl: string;
  homepage: string | null;
  description: string | null;
  topics: string[];
  languages: string[];
  stars: number;
  createdAt: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
  readmeExcerpt: string;
}

export function parseGithubRepoUrl(
  rawUrl: string
): { owner: string; repo: string } | null {
  try {
    const trimmed = rawUrl.trim();
    const url = new URL(
      trimmed.startsWith("http") ? trimmed : `https://${trimmed}`
    );
    const host = url.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") return null;

    const parts = url.pathname
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length < 2) return null;

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, "");
    if (!owner || !repo) return null;
    return { owner, repo };
  } catch {
    return null;
  }
}

function buildGithubHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Promptfolio-LINE-Admin/2.0",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchGithubRepoContext(
  rawUrl: string
): Promise<GithubRepoContext | { error: string }> {
  const parsed = parseGithubRepoUrl(rawUrl);
  if (!parsed) {
    return {
      error: "ลิงก์ไม่ใช่ GitHub repository URL ที่ถูกต้อง (เช่น https://github.com/owner/repo)",
    };
  }

  const { owner, repo } = parsed;
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const headers = buildGithubHeaders();

  try {
    const [repoRes, langRes, readmeRes] = await Promise.all([
      fetch(base, { headers, cache: "no-store" }),
      fetch(`${base}/languages`, { headers, cache: "no-store" }),
      fetch(`${base}/readme`, { headers, cache: "no-store" }),
    ]);

    if (!repoRes.ok) {
      if (repoRes.status === 404) {
        return {
          error: `ไม่พบ repository "${owner}/${repo}" หรือเป็น private repository ที่ยังไม่ได้ตั้งค่า GITHUB_TOKEN`,
        };
      }
      return {
        error: `ดึงข้อมูลจาก GitHub ไม่สำเร็จ (HTTP ${repoRes.status})`,
      };
    }

    const repoJson = (await repoRes.json()) as {
      name?: string;
      full_name?: string;
      html_url?: string;
      homepage?: string | null;
      description?: string | null;
      topics?: string[];
      stargazers_count?: number;
      created_at?: string;
      updated_at?: string;
    };

    let languages: string[] = [];
    if (langRes.ok) {
      const langJson = (await langRes.json()) as Record<string, number>;
      languages = Object.entries(langJson)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([lang]) => lang);
    }

    let readmeExcerpt = "";
    if (readmeRes.ok) {
      const readmeJson = (await readmeRes.json()) as {
        content?: string;
        encoding?: string;
      };
      if (readmeJson.content && readmeJson.encoding === "base64") {
        const decoded = Buffer.from(
          readmeJson.content.replace(/\n/g, ""),
          "base64"
        ).toString("utf8");
        readmeExcerpt = decoded.slice(0, 6000);
      }
    }

    const homepage = repoJson.homepage?.trim() || null;

    return {
      owner,
      repo,
      name: repoJson.name || repo,
      fullName: repoJson.full_name || `${owner}/${repo}`,
      htmlUrl: repoJson.html_url || `https://github.com/${owner}/${repo}`,
      homepage:
        homepage && /^https?:\/\//i.test(homepage) ? homepage : null,
      description: repoJson.description || null,
      topics: Array.isArray(repoJson.topics) ? repoJson.topics.slice(0, 10) : [],
      languages,
      stars: repoJson.stargazers_count ?? 0,
      createdAt: (repoJson.created_at || new Date().toISOString()).slice(0, 10),
      updatedAt: (repoJson.updated_at || new Date().toISOString()).slice(0, 10),
      readmeExcerpt,
    };
  } catch (err) {
    console.error("[line/github] fetchGithubRepoContext failed:", err);
    return { error: "เชื่อมต่อ GitHub API ไม่สำเร็จ กรุณาลองใหม่" };
  }
}
