import { type Context, Effect } from "effect";
import type { GitHub } from "#github/service.ts";
import type { StickyComment } from "#stickyCommentSchemas.ts";
import { answered } from "#test/answered.ts";
import type { FakeRepository } from "#test/fakeRepository.ts";

type Client = Context.Service.Shape<typeof GitHub>;
type Report = Omit<typeof StickyComment.Type, "owner" | "repo" | "number">;

export function writeVerbs(
	client: Client,
	{ writes, server }: FakeRepository,
	run: <A, E>(effect: Effect.Effect<A, E>) => Effect.Effect<A, E>,
	tell: (line: string) => void,
) {
	return {
		commentMutations: () =>
			Effect.sync(() =>
				server.requests
					.filter(({ method, path }) => method !== "GET" && path.includes("/comments"))
					.map(({ method, path, body }) => ({ body: JSON.parse(body.toString()), method, path })),
			),
		commentsOnPullRequest: () => Effect.sync(() => writes.comments.map(({ body, user }) => `${user?.login ?? "ghost"}: ${body}`)),
		postReport: (report: Report) => {
			tell(`the client posts the ${report.marker} report to pull request 1`);
			return answered(run(client.upsertStickyComment({ number: 1, owner: "acme", repo: "widgets", ...report })));
		},
		postReportToRepositoryNamed: (owner: string) => {
			tell(`the client posts a report for ${owner}/widgets`);
			return answered(run(client.upsertStickyComment({ body: "Report", marker: "coverage", number: 1, owner, repo: "widgets" })));
		},
	};
}
