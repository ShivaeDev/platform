import { Effect, Schema } from "effect";
import { GitHubGraphqlError } from "@shivaedev/github/errors.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { releaseHoldReason } from "#release/holdReason.ts";

const Snapshot = Schema.Struct({
	repository: Schema.Struct({
		pullRequests: Schema.Struct({
			nodes: Schema.Array(
				Schema.Struct({
					headRefOid: Schema.String,
					isCrossRepository: Schema.Boolean,
					mergeQueueEntry: Schema.NullOr(Schema.Struct({ id: Schema.String })),
					number: Schema.Number,
					timelineItems: Schema.Struct({ nodes: Schema.Array(Schema.Struct({ createdAt: Schema.String })) }),
				}),
			),
		}),
		ref: Schema.NullOr(Schema.Struct({ target: Schema.Struct({ oid: Schema.String }) })),
	}),
});
const Runs = Schema.Struct({
	workflowRuns: Schema.Array(
		Schema.Struct({
			conclusion: Schema.NullOr(Schema.String),
			createdAt: Schema.String,
			status: Schema.String,
		}).pipe(Schema.encodeKeys({ createdAt: "created_at" })),
	),
}).pipe(Schema.encodeKeys({ workflowRuns: "workflow_runs" }));
const Pull = Schema.Struct({ number: Schema.Number });

function writePull(method: "POST" | "PATCH", path: string, body: unknown) {
	return Effect.flatMap(GitHub, (github) => github.write(method, path, body)).pipe(Effect.flatMap((response) => response.decode(Pull)));
}

const QUERY = `query($owner: String!, $name: String!) {
 repository(owner: $owner, name: $name) {
  ref(qualifiedName: "refs/heads/release/next") { target { oid } }
  pullRequests(first: 100, headRefName: "release/next", baseRefName: "main", states: OPEN) {
   nodes {
    number headRefOid isCrossRepository mergeQueueEntry { id }
    timelineItems(last: 1, itemTypes: [REMOVED_FROM_MERGE_QUEUE_EVENT]) { nodes { ... on RemovedFromMergeQueueEvent { createdAt } } }
   }
  }
 }
}`;

export function releaseGitHub(repository: string) {
	const [owner, name] = repository.split("/");
	const pulls = `/repos/${repository}/pulls`;
	return {
		close: (number: number) => writePull("PATCH", `${pulls}/${number}`, { state: "closed" }),
		save: (number: number | undefined, title: string, body: string) =>
			number === undefined
				? writePull("POST", pulls, { base: "main", body, head: "release/next", title })
				: writePull("PATCH", `${pulls}/${number}`, { body, title }),
		snapshot: Effect.fn("ReleaseGitHub.snapshot")(function* () {
			const github = yield* GitHub;
			const result = yield* github.graphql(QUERY, { name, owner }).pipe(Effect.flatMap((response) => response.decode(Schema.Unknown)));
			if (result.errors.length > 0) {
				return yield* new GitHubGraphqlError({ errors: result.errors });
			}
			const { repository: current } = yield* Schema.decodeUnknownEffect(Snapshot)(result.data);
			const head = current.ref?.target.oid ?? "";
			const pull = current.pullRequests.nodes.find((candidate) => !candidate.isCrossRepository);
			if (pull === undefined) {
				return { head, hold: undefined, pull };
			}
			const { workflowRuns } = yield* github
				.read(`/repos/${repository}/actions/workflows/ci.yml/runs?event=pull_request&head_sha=${pull.headRefOid}&per_page=1`)
				.pipe(Effect.flatMap((response) => response.decode(Runs)));
			return { head, hold: releaseHoldReason({ ...pull, removedFromQueueAt: pull.timelineItems.nodes[0]?.createdAt }, workflowRuns[0]), pull };
		}),
	};
}
