import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { reads } from "#test/github.ts";
import { githubAnswers, openPr, watching } from "#test/traits.ts";
import { watch } from "#test/watch.ts";

watch.it(
	"a poll gives its caller the failure that GitHub's answer stands for",
	[
		openPr(1),
		watching(1),
		githubAnswers(reads.detail(1), {
			description: "a locked conversation",
			reply: { body: { message: "Conversation is locked" }, status: HttpStatus.fromLiteral("Forbidden") },
		}),
	],
	function* ({ failureKind, poll }) {
		yield* poll();

		expect(yield* failureKind()).toBe("GitHubConversationLocked");
	},
);

watch.it(
	"the CLI program reports GitHub's permission failure tag in its health output",
	[
		openPr(1),
		watching(1),
		githubAnswers(reads.detail(1), {
			description: "an integration refusal",
			reply: { body: { message: "Resource not accessible by integration" }, status: HttpStatus.fromLiteral("Forbidden") },
		}),
	],
	function* ({ errorKinds, runOnce }) {
		yield* runOnce();

		expect(yield* errorKinds()).toStrictEqual(["GitHubPermissionDenied"]);
	},
);
