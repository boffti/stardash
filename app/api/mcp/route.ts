import { createMcpHandler, withMcpAuth } from "mcp-handler"
import { z } from "zod"
import { verifyApiToken } from "@/lib/api-tokens"
import {
  getRepo,
  listTaxonomy,
  organizeRepo,
  radarAction,
  radarFeed,
  searchStars,
  starOnGitHub,
} from "@/lib/mcp-tools"

export const maxDuration = 60

const text = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value) }],
})
const uid = (ctx: { http?: { authInfo?: { extra?: Record<string, unknown> } } }) =>
  String(ctx.http?.authInfo?.extra?.userId ?? "")

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "search_stars",
      {
        description:
          "Search the user's starred GitHub repos by text, tag, collection, language or status.",
        inputSchema: z.object({
          query: z.string().optional().describe("Matches name, description, topics and notes"),
          tag: z.string().optional(),
          collection: z.string().optional(),
          language: z.string().optional(),
          status: z
            .string()
            .optional()
            .describe(
              "want-to-try, currently-using, tried-liked, tried-dropped, just-interesting, reference",
            ),
          limit: z.number().int().min(1).max(100).optional(),
        }),
      },
      async (args, extra) => text(searchStars(uid(extra), args)),
    )
    server.registerTool(
      "get_repo",
      {
        description:
          "One starred repo with the user's status, notes, tags, collections and a README excerpt.",
        inputSchema: z.object({ fullName: z.string().describe("owner/name") }),
      },
      async ({ fullName }, extra) =>
        text(getRepo(uid(extra), fullName) ?? { error: "not in your stars" }),
    )
    server.registerTool(
      "list_taxonomy",
      {
        description:
          "The user's tags and collections with repo counts. Read this before organizing.",
        inputSchema: z.object({}),
      },
      async (_args, extra) => text(listTaxonomy(uid(extra))),
    )
    server.registerTool(
      "organize_repo",
      {
        description:
          "Set status, notes, tags and collections on a starred repo. Missing tags and collections are created.",
        inputSchema: z.object({
          fullName: z.string(),
          status: z.string().nullable().optional(),
          notes: z.string().optional(),
          tags: z.array(z.string()).optional(),
          collections: z.array(z.string()).optional(),
        }),
      },
      async (args, extra) => text(organizeRepo(uid(extra), args)),
    )
    server.registerTool(
      "radar_feed",
      {
        description:
          "New and rising repos ranked against the user's taste, each with the reasons it surfaced.",
        inputSchema: z.object({ limit: z.number().int().min(1).max(80).optional() }),
      },
      async ({ limit }, extra) => text(radarFeed(uid(extra), limit)),
    )
    server.registerTool(
      "radar_action",
      {
        description: "Dismiss or snooze (7 days) a Radar item, or undo.",
        inputSchema: z.object({
          githubRepoId: z.number().int(),
          action: z.enum(["dismissed", "snoozed", "undo"]),
        }),
      },
      async ({ githubRepoId, action }, extra) =>
        text(radarAction(uid(extra), githubRepoId, action)),
    )
    server.registerTool(
      "star_repo",
      {
        description: "Star a repository on GitHub as the user.",
        inputSchema: z.object({ owner: z.string(), repo: z.string() }),
      },
      async ({ owner, repo }, extra) => text(await starOnGitHub(uid(extra), owner, repo)),
    )
  },
  { serverInfo: { name: "stardash", version: "1.0.0" } },
)

const authed = withMcpAuth(
  handler,
  async (_req, bearerToken) => {
    const userId = verifyApiToken(bearerToken)
    if (!userId) return undefined
    return { token: bearerToken!, clientId: "stardash", scopes: ["stars"], extra: { userId } }
  },
  { required: true },
)

export { authed as GET, authed as POST, authed as DELETE }
