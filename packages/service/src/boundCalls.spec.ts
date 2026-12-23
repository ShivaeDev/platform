import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { serviceStory } from "#test/serviceStory.ts";

serviceStory.it("a method uses the greeting its Layer was built with, even when its caller provides another", [], function* ({ greetFrom }) {
	expect(yield* greetFrom("from the caller")).toBe("from the Layer");
});

serviceStory.it("every call shares the state of one initializer run, also after a failure and a defect", [], function* ({ call, initializerRuns }) {
	yield* outcomes([
		["a call", () => call("count"), 1],
		["a call that fails", () => call("fail"), "Fail: method failure"],
		["a call that dies", () => call("crash"), "Die: method defect"],
		["the next call", () => call("count"), 4],
		["initializer runs", () => initializerRuns(), 1],
	]);
});

serviceStory.it(
	"a resource a call opens ends with its caller's scope, and the initializer's ends with the Layer's",
	[],
	function* ({ closeCallerScope, closeLayer, openResource, released }) {
		yield* openResource();
		expect(yield* released()).toStrictEqual([]);

		yield* closeCallerScope();
		expect(yield* released()).toStrictEqual(["the call's resource"]);

		yield* closeLayer();
		expect(yield* released()).toStrictEqual(["the call's resource", "the initializer's resource"]);
	},
);

serviceStory.it("a generic method runs an effect that reads a service of its caller", [], function* ({ wrapNumber }) {
	expect(yield* wrapNumber(42)).toStrictEqual({ greeting: "from the Layer", value: 42 });
});
