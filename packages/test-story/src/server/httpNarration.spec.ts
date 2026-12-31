import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt } from "#test/attempt.ts";
import { fakeHttpApp } from "#test/fakeHttpApp.ts";

fakeHttpApp.it(
	"tells how a request was held and failed, without its headers, credentials or bodies",
	[],
	function* ({ answer, hold, scriptFault, sends, story }) {
		yield* scriptFault("comment", { kind: "status", reply: { body: { error: "private reply" }, status: HttpStatus.fromLiteral("BadGateway") } });
		const held = yield* hold("comment", { params: { number: "7" } });
		yield* sends("alice", "/pulls/7/comments?draft=true", { body: "private comment", method: "POST" });
		yield* held.waiting;

		yield* held.release;

		expect(yield* answer("alice")).toBe('HTTP 502 {"error":"private reply"}');
		expect(story.lines).toStrictEqual([
			"fake HTTP comment will fault status once",
			'fake HTTP comment matching {"number":"7"} held',
			"alice sends POST /pulls/7/comments?draft=true",
			"fake HTTP received POST /pulls/7/comments?draft=true",
			'fake HTTP comment matching {"number":"7"} has a waiting request',
			'fake HTTP comment matching {"number":"7"} released',
			'answer "alice"',
			"fake HTTP answered POST /pulls/7/comments?draft=true with 502",
		]);
	},
);

fakeHttpApp.it(
	"a handler that throws fails the story's cleanup with the value it threw, even when the application survives the lost connection",
	[],
	function* ({ asks, closesService }) {
		expect(yield* asks("/broken")).toBe("connection lost");

		expect(yield* closesService()).toBe(
			[
				'died: fake HTTP could not answer GET /broken: the fixture is missing {"fixture":"pull 7"}',
				"help: Fix the fake's handler. To simulate an HTTP failure, return a reply with an error status.",
			].join("\n"),
		);
	},
);

fakeHttpApp.it("explains a mistake in the kit and how to fix it", [], function* ({ hold, opensServiceAt, scriptFault }) {
	yield* hold("pull");

	yield* outcomes([
		[
			"a route the service does not have",
			() => attempt(scriptFault("pulls", { kind: "drop" })),
			'died: Unknown fake HTTP route "pulls".\nhelp: Use a name from fakeHttpService\'s routes when scripting a reply or hold.',
		],
		[
			"a second hold on a route",
			() => attempt(hold("pull")),
			'died: Fake HTTP route "pull" already has a hold.\nhelp: Release its current hold before scripting another.',
		],
		[
			"a rest parameter in the middle of a path",
			() => opensServiceAt("/tree/:path*/blame"),
			'died: Fake HTTP route "tree" has rest parameter ":path*" before the last segment of "/tree/:path*/blame".\nhelp: Move the rest parameter to the end of the path, or use a plain ":name" for one segment.',
		],
	]);
});
