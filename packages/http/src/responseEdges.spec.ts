import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { compressedBody, noContent } from "#test/http-client/bodies.ts";
import { httpClient, usingClient } from "#test/http-client/story.ts";

for (const [answer, method, traits] of [
	["an HTTP 204 answer", "GET", [noContent(204)]],
	["an HTTP 205 answer", "GET", [noContent(205)]],
	["an HTTP 304 answer naming a 1000-byte length", "GET", [noContent(304)]],
	["the answer to a HEAD request", "HEAD", []],
] as const) {
	httpClient.it(`${answer} reads as empty`, [usingClient("fetch"), ...traits], function* ({ readBody }) {
		yield* outcomes([
			["bytes", () => readBody("bytes", 10, method), new Uint8Array()],
			["text", () => readBody("text", 10, method), ""],
			["JSON", () => readBody("json", 10, method), "Schema mismatch"],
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
