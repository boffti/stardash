// GitHub owner and repository names, checked before they go into an API path, so a
// request parameter like "../../user" or "x?y" can never reach another endpoint
// with the user's token attached.

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/
const REPO = /^[A-Za-z0-9._-]{1,100}$/

export function isRepoName(owner: unknown, repo: unknown): boolean {
  return (
    typeof owner === "string" &&
    typeof repo === "string" &&
    OWNER.test(owner) &&
    REPO.test(repo) &&
    repo !== "." &&
    repo !== ".."
  )
}

/** `owner/repo`, validated and encoded for an api.github.com path. Throws on anything else. */
export function repoPath(owner: string, repo: string): string {
  if (!isRepoName(owner, repo)) throw new Error("Invalid repository name")
  return `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
}
