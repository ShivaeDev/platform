import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { PullRequestComment } from "#stickyCommentSchemas.ts";
import type { Resource } from "#test/budgets.ts";
import type { Caller } from "#test/callers.ts";
import { credentials } from "#test/fakeGitHub.ts";
import { github } from "#test/github.ts";
import { unfinished } from "#test/unfinished.ts";

function clock(seconds: number) {
	return new Date(seconds * 1000).toISOString().slice(11, 19);
}

export function calledBy(name: string, caller: Caller) {
	return github.trait("caller", `${name} makes the calls`, (engine) => {
		engine.setup.caller = caller;
	});
}

export const appClientBesideInstallations = github.trait("caller", "the same application also builds the App's own GitHub client", (engine) => {
	engine.setup.appClientBeside = true;
});

export function answers(route: string, description: string, ...replies: readonly FakeHttpReply[]) {
	return github.trait("github", `GitHub answers the next ${route} calls with ${description}`, function* (engine) {
		for (const reply of replies) {
			yield* engine.server.scriptFault(route, { kind: "status", reply });
		}
	});
}

export const appRefusedWithItsJwt = github.trait(
	"github",
	"GitHub refuses the next token exchange and repeats the App's JWT, with and without its scheme",
	function* ({ server }) {
		yield* server.scriptFault("token", {
			kind: "status",
			reply: ({ headers }) => ({ body: { message: `${headers.authorization} ${headers.authorization?.slice("Bearer ".length)}` }, status: 401 }),
		});
	},
);

// The fake answers at 127.0.0.1, so localhost is another origin whose requests it still records.
export const listLeadsElsewhere = github.trait(
	"github",
	"GitHub's next list of pull requests links to a page on another origin, and the one after it redirects there",
	function* ({ server }) {
		const elsewhere = server.url.replace("127.0.0.1", "localhost");
		yield* server.scriptFault("pulls", { kind: "status", reply: { body: [], headers: { Link: `<${elsewhere}/stolen>; rel="next"` } } });
		yield* server.scriptFault("pulls", { kind: "status", reply: { headers: { Location: `${elsewhere}/stolen` }, status: 302 } });
	},
);

export function breaksNext(route: string, how: "drop" | "reset") {
	return github.trait("github", `GitHub ${how}s the next ${route} call`, function* ({ server }) {
		yield* server.scriptFault(route, { kind: how });
	});
}

export function artifactNeverEnds(bytes: number) {
	return github.trait("github", `the artifact starts with ${bytes} bytes and never ends`, ({ state }) => {
		state.archive = unfinished({}, new Uint8Array(bytes));
	});
}

export function spent(resource: Resource, until: number) {
	return github.trait("github", `the ${resource} budget is spent until ${clock(until)}`, ({ state }) => {
		state.budgets.exhaust(resource, until);
	});
}

export function checkRuns(description: string, runs: readonly unknown[]) {
	return github.trait("github", `the commit has ${description}, listed two to a page`, ({ state }) => {
		state.checkRuns = [...runs];
	});
}

const AUTHORS = {
	alice: { user: { login: "alice", type: "User" } },
	"alice through the App": { "performed_via_github_app": { id: credentials.appId }, user: { login: "alice", type: "User" } },
	"another App": { "performed_via_github_app": { id: 8 }, user: { login: "another[bot]", type: "Bot" } },
	"the App": { "performed_via_github_app": { id: credentials.appId }, user: { login: "widgets[bot]", type: "Bot" } },
} satisfies Record<string, Partial<typeof PullRequestComment.Encoded>>;

export function commentBy(author: keyof typeof AUTHORS, body: string) {
	return github.trait("github", `${author} commented ${JSON.stringify(body)}`, ({ state }) => {
		state.comments.push({ body, id: state.comments.length + 1, ...AUTHORS[author] });
	});
}
