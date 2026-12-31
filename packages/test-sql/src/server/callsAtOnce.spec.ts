import { expect } from "vitest";
import { orders } from "#test/orders.ts";

orders.it("a place that is checked and taken in one statement goes to one of three in every order", [], function* ({ claimAtOnce }) {
	expect(yield* claimAtOnce(["alice", "bob", "charlie"], "asks PostgreSQL whether it is free as it takes it")).toStrictEqual([
		{ answers: ["has it", "full", "full"], ending: "alice" },
		{ answers: ["full", "has it", "full"], ending: "bob" },
		{ answers: ["full", "full", "has it"], ending: "charlie" },
	]);
});

orders.it("a place that is checked before it is taken fails the story, which shows how two people got it", [], function* ({ claimAtOnce }) {
	expect(
		yield* claimAtOnce(["alice", "bob"], "looks whether it is free and then takes it"),
	).toBe(`failed with Calls that ran at once ended as they never do one after the other.
at once: {"answers":["has it","has it"],"ending":"alice"}
one after the other: {"answers":["has it","full"],"ending":"alice"}
one after the other: {"answers":["full","has it"],"ending":"bob"}
This order of their statements led there:
  call 1: select value from items where id = 1
  call 2: select value from items where id = 1
  call 2: update items set value = $1 where id = 1
  call 1: update items set value = $1 where id = 1`);
});

orders.it("two calls that wait for each other's lock fail the story once PostgreSQL has refused one of them", [], function* ({ lockTwoItems }) {
	expect(yield* lockTwoItems()).toContain('at once: {"answers":["has both","SqlError"],"ending":"seed"}');
});
