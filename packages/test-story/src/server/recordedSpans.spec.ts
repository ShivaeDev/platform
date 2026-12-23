import { outcomes } from "#server/outcomes.ts";
import { recordedSpans } from "#test/recordedSpans.ts";

recordedSpans.it(
	"reads back every attribute value, and leaves out a span after its scope closes",
	[],
	function* ({ attributeValues, names, recorderScopeCloses, traces, tracesWithAttribute }) {
		yield* tracesWithAttribute("send email", "email.template", "welcome");
		yield* recorderScopeCloses();
		yield* traces("after the story");

		yield* outcomes([
			["names", () => names(), ["send email"]],
			["attribute values", () => attributeValues(), ["welcome"]],
		]);
	},
);
