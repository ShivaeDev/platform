import { Effect, Schema } from "effect";
import { GitHubGraphqlError } from "@shivaedev/github/errors.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { ReleaseError } from "@shivaedev/releases/error.ts";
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
const QUEUE_PAGE_SIZE = 20;
const QUEUE_PAGES = 10;

function writePull(method: "POST" | "PATCH", path: string, body: unknown) {
	return Effect.flatMap(GitHub, (github) => github.write(method, path, body)).pipe(Effect.flatMap((response) => response.decode(Pull)));
}

function readRuns(path: string) {
	return Effect.flatMap(GitHub, (github) => github.read(path)).pipe(
		Effect.flatMap((response) => response.decode(Runs)),
		Effect.catchTag("ResponseBodyTooLarge", (cause) =>
			Effect.fail(new ReleaseError({ cause, message: `GitHub read ${path} returned more than ${cause.limit} bytes` })),
		),
	);
}

// A merge group runs on a branch named after the PR, not on the release head, and only one created after the approved run can overrule it.
const findQueueRun = Effect.fnUntraced(function* (workflow: string, number: number, after: string) {
	const queueBranch = `gh-readonly-queue/main/pr-${number}-`;
	const created = encodeURIComponent(`>=${after}`);
	for (let page = 1; page <= QUEUE_PAGES; page += 1) {
		const { workflowRuns } = yield* readRuns(`${workflow}?event=merge_group&created=${created}&per_page=${QUEUE_PAGE_SIZE}&page=${page}`);
		const found = workflowRuns.find(({ headBranch }) => headBranch.startsWith(queueBranch));
		if (found !== undefined || workflowRuns.length < QUEUE_PAGE_SIZE) {
			return found;
		}
	}
	return undefined;
});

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
			const pull = current.pullRequests.nodes.find((candidate) => !candidate.isCrossRepository);
			const removedFromQueueAt = pull?.timelineItems.nodes[0]?.createdAt;
			const held = pull && { ...pull, removedFromQueueAt };
			let run: ReleaseCiRun | undefined;
			let queueRun: ReleaseCiRun | undefined;
			if (pull !== undefined && pull.mergeQueueEntry === null) {
				const workflow = `/repos/${repository}/actions/workflows/ci.yml/runs`;
				run = (yield* readRuns(`${workflow}?event=pull_request&head_sha=${pull.headRefOid}&per_page=1`)).workflowRuns[0];
				// Only a hold can be released by a merge group, so a run with nothing held skips this read.
				if (run !== undefined && releaseHoldReason(held, run) !== undefined) {
					queueRun = yield* findQueueRun(workflow, pull.number, run.createdAt);
				}
			}
			return { head: current.ref?.target.oid ?? "", hold: releaseHoldReason(held, run, queueRun), pull };
		}),
	};
}
