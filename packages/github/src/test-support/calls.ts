import { type Context, Effect, Schema, Stream } from "effect";
import type { GitHub } from "#github/service.ts";
import { REPOSITORY } from "#test/fakeGitHub.ts";

export type Client = Context.Service.Shape<typeof GitHub>;

export const PullRequest = Schema.Struct({ number: Schema.Number, title: Schema.String });
const Users = Schema.Struct({ nodes: Schema.Array(Schema.NullOr(Schema.Struct({ login: Schema.String }))) });
const PULL = `${REPOSITORY}/pulls/1`;

// Every kind of request the client sends. A claim about all of them is one story that makes each call.
export const calls = {
	artifact: (client: Client, byteLimit = 1024 * 1024) => client.downloadArtifactArchive({ artifactId: 7, byteLimit, owner: "acme", repo: "widgets" }),
	diff: (client: Client, byteLimit = 1024) => client.text(PULL, "application/vnd.github.diff", byteLimit),
	graphql: (client: Client, responseByteLimit?: number) =>
		client
			.graphql(
				"query Users($ids: [ID!]!) { nodes(ids: $ids) { ... on User { login } } }",
				{ ids: ["alice", "bob"] },
				responseByteLimit === undefined ? {} : { responseByteLimit },
			)
			.pipe(Effect.flatMap((response) => response.decode(Users))),
	list: (client: Client, byteLimit?: number) =>
		client.list(`${REPOSITORY}/pulls`, undefined, byteLimit).pipe(
			Effect.flatMap((pages) =>
				pages.pipe(
					Stream.mapEffect((page) => page.decode(Schema.Array(PullRequest))),
					Stream.flattenIterable,
					Stream.map(({ number }) => number),
					Stream.runCollect,
				),
			),
		),
	read: (client: Client, byteLimit?: number) => client.read(PULL, byteLimit).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
	write: (client: Client, byteLimit?: number) =>
		client
			.write("POST", `${REPOSITORY}/issues`, { title: "Fix the build" }, byteLimit)
			.pipe(Effect.flatMap((response) => response.decode(PullRequest))),
};

export type Call = keyof typeof calls;

interface Limits {
	readonly responseByteLimit?: number;
}

export const typedReads = {
	"closed issues": (client: Client, limits: Limits) =>
		client.listIssues("acme", "widgets", { query: { state: "closed" }, ...limits }).pipe(Effect.flatMap(Stream.runCollect)),
	commit: (client: Client, { responseByteLimit }: Limits) => client.getCommit("acme", "widgets", "feature/widgets", responseByteLimit),
	commits: (client: Client, limits: Limits) =>
		client.listCommits("acme", "widgets", { query: { sha: "feature/widgets" }, ...limits }).pipe(Effect.flatMap(Stream.runCollect)),
	comparison: (client: Client, { responseByteLimit }: Limits) =>
		client.compareCommits("acme", "widgets", "main", "feature/widgets", responseByteLimit),
	files: (client: Client, limits: Limits) => client.listPullRequestFiles("acme", "widgets", 3, limits).pipe(Effect.flatMap(Stream.runCollect)),
	issue: (client: Client, { responseByteLimit }: Limits) => client.getIssue("acme", "widgets", 3, responseByteLimit),
	permission: (client: Client, { responseByteLimit }: Limits) => client.getCollaboratorPermission("acme", "widgets", "alice", responseByteLimit),
	"pull request": (client: Client, { responseByteLimit }: Limits) => client.getPullRequest("acme", "widgets", 3, responseByteLimit),
	tree: (client: Client, limits: Limits) => client.getTree("acme", "widgets", "feature/widgets", { recursive: true, ...limits }),
};

export type TypedRead = keyof typeof typedReads;
