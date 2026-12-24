import { Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { ReleaseCiRun } from "#release/holdReason.ts";

const Release = Schema.fromJsonString(
	Schema.Struct({ body: Schema.String, tagName: Schema.String, targetCommitish: Schema.String }).pipe(
		Schema.encodeKeys({ tagName: "tag_name", targetCommitish: "target_commitish" }),
	),
);
const PullEdit = Schema.fromJsonString(
	Schema.Struct({ body: Schema.optional(Schema.String), state: Schema.optional(Schema.Literal("closed")), title: Schema.optional(Schema.String) }),
);

interface PrState {
	body: string;
	created: number;
	open: boolean;
	queued: boolean;
	releases: (typeof Release.Type)[];
	removedFromQueueAt: string | undefined;
	run: (ReleaseCiRun & { readonly headSha: string }) | undefined;
	title: string;
	writes: number;
}

export function releasePrApi(branchHead: () => string) {
	const state: PrState = {
		body: "",
		created: 0,
		open: false,
		queued: false,
		releases: [],
		removedFromQueueAt: undefined,
		run: undefined,
		title: "",
		writes: 0,
	};
	function snapshot() {
		const head = branchHead();
		const pull = {
			headRefOid: head,
			isCrossRepository: false,
			mergeQueueEntry: state.queued ? { id: "queued" } : null,
			number: 1,
			timelineItems: { nodes: state.removedFromQueueAt === undefined ? [] : [{ createdAt: state.removedFromQueueAt }] },
		};
		return {
			body: { data: { repository: { pullRequests: { nodes: state.open ? [pull] : [] }, ref: head === "" ? null : { target: { oid: head } } } } },
		};
	}
	function runs({ query }: FakeHttpRequest) {
		const { run } = state;
		return {
			body: {
				"workflow_runs":
					run === undefined || run.headSha !== query.get("head_sha")
						? []
						: [{ conclusion: run.conclusion, "created_at": run.createdAt, status: run.status }],
			},
		};
	}
	function savePull({ body, method }: FakeHttpRequest) {
		const edit = Schema.decodeUnknownSync(PullEdit)(body.toString());
		state.writes += 1;
		state.created += method === "POST" ? 1 : 0;
		state.open = edit.state !== "closed";
		state.title = edit.title ?? state.title;
		state.body = edit.body ?? state.body;
		return { body: { number: 1 } };
	}
	const serve = fakeHttpService({
		routes: {
			create: { method: "POST", path: "/repos/:owner/:repo/pulls", reply: savePull },
			edit: { method: "PATCH", path: "/repos/:owner/:repo/pulls/1", reply: savePull },
			graphql: { method: "POST", path: "/graphql", reply: snapshot },
			release: {
				method: "POST",
				path: "/repos/:owner/:repo/releases",
				reply: ({ body }) => {
					state.releases.push(Schema.decodeUnknownSync(Release)(body.toString()));
					return { body: { id: 1 } };
				},
			},
			releaseByTag: {
				path: "/repos/:owner/:repo/releases/tags/:tag",
				reply: ({ params }) =>
					state.releases.some(({ tagName }) => tagName === params.tag)
						? { body: { id: 1 } }
						: { body: { message: "Not Found" }, status: HttpStatus.fromLiteral("NotFound") },
			},
			runs: { path: "/repos/:owner/:repo/actions/workflows/ci.yml/runs", reply: runs },
		},
	});
	return { serve, state };
}
