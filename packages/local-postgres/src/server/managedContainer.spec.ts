import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { managedContainer } from "#test/managedContainer.ts";

managedContainer.it(
	"setup creates a container that allows 500 connections and only this machine reaches, and a second setup leaves it and its rows alone",
	[],
	function* ({ connectionLimit, dataMount, publishedAddress, rows, saves, setUp, startedAt }) {
		yield* setUp();
		yield* saves("a note");
		const started = yield* startedAt();

		yield* setUp();

		yield* outcomes([
			["connection limit", () => connectionLimit(), "500"],
			["data", () => dataMount(), "volume development-postgres at /var/lib/postgresql"],
			["published on", () => publishedAddress(), "127.0.0.1"],
			["running since", () => startedAt(), started],
			["rows", () => rows(), "a note"],
		]);
	},
	60_000,
);
