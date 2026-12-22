import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { answersGzip, answersText, neverEnds, outsideApi } from "#test/outside-api/story.ts";

outsideApi.it(
	"an answer over the app's limit is refused by its announced length, by the bytes that arrive, or by its size after unpacking, and the app hangs up",
	[
		neverEnds("/foods/announced", 200, "{", "a length of 1 GB and one byte", { "content-length": "1000000000" }),
		neverEnds("/foods/arriving", 200, "x".repeat(5000), "5000 bytes"),
		answersGzip("/foods/packed", JSON.stringify({ name: "x".repeat(5000) }), "5000 bytes"),
	],
	function* ({ looksUp, requestIsGivenUp }) {
		yield* outcomes([
			["announced", () => looksUp("announced"), "body-too-large"],
			["its connection", () => requestIsGivenUp("/foods/announced"), "given up"],
			["arriving", () => looksUp("arriving"), "body-too-large"],
			["its connection", () => requestIsGivenUp("/foods/arriving"), "given up"],
			["packed", () => looksUp("packed"), "body-too-large"],
			["the next lookup", () => looksUp("oats"), { name: "oats" }],
		]);
	},
);

outsideApi.it(
	"a command hangs up on an answer that never ends",
	[neverEnds("/promote", 200, "Promoting", "its first word")],
	function* ({ commands, requestIsGivenUp }) {
		yield* outcomes([
			["command", () => commands("/promote"), "accepted"],
			["its connection", () => requestIsGivenUp("/promote"), "given up"],
		]);
	},
);

outsideApi.it(
	"an integration that reads a page itself gets its text or bytes up to its limit, and an answer without a body as empty",
	[answersText("/recipe", 200, "Crème", "the word Crème, 6 bytes"), answersText("/deleted", 204, "", "nothing")],
	function* ({ reads }) {
		yield* outcomes([
			["text", () => reads("text", "/recipe", 6), "Crème"],
			["bytes", () => reads("bytes", "/recipe", 6), new TextEncoder().encode("Crème")],
			["over the limit", () => reads("text", "/recipe", 5), "over 5 bytes"],
			["no body as text", () => reads("text", "/deleted", 5), ""],
			["no body as bytes", () => reads("bytes", "/deleted", 5), new Uint8Array()],
			["no body as JSON", () => reads("json", "/deleted", 5), "not the promised JSON"],
		]);
	},
);
