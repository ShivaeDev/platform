import { Effect, Schema } from "effect";
import { GitHubGraphqlError } from "@shivaedev/github/errors.ts";
import { graphql } from "@shivaedev/github/graphql.ts";
import { read } from "@shivaedev/github/read.ts";
import { write } from "@shivaedev/github/write.ts";
import { type ReleaseCiRun, releaseHoldReason } from "#release/holdReason.ts";

const Snapshot = Schema.Struct({
	repository: Schema.Struct({
		pullRequests: Schema.Struct({
			nodes: Schema.Array(
				Schema.Struct({
					headRefOid: Schema.String,
					isCrossRepository: Schema.Boolean,
					mergeQueueEntry: Schema.NullOr(Schema.Struct({ id: Schema.String })),
					number: Schema.Number,
					state: Schema.String,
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
			headBranch: Schema.String,
			headSha: Schema.String,
			status: Schema.String,
		}).pipe(Schema.encodeKeys({ createdAt: "created_at", headBranch: "head_branch", headSha: "head_sha" })),
	),
}).pipe(Schema.encodeKeys({ workflowRuns: "workflow_runs" }));
const Pull = Schema.Struct({ number: Schema.Number });

const QUERY = `query($owner: String!, $name: String!) {
 repository(owner: $owner, name: $name) {
  ref(qualifiedName: "refs/heads/release/next") { target { oid } }
  pullRequests(first: 100, headRefName: "release/next", baseRefName: "main", states: OPEN) {
   nodes {
    number state headRefOid isCrossRepository mergeQueueEntry { id }
    timelineItems(last: 1, itemTypes: [REMOVED_FROM_MERGE_QUEUE_EVENT]) { nodes { ... on RemovedFromMergeQueueEvent { createdAt } } }
   }
  }
 }
}`;

export function releaseGitHub(repository: string) {
	const [owner, name] = repository.split("/");
	const pulls = `/repos/${repository}/pulls`;
	return {
		close: (number: number) => write("PATCH", `${pulls}/${number}`, { state: "closed" }, Pull),
		save: (number: number | undefined, title: string, body: string) =>
			number === undefined
				? write("POST", pulls, { base: "main", body, head: "release/next", title }, Pull)
				: write("PATCH", `${pulls}/${number}`, { body, title }, Pull),
		snapshot: Effect.fn("ReleaseGitHub.snapshot")(function* () {
			const result = yield* graphql(QUERY, { name, owner }, Schema.Unknown);
			if (result.errors.length > 0) {
				return yield* new GitHubGraphqlError({ errors: result.errors });
			}
			const { repository: current } = yield* Schema.decodeUnknownEffect(Snapshot)(result.data);
			const pull = current.pullRequests.nodes.find((candidate) => !candidate.isCrossRepository);
			const removedFromQueueAt = pull?.timelineItems.nodes[0]?.createdAt;
			const held = pull && { ...pull, removedFromQueueAt };
			let run: ReleaseCiRun | undefined;
			let queueRun: ReleaseCiRun | undefined;
			if (pull !== undefined && pull.mergeQueueEntry === null) {
				const workflow = `/repos/${repository}/actions/workflows/ci.yml/runs`;
				run = (yield* read(`${workflow}?event=pull_request&head_sha=${pull.headRefOid}&per_page=1`, Runs)).workflowRuns[0];
				// Only a hold can be released by a merge group, so a run with nothing held skips this read.
				if (releaseHoldReason(held, run) !== undefined) {
					// A merge group runs on a temporary branch named after the PR, so its head is not the release head.
					const queueBranch = `gh-readonly-queue/main/pr-${pull.number}-`;
					queueRun = (yield* read(`${workflow}?event=merge_group&per_page=100`, Runs)).workflowRuns.find(({ headBranch }) =>
						headBranch.startsWith(queueBranch),
					);
				}
			}
			return { head: current.ref?.target.oid ?? "", hold: releaseHoldReason(held, run, queueRun), pull };
		}),
	};
}
