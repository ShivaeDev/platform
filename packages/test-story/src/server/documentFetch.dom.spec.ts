import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { fetchScreen } from "#test/fetchScreen.tsx";

fetchScreen.it(
	"settling waits for each document fetch to answer or be cancelled",
	[],
	function* ({ cancel, load, release, requests, startsSettling, text }) {
		yield* load("first");
		expect(yield* requests()).toBe("requests pending");
		yield* load("second");
		const settling = yield* startsSettling();

		yield* cancel();

		yield* outcomes([
			["the document's requests", () => requests(), "requests pending"],
			["settling", () => settling.state(), "waiting"],
		]);

		yield* release("second");
		yield* settling.finish;

		expect(yield* text()).toBe("second");
	},
);
