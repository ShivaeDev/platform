import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { managedContainer } from "#test/managedContainer.ts";

managedContainer.it(
	"setup creates a container that only this machine reaches, later raises its low connection limit without losing it or its rows, and then leaves it alone",
	[],
	function* ({ connectionLimit, dataMount, identity, limitConnections, publishedAddress, rows, saves, setUp, startedAt }) {
		yield* setUp();

		yield* outcomes([
			["connection limit", () => connectionLimit(), "500"],
			["data", () => dataMount(), "volume development-postgres at /var/lib/postgresql"],
			["published on", () => publishedAddress(), "127.0.0.1"],
		]);

		yield* saves("a note");
		yield* limitConnections(100);
		const container = yield* identity();
		expect(yield* connectionLimit()).toBe("100");

		yield* setUp();

		yield* outcomes([
			["connection limit", () => connectionLimit(), "500"],
			["container", () => identity(), container],
			["rows", () => rows(), "a note"],
		]);

		const started = yield* startedAt();

		yield* setUp();

		expect(yield* startedAt()).toBe(started);
	},
	60_000,
);
