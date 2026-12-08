import { expect } from "vitest";
import { trim } from "#test-support/trim.ts";

trim.it("the default shell checks every 30 seconds and trims every file above 250 MiB or after 15 minutes", [], function* ({ checkMemory }) {
	const result = yield* checkMemory([
		{ memoryBytes: 262_144_000, timeSeconds: 30 },
		{ memoryBytes: 262_144_001, timeSeconds: 60 },
		{ memoryBytes: 100, timeSeconds: 959 },
		{ memoryBytes: 100, timeSeconds: 960 },
	]);

	expect(result.calls).toStrictEqual([
		"2:iflag=nocache count=0 status=none if=index",
		"2:iflag=nocache count=0 status=none if=table with spaces",
		"4:iflag=nocache count=0 status=none if=index",
		"4:iflag=nocache count=0 status=none if=table with spaces",
	]);
	expect(result.intervals).toStrictEqual([30, 30, 30, 30]);
});

trim.it("the shell starts Railway's tini, wrapper and Postgres command with their original arguments", [], function* ({ checkMemory }) {
	const result = yield* checkMemory([{ memoryBytes: 100, timeSeconds: 30 }]);

	expect(result.startup).toStrictEqual(["-g", "--", "/usr/local/bin/wrapper.sh", "postgres", "-p", "5432", "-c", "listen_addresses=*"]);
});
