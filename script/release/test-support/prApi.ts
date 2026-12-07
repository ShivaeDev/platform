import { Schema } from "effect";
import { type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { ReleaseCiRun } from "#release/holdReason.ts";

interface QueueRun extends ReleaseCiRun {
	readonly branch: string;
	readonly padding: number;
}

interface PrState {
	body: string;
	created: number;
	open: boolean;
	otherQueueRuns: QueueRun[];
	queued: boolean;
	queueRun: ReleaseCiRun | undefined;
	removedFromQueueAt: string | undefined;
	requests: { endpoint: string; method: string; body: Readonly<Record<string, unknown>> | undefined }[];
	run: ReleaseCiRun | undefined;
	title: string;
}

function snapshot(state: PrState, head: string) {
	const pull = {
		headRefOid: head,
		isCrossRepository: false,
		mergeQueueEntry: state.queued ? { id: "queued" } : null,
		number: 1,
		state: "OPEN",
		timelineItems: { nodes: state.removedFromQueueAt === undefined ? [] : [{ createdAt: state.removedFromQueueAt }] },
	};
	return {
		data: {
			repository: {
				pullRequests: {
					nodes: state.open ? [pull] : [],
				},
				ref: head === "" ? null : { target: { oid: head } },
			},
		},
	};
}

export function releasePrApi(branchHead: () => string) {
	const state: PrState = {
		body: "",
		created: 0,
		open: false,
		otherQueueRuns: [],
		queued: false,
		queueRun: undefined,
		removedFromQueueAt: undefined,
		requests: [],
		run: undefined,
		title: "",
	};
	function savePull(method: string, body: Readonly<Record<string, unknown>>) {
		if (body.state === "closed") {
			state.open = false;
		} else {
			if (method === "POST") {
				state.created += 1;
			}
			state.open = true;
			state.title = String(body.title);
			state.body = String(body.body);
		}
		return { number: 1 };
	}
	function wire(run: QueueRun) {
		return {
			conclusion: run.conclusion,
			"created_at": run.createdAt,
			"display_title": "x".repeat(run.padding),
			"head_branch": run.branch,
			"head_sha": run.headSha,
			status: run.status,
		};
	}
	// GitHub lists runs newest first, 30 to a page unless per_page says otherwise.
	function queueRuns(query: URLSearchParams) {
		const since = query.get("created")?.replace(/^>=/u, "");
		const size = Number(query.get("per_page") ?? 30);
		const page = Number(query.get("page") ?? 1);
		const own = state.queueRun === undefined ? [] : [{ ...state.queueRun, branch: "gh-readonly-queue/main/pr-1-base", padding: 0 }];
		return [...state.otherQueueRuns, ...own]
			.filter((run) => since === undefined || Date.parse(run.createdAt) >= Date.parse(since))
			.sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
			.slice((page - 1) * size, page * size)
			.map(wire);
	}
	function runs(query: URLSearchParams) {
		if (query.get("event") === "merge_group") {
			return queueRuns(query);
		}
		return state.run === undefined ? [] : [wire({ ...state.run, branch: "release/next", padding: 0 })];
	}
	function request(endpoint: string, method: string, query: URLSearchParams, body?: Readonly<Record<string, unknown>>) {
		state.requests.push({ body, endpoint, method });
		if (endpoint === "graphql") {
			return snapshot(state, branchHead());
		}
		if (endpoint.endsWith("/releases")) {
			return { id: 1 };
		}
		if (method === "GET") {
			return { "workflow_runs": runs(query) };
		}
		if (body === undefined) {
			throw new Error(`Missing body for ${endpoint}`);
		}
		return savePull(method, body);
	}
	function reply(input: FakeHttpRequest) {
		const body =
			input.body.length === 0
				? undefined
				: Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)))(input.body.toString());
		return { body: request(input.path.slice(1), input.method, input.query, body) };
	}
	const serve = fakeHttpService({
		routes: {
			create: { method: "POST", path: "/repos/:path*", reply },
			edit: { method: "PATCH", path: "/repos/:path*", reply },
			graphql: { method: "POST", path: "/graphql", reply },
			runs: { path: "/repos/:path*", reply },
		},
	});
	return { serve, state };
}
