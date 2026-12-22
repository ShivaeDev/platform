import * as HttpStatus from "effect/http/HttpStatus";
import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { github } from "#test/github.ts";

function clock(seconds: number) {
	return new Date(seconds * 1000).toISOString().slice(11, 19);
}

function pullAnswers(description: string, reply: FakeHttpReply) {
	return github.trait("github", `GitHub answers pull request 1 ${description}`, function* ({ server }) {
		yield* server.scriptFault("pull", { kind: "status", reply });
	});
}

export function repositoryHasPullRequests(count: number) {
	return github.trait("github", `the repository has ${count} pull requests, listed two to a page`, ({ state }) => {
		state.pullRequests = count;
	});
}

export function pullRequestPageAnswers(page: number, description: string, reply: FakeHttpReply) {
	return github.trait("github", `GitHub answers pull request page ${page} with ${description}`, ({ state }) => {
		state.pageReplies.set(page, reply);
	});
}

export function searchBudgetSpentUntil(reset: number) {
	return github.trait("github", `the search budget is spent until ${clock(reset)}`, ({ state }) => {
		state.searchBudget = { limit: 30, remaining: 0, reset };
	});
}

export const pullMissing = pullAnswers("with 404 Not Found", { body: { message: "Not Found" }, status: HttpStatus.fromLiteral("NotFound") });

export const tokenRejected = pullAnswers("with 401 Bad credentials", {
	body: { message: "Bad credentials" },
	status: HttpStatus.fromLiteral("Unauthorized"),
});

export const pullBreaksSchema = pullAnswers('with a number written as "one"', { body: { number: "one", title: "Pull request 1" } });

export const pullNotAccessible = pullAnswers(
	'with 403 "Resource not accessible by integration" and a documentation link that mentions a rate limit',
	{
		body: { "documentation_url": "https://docs.github.com/rest#rate limit", message: "Resource not accessible by integration" },
		status: HttpStatus.fromLiteral("Forbidden"),
	},
);

export const connectionResetsMidBody = github.trait(
	"github",
	"GitHub resets the connection after the first body chunk of pull request 1",
	function* ({ server }) {
		yield* server.scriptFault("pull", { kind: "reset" });
	},
);

export const connectionDrops = github.trait("github", "GitHub drops every connection for pull request 1", function* ({ server }) {
	yield* server.scriptFault("pull", { kind: "drop" }, { repeat: true });
});
