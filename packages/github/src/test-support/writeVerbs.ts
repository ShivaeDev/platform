import { type Context, Effect, Option } from "effect";
import type { CreateCheckRun, FindCheckRun, UpdateCheckRun } from "#checkRunSchemas.ts";
import type { GitHub } from "#github/service.ts";
import type { StickyComment } from "#stickyCommentSchemas.ts";
import { answered } from "#test/answered.ts";
import type { FakeRepository } from "#test/fakeRepository.ts";

type Client = Context.Service.Shape<typeof GitHub>;
const HEAD = "a".repeat(40);
type Report = Omit<typeof StickyComment.Type, "owner" | "repo" | "number">;

export function writeVerbs(
	client: Client,
	{ writes, server }: FakeRepository,
	run: <A, E>(effect: Effect.Effect<A, E>) => Effect.Effect<A, E>,
	tell: (line: string) => void,
) {
	return {
		checkMutations: () =>
			Effect.sync(() =>
				server.requests
					.filter(({ method, path }) => method !== "GET" && path.includes("check-runs"))
					.map(({ method, path, body }) => ({ body: JSON.parse(body.toString()), method, path })),
			),
		checkOnGitHub: (id: number) =>
			Effect.suspend(() => {
				const check = writes.checks.find((candidate) => candidate.id === id);
				if (check === undefined) {
					return Effect.die(`GitHub holds no check ${id}`);
				}
				const { id: _, ...shown } = check;
				return Effect.succeed(shown);
			}),
		checkRequests: () =>
			Effect.sync(() =>
				server.requests.filter(({ path }) => path.includes("check-runs")).map(({ method, path, body }) => ({ body: body.toString(), method, path })),
			),
		commentMutations: () =>
			Effect.sync(() =>
				server.requests
					.filter(({ method, path }) => method !== "GET" && path.includes("/comments"))
					.map(({ method, path, body }) => ({ body: JSON.parse(body.toString()), method, path })),
			),
		commentsOnPullRequest: () => Effect.sync(() => writes.comments.map(({ body, user }) => `${user?.login ?? "ghost"}: ${body}`)),
		createCheck: (input: typeof CreateCheckRun.Type) => {
			tell(`the client creates the ${input.status} ${input.name} check`);
			return answered(run(client.createCheckRun("acme", "widgets", input)));
		},
		createInvalidCompletedCheck: (operation: "create" | "upsert" = "create") => {
			tell("an untyped caller creates a completed check without a conclusion");
			return answered(
				run(
					(operation === "create" ? client.createCheckRun : client.upsertCheckRun)(
						"acme",
						"widgets",
						JSON.parse('{"headSha":"abc","name":"Coverage","status":"completed"}'),
					),
				),
			);
		},
		findCheck: (input: typeof FindCheckRun.Type) => {
			tell("the client finds its latest matching check for the commit");
			return answered(run(client.findLatestCheckRun("acme", "widgets", input).pipe(Effect.map(Option.getOrNull))));
		},
		postReport: (report: Report) => {
			tell(`the client posts the ${report.marker} report to pull request 1`);
			return answered(run(client.upsertStickyComment({ number: 1, owner: "acme", repo: "widgets", ...report })));
		},
		updateCheck: (id: number, input: typeof UpdateCheckRun.Type) => {
			tell(`the client moves check ${id} to ${input.status}`);
			return answered(run(client.updateCheckRun("acme", "widgets", id, input)));
		},
		upsertCheck: (input: typeof CreateCheckRun.Type, appId?: number) => {
			tell(`the client creates or updates its ${input.name} check`);
			return answered(run(client.upsertCheckRun("acme", "widgets", input, appId)));
		},
		writeToRepositoryNamed: (owner: string) =>
			Effect.gen(function* () {
				tell(`the client creates, moves and finds a check and posts a report for ${owner}/widgets`);
				const before = server.requests.length;
				yield* Effect.exit(run(client.createCheckRun(owner, "widgets", { headSha: HEAD, name: "Coverage", status: "queued" })));
				yield* Effect.exit(run(client.updateCheckRun(owner, "widgets", 1, { status: "in_progress" })));
				yield* Effect.exit(run(client.findLatestCheckRun(owner, "widgets", { appId: 1, headSha: HEAD, name: "Coverage" })));
				yield* Effect.exit(run(client.upsertStickyComment({ body: "Report", marker: "coverage", number: 1, owner, repo: "widgets" })));
				return server.requests.slice(before).map(({ method, path }) => `${method} ${path.split("?")[0]}`);
			}),
	};
}
