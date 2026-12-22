import { createPrivateKey } from "node:crypto";
import { Clock, Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { githubAppCredentials } from "@shivaedev/test-kits/github/adapters/credentials.ts";
import { fakeGitHubApp, type GitHubAppAccess } from "@shivaedev/test-kits/github/fake.ts";
import type { FakeHttpReply, FakeHttpRequest, FakeHttpRoute } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { PullRequestComment } from "#stickyCommentSchemas.ts";
import { budgets, type Resource } from "#test/budgets.ts";
import { repositoryRecords } from "#test/repositoryRecords.ts";
import { zipArchive } from "#test/zipArchive.ts";

export const REPOSITORY = "/repos/acme/widgets";
export const DIFF = "diff --git a/README.md b/README.md\n+Widgets\n";
export const PERSONAL_TOKENS = { "GH_TOKEN": "gh-token-secret", "GITHUB_TOKEN": "github-token-secret", "gh login": "gh-login-secret" } as const;
const generated = githubAppCredentials();
// GitHub hands out App keys as PKCS#1.
export const credentials = {
	...generated,
	convertedKey: generated.privateKey,
	privateKey: createPrivateKey(generated.privateKey).export({ format: "pem", type: "pkcs1" }).toString(),
};

const PAGE_SIZE = 2;
const PEOPLE = new Map([
	[7, "alice"],
	[8, "bob"],
]);
const IssueInput = Schema.fromJsonString(Schema.Struct({ title: Schema.String }));
const LabelInput = Schema.fromJsonString(Schema.Struct({ labels: Schema.Array(Schema.String) }));
const UsersQuery = Schema.fromJsonString(Schema.Struct({ query: Schema.String, variables: Schema.Struct({ ids: Schema.Array(Schema.String) }) }));
const CommentInput = Schema.fromJsonString(Schema.Struct({ body: Schema.String }));

interface RepositoryState {
	archive: FakeHttpReply;
	readonly budgets: ReturnType<typeof budgets>;
	checkRuns: readonly unknown[];
	comments: (typeof PullRequestComment.Encoded)[];
	readonly issues: Map<number, string>;
	labels: readonly string[];
	readonly pageAfter: Map<number, number>;
	readonly pullRequests: number;
}

function pullRequest(number: number) {
	return { number, state: "open", title: `Pull request ${number}` };
}

function personalToken(request: FakeHttpRequest) {
	return Object.entries(PERSONAL_TOKENS).find(([, token]) => request.headers.authorization === `Bearer ${token}`)?.[0];
}

function anyReader({ installationToken }: GitHubAppAccess) {
	return (request: FakeHttpRequest) =>
		request.headers.authorization === undefined || personalToken(request) !== undefined || installationToken(request);
}

export const fakeGitHub = Effect.fnUntraced(function* (prefix: string) {
	const clock = yield* Clock.Clock;
	const state: RepositoryState = {
		archive: { chunks: [zipArchive([{ content: "Artifact report\n", path: "report.txt" }])] },
		budgets: budgets(() => clock.currentTimeMillisUnsafe() / 1000),
		checkRuns: [],
		comments: [],
		issues: new Map(),
		labels: [],
		pageAfter: new Map(),
		pullRequests: 5,
	};
	function root(path: string) {
		return `${prefix}${REPOSITORY}${path}`;
	}
	function page<T>({ query }: FakeHttpRequest, items: readonly T[], path: string) {
		const number = Number(query.get("page") ?? 1);
		const next = state.pageAfter.get(number) ?? (number * PAGE_SIZE < items.length ? number + 1 : undefined);
		return {
			items: items.slice((number - 1) * PAGE_SIZE, number * PAGE_SIZE),
			link: next === undefined ? undefined : `<${prefix}${path}?page=${next}>; rel="next"`,
			number,
		};
	}
	function linked(link: string | undefined) {
		return link === undefined ? {} : { Link: link };
	}
	function pull(request: FakeHttpRequest): FakeHttpReply {
		if (request.headers.accept === "application/vnd.github.diff") {
			return { chunks: [DIFF], headers: { "content-type": "text/x-diff" } };
		}
		const number = Number(request.params.number);
		const etag = `"pull-${number}"`;
		return request.headers["if-none-match"] === etag
			? { status: HttpStatus.fromLiteral("NotModified") }
			: { body: repositoryRecords.get(request.path) ?? pullRequest(number), headers: { "ETag": etag } };
	}
	// GitHub repeats neither the ETag nor an unmoved Link when a page has not changed.
	function pulls(request: FakeHttpRequest): FakeHttpReply {
		const numbers = Array.from({ length: state.pullRequests }, (_, index) => index + 1);
		const { items, link, number } = page(request, numbers, `${REPOSITORY}/pulls`);
		const etag = `"pulls-${number}"`;
		return request.headers["if-none-match"] === etag
			? { headers: linked(state.pageAfter.has(number) ? link : undefined), status: HttpStatus.fromLiteral("NotModified") }
			: { body: items.map(pullRequest), headers: { ...linked(link), "ETag": etag } };
	}
	const { comments, issues } = { comments: commentRoutes(), issues: issueRoutes() };
	function commentRoutes() {
		return {
			comments: {
				path: root("/issues/1/comments"),
				reply: (request) => {
					const { items, link } = page(request, state.comments, `${REPOSITORY}/issues/1/comments`);
					return { body: items, headers: linked(link) };
				},
			},
			createComment: {
				method: "POST",
				path: root("/issues/1/comments"),
				reply: ({ body }) => {
					const comment = {
						...Schema.decodeUnknownSync(CommentInput)(body.toString()),
						id: state.comments.length + 1,
						"performed_via_github_app": { id: credentials.appId },
						user: { login: "widgets[bot]", type: "Bot" },
					};
					state.comments.push(comment);
					return { body: comment, status: HttpStatus.fromLiteral("Created") };
				},
			},
			editComment: {
				method: "PATCH",
				path: root("/issues/comments/:id"),
				reply: ({ body, params }) => {
					const { body: text } = Schema.decodeUnknownSync(CommentInput)(body.toString());
					state.comments = state.comments.map((comment) => (comment.id === Number(params.id) ? { ...comment, body: text } : comment));
					return { body: state.comments.find(({ id }) => id === Number(params.id)) };
				},
			},
		} satisfies Record<string, FakeHttpRoute>;
	}
	function issueRoutes() {
		function saved(number: number, { body }: FakeHttpRequest) {
			const { title } = Schema.decodeUnknownSync(IssueInput)(body.toString());
			state.issues.set(number, title);
			return { number, title };
		}
		return {
			editIssue: { method: "PATCH", path: root("/issues/:number"), reply: (request) => ({ body: saved(Number(request.params.number), request) }) },
			openIssue: {
				method: "POST",
				path: root("/issues"),
				reply: (request) => ({ body: saved(6, request), status: HttpStatus.fromLiteral("Created") }),
			},
			removeLabels: {
				method: "DELETE",
				path: root("/issues/6/labels"),
				reply: () => {
					state.labels = [];
					return { status: HttpStatus.fromLiteral("NoContent") };
				},
			},
			setLabels: {
				method: "PUT",
				path: root("/issues/6/labels"),
				reply: ({ body }) => {
					state.labels = Schema.decodeUnknownSync(LabelInput)(body.toString()).labels;
					return { body: state.labels.map((name) => ({ name })) };
				},
			},
		} satisfies Record<string, FakeHttpRoute>;
	}
	function metered(resource: Resource, route: FakeHttpRoute): FakeHttpRoute {
		return { ...route, reply: (request) => state.budgets.spend(resource, () => route.reply(request)) };
	}
	const app = yield* fakeGitHubApp({
		credentials,
		installations: [...PEOPLE.keys()],
		prefix,
		routes: (access) => {
			const reader = anyReader(access);
			const core: Record<string, FakeHttpRoute> = {
				...comments,
				...issues,
				artifact: {
					path: root("/actions/artifacts/7/zip"),
					reply: () => ({
						headers: { Location: `${app.server.url}/storage/archive.zip?signature=signed` },
						status: HttpStatus.fromLiteral("Found"),
					}),
				},
				checkRuns: {
					path: root("/commits/head/check-runs"),
					reply: (request) => {
						const { items, link } = page(request, state.checkRuns, `${REPOSITORY}/commits/head/check-runs`);
						return { body: { "check_runs": items, "total_count": state.checkRuns.length }, headers: linked(link) };
					},
				},
				installedRepositories: {
					path: `${prefix}/installation/repositories`,
					reply: (request) => {
						const owner = PEOPLE.get(access.installationOf(request) ?? 0);
						const etag = `"${owner}"`;
						return request.headers["if-none-match"] === etag
							? { status: HttpStatus.fromLiteral("NotModified") }
							: { body: { repositories: [{ name: `${owner}'s repository` }] }, headers: { "ETag": etag } };
					},
				},
				pull: { path: root("/pulls/:number"), reply: pull },
				pulls: { path: root("/pulls"), reply: pulls },
				records: {
					path: root("/:record*"),
					reply: ({ path }) => {
						const body = repositoryRecords.get(path);
						return body === undefined ? { status: HttpStatus.fromLiteral("NotFound") } : { body };
					},
				},
			};
			return {
				...Object.fromEntries(Object.entries(core).map(([name, route]) => [name, metered("core", { ...route, guard: reader })])),
				app: { guard: access.appRequest, path: `${prefix}/app`, reply: () => ({ body: { id: credentials.appId, slug: "widgets-app" } }) },
				graphql: metered("graphql", {
					guard: reader,
					method: "POST",
					path: `${prefix === "/api/v3" ? "/api" : prefix}/graphql`,
					reply: ({ body }) => {
						const { variables } = Schema.decodeUnknownSync(UsersQuery)(body.toString());
						return { body: { data: { nodes: variables.ids.map((login) => ({ login })) } } };
					},
				}),
				installations: {
					guard: access.appRequest,
					path: `${prefix}/app/installations`,
					reply: (request) => {
						const { items, link } = page(
							request,
							["alice", "bob", "carol"].map((login) => ({ account: { login } })),
							"/app/installations",
						);
						return { body: items, headers: linked(link) };
					},
				},
				search: metered("search", { path: `${prefix}/search/issues`, reply: () => ({ body: { "total_count": 3 } }) }),
				storage: { path: "/storage/archive.zip", reply: () => state.archive },
			};
		},
	});
	const { revoke, server } = app;
	function credentialOf(request: FakeHttpRequest) {
		const { authorization } = request.headers;
		if (authorization === undefined) {
			return "no credential";
		}
		const issued = app.state.tokenRequests.filter(({ outcome }) => outcome === "issued");
		const number = Number(authorization.split(`Bearer ${credentials.tokenPrefix}-`)[1]);
		const token = issued[number - 1];
		if (token !== undefined) {
			const earlier = issued.slice(0, number).filter(({ installationId }) => installationId === token.installationId).length;
			const narrowed = Object.entries(token.permissions ?? {}).map(([permission, level]) => ` for ${permission}:${level}`);
			return `${PEOPLE.get(token.installationId)}'s token ${earlier}${narrowed.join("")}`;
		}
		return personalToken(request) ?? (credentials.appJwtOf(authorization, 0)?.signedBy === "the App's key" ? "the App's JWT" : "an unknown token");
	}
	return { credentialOf, jwts: app.state.jwts, revoke, server, state };
});

export type FakeGitHub = Effect.Success<ReturnType<typeof fakeGitHub>>;
