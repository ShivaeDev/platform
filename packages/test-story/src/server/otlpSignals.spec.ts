import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt } from "#test/attempt.ts";
import { otlpApp } from "#test/otlpApp.ts";

const app = otlpApp(false);

app.it(
	"a wait for a span ends when the span arrives, or at once when it is already there",
	[],
	function* ({ finished, shutsDown, startsWaitingForSpan, tracesWork, waitsForSpan }) {
		yield* startsWaitingForSpan("child");

		yield* tracesWork();
		yield* shutsDown();

		yield* outcomes([
			["the wait that was open", () => finished("child"), "child"],
			["a wait after the span", () => waitsForSpan("child"), { kind: 3, name: "child" }],
		]);
	},
);

app.it(
	"a wait for a span that never arrives names it and shows the last span",
	[],
	function* ({ shutsDown, tracesFailure, tracesWork, waitsForSpan }) {
		yield* tracesWork();
		yield* tracesFailure();
		yield* shutsDown();

		const result = yield* attempt(waitsForSpan("missing", "30 millis"));

		expect(result).toContain('Signal "exported missing span" never arrived: the live-time deadline expired.\nLast value seen:');
		expect(result).toContain('"name":"failed"');
	},
);
