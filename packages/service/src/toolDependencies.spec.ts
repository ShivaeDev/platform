import { expect } from "@effect/vitest";
import { serviceStory } from "#test/serviceStory.ts";

serviceStory.it(
	"a tool that provides the service's Layer in its handler declares the service's requirement tuple and answers with the request's greeting",
	[],
	function* ({ callGreetingTool }) {
		const answers = yield* callGreetingTool("hello from the request");

		expect(answers).toStrictEqual(["hello from the request"]);
	},
);
