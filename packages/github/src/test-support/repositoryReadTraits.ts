import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { github } from "#test/github.ts";
import { fixtureCommit, repositoryFixtures } from "#test/repositoryFixtures.ts";

export const dailyRepositoryReads = github.trait(
	"github",
	"GitHub has an open issue and one closed as not planned, a merged and a draft pull request, a renamed file, a commit, a recursive tree and Alice's access",
	({ readReplies }) => {
		for (const [path, body] of repositoryFixtures) {
			readReplies.set(path, { body });
		}
		const firstFiles = readReplies.get("/repos/acme/widgets/pulls/3/files?per_page=100");
		readReplies.set("/repos/acme/widgets/pulls/3/files?per_page=100", {
			...firstFiles,
			headers: { Link: '</repos/acme/widgets/pulls/3/files?per_page=100&page=2>; rel="next"' },
		});
	},
);

export function githubAnswers(path: string, reply: FakeHttpReply) {
	return github.trait("github", `GitHub answers ${path} with the supplied representation`, ({ readReplies }) => {
		readReplies.set(path, reply);
	});
}

export function githubAnswersRepositoryFixture(path: string, change: string, changed: (answer: Record<string, unknown>) => unknown) {
	return github.trait("github", `GitHub answers ${path} with its daily fixture changed to ${change}`, ({ readReplies }) => {
		const answer = repositoryFixtures.get(path);
		if (typeof answer !== "object" || answer === null) {
			throw new Error(`no daily repository fixture answers ${path}`);
		}
		readReplies.set(path, { body: changed({ ...answer }) });
	});
}

const COMPARE = "/repos/acme/widgets/compare/main...feature%2Fwidgets";

export function comparedCommitShaOf(length: number) {
	return githubAnswersRepositoryFixture(COMPARE, `a commit whose sha is ${length} characters`, (answer) => ({
		...answer,
		commits: [{ ...fixtureCommit, sha: "f".repeat(length) }],
	}));
}

// The email keeps a real address shape while reaching the requested length.
export function comparedCommitAuthoredBy(length: number) {
	const author = { date: "2026-10-11T12:00:00Z", email: `${"e".repeat(length - 12)}@example.org`, name: "n".repeat(length) };
	return githubAnswersRepositoryFixture(COMPARE, `a commit author whose name and email are ${length} characters`, (answer) => ({
		...answer,
		commits: [{ ...fixtureCommit, commit: { ...fixtureCommit.commit, author } }],
	}));
}
