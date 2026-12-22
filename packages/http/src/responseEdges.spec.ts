import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { compressedBody, noContent } from "#test/http-client/bodies.ts";
import { httpClient, usingClient } from "#test/http-client/story.ts";

for (const status of [204, 205] as const) {
	httpClient.it(`an HTTP ${status} answer reads as empty`, [usingClient("fetch"), noContent(status)], function* ({ readBody }) {
		yield* outcomes([
			["bytes", () => readBody("bytes", 10), new Uint8Array()],
			["text", () => readBody("text", 10), ""],
			["JSON", () => readBody("json", 10), "Schema mismatch"],
		]);
	});
}

httpClient.it(
	"a gzip answer larger than the limit reads when its unpacked text fits",
	[usingClient("fetch"), compressedBody("paper")],
	function* ({ readBody }) {
		expect(yield* readBody("text", 5)).toBe("paper");
	},
);

httpClient.it(
	"a gzip answer smaller than the limit fails when its unpacked text is over it",
	[usingClient("fetch"), compressedBody("x".repeat(128))],
	function* ({ readBody }) {
		expect(yield* readBody("text", 64)).toBe("body over 64 bytes");
	},
);
