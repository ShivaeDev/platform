import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { initializationFails, initializationWaits, serviceStory } from "#test/serviceStory.ts";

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

serviceStory.it("an initializer that fails fails the build and releases its resource", [initializationFails()], function* ({ build, released }) {
	yield* outcomes([
		["the build", () => build(), "Fail: initialization failure"],
		["released", () => released(), ["the initializer's resource"]],
	]);
});

serviceStory.it("an interrupted build releases the initializer's resource", [initializationWaits()], function* ({ interruptBuild, released }) {
	yield* outcomes([
		["the build", () => interruptBuild(), "interrupted"],
		["released", () => released(), ["the initializer's resource"]],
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

serviceStory.it("an interrupted call releases what it holds, and the service lives on", [], function* ({ call, interruptCall, released }) {
	yield* outcomes([
		["the interrupted call", () => interruptCall(), "interrupted"],
		["released", () => released(), ["the call's resource"]],
		["the next call", () => call("count"), 1],
	]);
});

serviceStory.it("a generic method runs an effect that reads a service of its caller", [], function* ({ wrapNumber }) {
	expect(yield* wrapNumber(42)).toStrictEqual({ greeting: "from the Layer", value: 42 });
});
