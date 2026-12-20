import "server-only";

export async function registerVercelDomain(domain: string) {
  const token = process.env.VERCEL_TOKEN?.trim() ?? "";
  const projectId = process.env.VERCEL_PROJECT_ID?.trim() ?? "";
  if (!token || !projectId) return { registered: false as const, skipped: true as const };
  const team = process.env.VERCEL_TEAM_ID?.trim() || process.env.VERCEL_ORG_ID?.trim() || "";
  const query = team ? `?teamId=${encodeURIComponent(team)}` : "";
  try {
    const response = await fetch(`https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/domains${query}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: domain }),
    });
    if (response.ok || response.status === 409) return { registered: true as const, skipped: false as const };
    return { registered: false as const, skipped: false as const };
  } catch {
    return { registered: false as const, skipped: false as const };
  }
}
