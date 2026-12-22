import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { recordedSpans } from "#test/recordedSpans.ts";

recordedSpans.it(
	"records each span under its parents with its attributes, until its scope closes",
	[],
	function* ({ attributeValues, names, paths, recorderScopeCloses, traces, tracesWithAttribute }) {
		yield* traces("handle request", "load user");
		yield* tracesWithAttribute("send email", "email.template", "welcome");
		yield* recorderScopeCloses();
		yield* traces("after the story");

		yield* outcomes([
			["names", () => names(), ["handle request", "load user", "send email"]],
			["paths", () => paths(), ["handle request", "handle request > load user", "send email"]],
			["attribute values", () => attributeValues(), ["welcome"]],
		]);
	},
);

recordedSpans.it(
	"a wait for a span's end returns when that span ends",
	[],
	function* ({ slowWorkFinishes, startsSlowWork, waitForSpanEnd, waitOutcome, waitStatus }) {
		yield* startsSlowWork("slow work");
		yield* waitForSpanEnd("slow work");
		expect(yield* waitStatus()).toBe("still waiting");

		yield* slowWorkFinishes();

		expect(yield* waitOutcome()).toBe("returned");
	},
);
