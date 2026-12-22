import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { echoesUpTo, requestBody } from "#test/request-body/story.ts";

requestBody.it(
	"a route gets a body within its limit byte for byte, and a larger one is refused with 413, before it is sent when its length is announced",
	[echoesUpTo(8)],
	function* ({ announces, posts }) {
		const notUtf8 = Buffer.from([255, 254, 0, 1, 2, 3, 4, 5]);

		yield* outcomes([
			["within the limit", () => posts(notUtf8), notUtf8],
			["over the limit", () => posts(Buffer.alloc(4), Buffer.alloc(5)), "HTTP 413: Request bodies are limited to 8 bytes"],
			["announced over the limit", () => announces(9), "HTTP 413: Request bodies are limited to 8 bytes"],
		]);
	},
);

requestBody.it("a route that sets no limit refuses every body before it is sent", [], function* ({ announces, posts }) {
	yield* outcomes([
		["announced", () => announces(9), "HTTP 413: Request bodies are limited to 0 bytes"],
		["not announced", () => posts(Buffer.alloc(9)), "HTTP 413: Request bodies are limited to 0 bytes"],
	]);
});
