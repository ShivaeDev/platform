import { type Context, Effect, Schema, Stream } from "effect";
import type { GitHub } from "#github/service.ts";
import { REPOSITORY } from "#test/fakeGitHub.ts";

export type Client = Context.Service.Shape<typeof GitHub>;

export const PullRequest = Schema.Struct({ number: Schema.Number, title: Schema.String });
const Users = Schema.Struct({ nodes: Schema.Array(Schema.NullOr(Schema.Struct({ login: Schema.String }))) });
const PULL = `${REPOSITORY}/pulls/1`;

// Every kind of request the client sends. A claim about all of them is one story that makes each call.
export const calls = {
	artifact: (client: Client) => client.downloadArtifactArchive({ artifactId: 7, byteLimit: 1024 * 1024, owner: "acme", repo: "widgets" }),
	graphql: (client: Client) =>
		client
			.graphql("query Users($ids: [ID!]!) { nodes(ids: $ids) { ... on User { login } } }", { ids: ["alice", "bob"] })
			.pipe(Effect.flatMap((response) => response.decode(Users))),
	list: (client: Client) =>
		client
			.listBounded(`${REPOSITORY}/pulls`, PullRequest, Number.POSITIVE_INFINITY)
			.pipe(Effect.map(({ items }) => items.map(({ number }) => number))),
	read: (client: Client) => client.read(PULL).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
	write: (client: Client) =>
		client.write("POST", `${REPOSITORY}/issues`, { title: "Fix the build" }).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
};

export type Call = keyof typeof calls;

export const typedReads = {
	"closed issues": (client: Client) => client.listIssues("acme", "widgets", { query: { state: "closed" } }).pipe(Effect.flatMap(Stream.runCollect)),
	commit: (client: Client) => client.getCommit("acme", "widgets", "feature/widgets"),
	commits: (client: Client) => client.listCommits("acme", "widgets", { query: { sha: "feature/widgets" } }).pipe(Effect.flatMap(Stream.runCollect)),
	comparison: (client: Client) => client.compareCommits("acme", "widgets", "main", "feature/widgets"),
	files: (client: Client) => client.listPullRequestFiles("acme", "widgets", 3).pipe(Effect.flatMap(Stream.runCollect)),
	issue: (client: Client) => client.getIssue("acme", "widgets", 3),
	permission: (client: Client) => client.getCollaboratorPermission("acme", "widgets", "alice"),
	"pull request": (client: Client) => client.getPullRequest("acme", "widgets", 3),
	tree: (client: Client) => client.getTree("acme", "widgets", "feature/widgets", { recursive: true }),
};

export type TypedRead = keyof typeof typedReads;
