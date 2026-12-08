import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostBodyLimit, mount, noHostBodyLimit } from "#test/better-auth/mount.ts";

mount.it(
	"the host's 64-byte body limit answers a 65-byte auth POST with 413 before it reaches Better Auth",
	[hostBodyLimit(64)],
	function* ({ postsBytes, providerReached }) {
		const answer = yield* postsBytes(65);

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "payload too large"],
			["Better Auth", () => providerReached(), "not reached"],
		]);
	},
);

mount.it(
	"the host's 64-byte body limit lets a 64-byte auth POST reach Better Auth",
	[hostBodyLimit(64)],
	function* ({ postsBytes, providerReached }) {
		const answer = yield* postsBytes(64);

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "accepted"],
			["Better Auth", () => providerReached(), "reached"],
		]);
	},
);

mount.it(
	"without a host body limit, a 1-byte auth POST is answered 413 before it reaches Better Auth",
	[noHostBodyLimit],
	function* ({ postsBytes, providerReached }) {
		const answer = yield* postsBytes(1);

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "payload too large"],
			["Better Auth", () => providerReached(), "not reached"],
		]);
	},
);
