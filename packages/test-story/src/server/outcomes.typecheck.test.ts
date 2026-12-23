import { Context, Data, Effect } from "effect";
import { expect, expectTypeOf, it } from "vitest";
import { atMost } from "#server/outcomeMatchers.ts";
import { outcomes } from "#server/outcomes.ts";

class Sessions extends Context.Service<Sessions, number>()("@shivaedev/test-story/types/Sessions") {}
class Requests extends Context.Service<Requests, string>()("@shivaedev/test-story/types/Requests") {}
class Unavailable extends Data.TaggedError("Unavailable") {}
class RequestDenied extends Data.TaggedError("RequestDenied") {}

it("checks each expected value against its own readout", () => {
	outcomes([
		["alice's next request", "ok", "ok"],
		["bob's sessions", 0, 0],
	]);
	outcomes([
		["alice's next request", "ok", "ok"],
		// @ts-expect-error A session count is a number, even beside a string readout.
		["bob's sessions", 0, "zero"],
	]);
	outcomes([
		// @ts-expect-error A nested session count is also a number.
		["bob's account", { sessions: 0 }, { sessions: "zero" }],
	]);
});

it("takes a value the story already holds", () => {
	const answer: string = "unauthorized";
	const requests = Effect.succeed(3);
	outcomes([
		["bob's answer", answer, "unauthorized"],
		["requests", () => requests, 3],
	]);
	outcomes([
		// @ts-expect-error An answer is text, not a count.
		["bob's answer", answer, 401],
	]);
	outcomes([
		["requests", () => 3, 3],
		// @ts-expect-error A count is a number, also when its readout returns it at once.
		["requests", () => 3, "three"],
	]);
});

it("accepts native Vitest asymmetric matchers", () => {
	outcomes([
		["alice's account", { sessions: 1 }, { sessions: expect.any(Number) }],
		["bob's account", { name: "Bob", sessions: 0 }, expect.objectContaining({ sessions: 0 })],
	]);
});

it("accepts nested partial values and numeric bounds while rejecting wrong nested types", () => {
	outcomes([
		["account", { account: { name: "Bob", sessions: 1 }, status: "ready" }, { account: { sessions: atMost(1) } }],
		["sessions", 1, atMost(1)],
	]);
	outcomes([
		// @ts-expect-error Nested partial session counts still require numbers.
		["account", { account: { name: "Bob", sessions: 1 } }, { account: { sessions: "one" } }],
	]);
	outcomes([
		// @ts-expect-error Numeric bounds cannot match a string readout.
		["name", "Bob", atMost(1)],
	]);
});

it("asks for what every readout needs, and cannot fail, because a readout that fails is a wrong row", () => {
	const result = outcomes([
		[
			"alice's next request",
			() => Requests.pipe(Effect.flatMap((status) => (status === "denied" ? Effect.fail(new RequestDenied()) : Effect.succeed(status)))),
			"ok",
		],
		["bob's sessions", () => Sessions.pipe(Effect.flatMap((count) => (count < 0 ? Effect.fail(new Unavailable()) : Effect.succeed(count)))), 0],
	]);
	expectTypeOf(result).toEqualTypeOf<Effect.Effect<void, never, Sessions | Requests>>();
});
