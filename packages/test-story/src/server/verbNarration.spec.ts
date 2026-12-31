import { Deferred, Effect, Fiber } from "effect";
import { expect } from "vitest";
import { newsroom } from "#test/newsroom.ts";

newsroom.it("a verb's call is told by its name and its arguments, and a readout's is not", [], function* ({ alice, draft, headlines, story }) {
	yield* alice.publishes("Rain", { page: 1, pictures: ["a", "b"] }, () => "ignored");

	expect(headlines()).toStrictEqual(["Rain"]);
	expect(draft().words).toBe(3);
	expect(story.lines).toStrictEqual(['alice publishes "Rain", {"page":1,"pictures":["a","b"]}']);
});

newsroom.it("a verb that tells its own line has only that line, even while another verb is still waiting", [], function* ({ alice, story }) {
	const paper = yield* Deferred.make<void>();
	const waiting = yield* Effect.forkChild(alice.waits(paper));

	alice.shouts("Stop");
	yield* alice.phones("the harbour");
	yield* Deferred.succeed(paper, undefined);
	yield* Fiber.join(waiting);

	expect(story.lines).toStrictEqual(["alice waits", "everyone hears Stop", "the phone rings at the harbour"]);
});

newsroom.it("a long argument is cut, and a condition that is read before every step tells nothing", [], function* ({ alice, counted, story }) {
	yield* alice.publishes(
		"x".repeat(1000),
		Array.from({ length: 1000 }, (_, index) => index),
	);
	yield* story.runUntil(function* () {
		return (yield* counted()) === 3;
	});

	expect(story.lines).toStrictEqual([`alice publishes "${"x".repeat(80)}…", [0,1,2,3,4,"… 995 more"]`, "a story comes in", "a story comes in"]);
});
