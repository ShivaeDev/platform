import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostBodyLimit, mount } from "#test/better-auth/mount.ts";

const MEBIBYTE = 1024 * 1024;

mount.it(
	"without a host body limit, an auth POST one byte over 1 MiB is answered 413 before it reaches Better Auth",
	[],
	function* ({ postsBytes, providerReached }) {
		const answer = yield* postsBytes(MEBIBYTE + 1);

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "payload too large"],
			["Better Auth", () => providerReached(), "not reached"],
		]);
	},
);

mount.it("without a host body limit, an auth POST of exactly 1 MiB reaches Better Auth", [], function* ({ postsBytes, providerReached }) {
	const answer = yield* postsBytes(MEBIBYTE);

	yield* outcomes([
		["answer", () => Effect.succeed(answer), "accepted"],
		["Better Auth", () => providerReached(), "reached"],
	]);
});

mount.it("without a host body limit, alice's sign-up is accepted", [], function* ({ signUp }) {
	expect(yield* signUp("http://localhost:5173")).toBe("accepted");
});

mount.it(
	"the host's own 64-byte body limit answers a 65-byte auth POST with 413 before it reaches Better Auth",
	[hostBodyLimit(64)],
	function* ({ postsBytes, providerReached }) {
		const answer = yield* postsBytes(65);

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "payload too large"],
			["Better Auth", () => providerReached(), "not reached"],
		]);
	},
);
