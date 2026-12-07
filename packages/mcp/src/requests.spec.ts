import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { requestsStory } from "#test/requests/story.ts";

requestsStory.it(
	"overlapping alice and bob calls retain their own Identity and SessionUser before and after waiting",
	[],
	function* ({ startCaller, resumeCallers, callerAnswer }) {
		yield* startCaller("alice");
		yield* startCaller("bob");

		yield* resumeCallers();

		for (const name of ["alice", "bob"] as const) {
			const caller = { identity: name, user: { email: `${name}@mcp.test`, emailVerified: true, id: name, name, role: "user" } };
			expect(yield* callerAnswer(name)).toStrictEqual({ after: caller, before: caller });
		}
	},
);

requestsStory.it(
	"aborting a tool call closes its open file and a later call reads the resource",
	[],
	function* ({ startResourceCall, abortResourceCall, resourceState, resourceReleased, readResource }) {
		yield* startResourceCall();
		expect(yield* resourceState()).toBe("open");

		yield* abortResourceCall();
		yield* resourceReleased();

		yield* outcomes([
			["aborted call closes its file", () => resourceState(), "closed"],
			["later call reads the resource", () => readResource(), "resource contents"],
		]);
	},
);

requestsStory.it("two servers on one host discover and dispatch only their own tools", [], function* ({ toolsOn, callOn }) {
	yield* outcomes([
		["first server discovery", () => toolsOn("first"), ["whoami", "caller", "readResource", "firstOnly"]],
		["second server discovery", () => toolsOn("second"), ["secondOnly"]],
		["first server dispatch", () => callOn("first", "firstOnly"), "first server"],
		["second server dispatch", () => callOn("second", "secondOnly"), "second server"],
		["first server refuses second tool", () => callOn("first", "secondOnly"), { refused: "tool not found", tool: "secondOnly" }],
		["second server refuses first tool", () => callOn("second", "firstOnly"), { refused: "tool not found", tool: "firstOnly" }],
	]);
});

requestsStory.it("a custom SessionPolicy authenticates alice at the core MCP routes", [], function* ({ callOn }) {
	const answer = yield* callOn("first", "whoami");

	expect(answer).toBe("alice");
});

requestsStory.it(
	"alice's and bob's calls reuse the toolkit Layer the endpoint built when it started",
	[],
	function* ({ callOn, startCaller, resumeCallers, callerAnswer, builds }) {
		yield* callOn("first", "whoami");
		yield* startCaller("bob");
		yield* resumeCallers();
		yield* callerAnswer("bob");

		expect(yield* builds()).toBe("built once");
	},
);

requestsStory.it(
	"an endpoint whose two audiences register the same tool, prompt, resource or resource template refuses to start and names both audiences",
	[],
	function* ({ endpointStartFor }) {
		yield* outcomes(
			(
				[
					["tool", "search"],
					["prompt", "summary"],
					["resource", "story://handbook"],
					["resource template", "story://notes/{param0}"],
				] as const
			).map(([registration, name]) => [
				`duplicate ${registration}`,
				() => endpointStartFor(registration),
				`MCP ${registration} ${name} is registered by both audience 1 (every signed-in caller) and audience 2 (admin.tools any); give it a name unique across the endpoint's audiences`,
			]),
		);
	},
);

requestsStory.it("one mcpRoutes value built into two hosts starts both and each lists its tool", [], function* ({ reusedRoutesTools }) {
	expect(yield* reusedRoutesTools()).toStrictEqual([["search"], ["search"]]);
});

requestsStory.it(
	"a confirmation continues as whoever sends it, so bob replaying alice's request state deletes as bob",
	[],
	function* ({ asksToDelete, confirmsWithStateOf }) {
		expect(yield* asksToDelete("alice", "note-1")).toBe("Delete note-1?");

		yield* outcomes([
			["alice confirms her own request", () => confirmsWithStateOf("alice", "alice"), "alice deleted note-1"],
			["bob replays alice's request state", () => confirmsWithStateOf("bob", "alice"), "bob deleted note-1"],
		]);
	},
);

requestsStory.it(
	"a struct success advertises an output schema that alice's client decodes, while a plain string success answers text the schema cannot read",
	[],
	function* ({ greetingAnswer }) {
		yield* outcomes([
			["struct success", () => greetingAnswer("greeting"), { advertises: "an output schema", answer: "hello" }],
			[
				"plain string success",
				() => greetingAnswer("plainGreeting"),
				{ advertises: "no output schema", answer: "MCP structured result validation failed" },
			],
		]);
	},
);
