import { expect } from "vitest";
import { commands, connected, showingValue } from "#test/commands/story.ts";

commands.it(
	"a dropped socket turns the client's connection status to reconnecting once its live query has reconnected for 300 milliseconds",
	[connected(), showingValue()],
	function* ({ drop, pass, status, untilStatusDebounceStarts }) {
		expect(yield* status()).toBe("live");

		yield* drop();
		yield* untilStatusDebounceStarts();
		yield* pass(299);

		expect(yield* status()).toBe("live");

		yield* pass(1);

		expect(yield* status()).toBe("reconnecting");
	},
);
