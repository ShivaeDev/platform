import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { credentials } from "#test/fakeGitHub.ts";
import { github, neverFinishes } from "#test/github.ts";
import { appRefusedWithItsJwt, breaksNext, spent } from "#test/traits.ts";

const ONE = { number: 1, title: "Pull request 1" };
const PULL = "/repos/acme/widgets/pulls/1";
const body = JSON.stringify({ action: "completed" });

github.it(
	"a refused App, a dropped read, a limited search and a forged delivery are recorded without a token, key or webhook secret, and no failure, log or span event names the private query",
	[appRefusedWithItsJwt, breaksNext("pull", "drop"), spent("search", 120)],
	function* ({ read, readWithPrivateQuery, receive, search, secretsSeen, spanNames, warnings }) {
		yield* outcomes([
			["refused App", () => read(), "token exchange refused with HTTP 401: Bearer <redacted> <redacted>"],
			["dropped read", () => readWithPrivateQuery(), `transport failure at ${PULL}`],
			["limited search", () => search(), "rate limited on search until 00:02:00"],
			["forged delivery", () => receive({ body, signature: credentials.webhookSignature(Buffer.from("forged")) }), "signature rejected"],
			["warnings", () => warnings(), ["GitHub rate limited"]],
			["spans", () => spanNames(), expect.arrayContaining(["GitHub.installationToken", "GitHub.read", "GitHub.verifyWebhook"])],
			["secrets seen", () => secretsSeen(), []],
		]);
	},
);

github.it(
	"a call or a token exchange that GitHub drops or resets, or a call that it leaves unanswered for 30 seconds fails as transport, and the next one reads again",
	[breaksNext("token", "drop"), breaksNext("token", "reset")],
	function* ({ read, readWhile }) {
		const failed = `transport failure at ${PULL}`;
		yield* outcomes([
			["dropped token exchange", () => read(), "token exchange transport failed"],
			["reset token exchange", () => read(), "token exchange transport failed"],
			["dropped", () => readWhile("dropped"), failed],
			["reset", () => readWhile("reset"), failed],
			["silent", () => readWhile("silent"), failed],
			["next read", () => read(), ONE],
		]);
	},
);

github.it(
	"an answer that GitHub starts and does not finish within 30 seconds fails as transport and is let go",
	[],
	function* ({ connectionReleased, readUnfinished }) {
		yield* outcomes([
			["read", () => readUnfinished(), `transport failure at ${PULL}`],
			["connection", () => connectionReleased(PULL), "released"],
		]);
	},
);

github.it("a refusal that GitHub never finishes is let go", [neverFinishes("pull", 404)], function* ({ connectionReleased, read }) {
	yield* outcomes([
		["read", () => read(), "not found"],
		["connection", () => connectionReleased(PULL), "released"],
	]);
});

github.it(
	"a refused token's unfinished answer is let go before the client asks for a new one",
	[],
	function* ({ connectionReleased, read, renewSlowly }) {
		yield* read();

		const { answer, finish } = yield* renewSlowly();
		yield* outcomes([["connection", () => connectionReleased(PULL), "released"]]);

		yield* finish;
		yield* outcomes([["read", () => answer, ONE]]);
	},
);

github.it("a refused App lets go of the refusal that GitHub never finishes", [neverFinishes("token", 401)], function* ({ connectionReleased, read }) {
	yield* outcomes([
		["read", () => read(), "token exchange refused with HTTP 401"],
		["connection", () => connectionReleased("/app/installations/7/access_tokens"), "released"],
	]);
});
