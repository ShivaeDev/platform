import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { afterTracingApp } from "#test/afterTracingApp.ts";
import { storyRunner } from "#test/storyRunner.ts";
import { ready, tracingApp } from "#test/tracingApp.ts";

tracingApp.it(
	"each request starts its own trace or continues the caller's, and the kit's work stays under the story's span",
	[ready],
	function* ({ sendsRequest, serverSpans, spansNamed, takesOneStep }) {
		yield* sendsRequest();
		yield* sendsRequest({ traceparent: "00-1234567890abcdef1234567890abcdef-1234567890abcdef-01" });
		yield* takesOneStep();

		yield* outcomes([
			[
				"requests",
				() => serverSpans(),
				["a root span, ended", "under external span 1234567890abcdef in trace 1234567890abcdef1234567890abcdef, ended"],
			],
			["the work of a request", () => spansNamed("request work"), ['under "GET", ended', 'under "GET", ended']],
			["an engine step", () => spansNamed("story step"), ['under "story", ended']],
			["a trait", () => spansNamed("story trait"), ['under "story", ended']],
		]);
	},
);

afterTracingApp.it(
	"a host that starts in a create or after hook does not work under the story's span, and a verb does",
	[],
	function* ({ sendsRequest, serverSpans, spansNamed }) {
		yield* sendsRequest();
		yield* sendsRequest();

		yield* outcomes([
			["requests", () => serverSpans(), ["a root span, ended", "a root span, ended"]],
			["the create hook", () => spansNamed("engine startup"), ["a root span, ended"]],
			["the after hook that starts the host", () => spansNamed("host startup"), ["a root span, ended"]],
			["an after hook that returns an Effect", () => spansNamed("host ready"), ["a root span, ended"]],
			["the end of that hook", () => spansNamed("ready ensuring"), ["a root span, ended"]],
			["the verb", () => spansNamed("request verb"), ['under "story", ended', 'under "story", ended']],
		]);
	},
);

storyRunner.it("the finalizers of a story's hooks run outside its span", [], function* ({ lifetime, run }) {
	yield* run("tracingStories");

	expect(yield* lifetime()).toStrictEqual([
		"engine finalizer: a root span, ended",
		"deployment finalizer: a root span, ended",
		"ready finalizer: a root span, ended",
		"host teardown: a root span, ended",
	]);
});
