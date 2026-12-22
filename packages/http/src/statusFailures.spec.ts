import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { answers, answersText, neverEnds, outsideApi } from "#test/outside-api/story.ts";

const REFUSALS = [
	[401, "RemoteUnauthorized"],
	[403, "RemoteForbidden"],
	[404, "RemoteNotFound"],
	[410, "RemoteGone"],
	[429, "RemoteRateLimited"],
	[500, "RemoteHttpError"],
	[503, "RemoteHttpError"],
] as const;

outsideApi.it(
	"each kind of refusal has its own error, which names the call without its private query",
	REFUSALS.map(([status]) => answers(`/pages/${status}`, status, { error: "no" })),
	function* ({ messageOf, seenIn }) {
		yield* outcomes(
			REFUSALS.map(([status, error]) => [
				`HTTP ${status}`,
				() => messageOf(`/pages/${status}?key=private`),
				`${error}: HTTP ${status}: GET api/pages/${status}: {"error":"no"}`,
			]),
		);
		expect(yield* seenIn("private")).toStrictEqual([]);
	},
);

outsideApi.it(
	"an explanation that is long, binary, broken off or never ends still leaves the refusal, with as much of it as can be read",
	[
		neverEnds("/long", 400, "no ".repeat(1000), "3000 bytes"),
		answersText("/binary", 400, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00]), "an image"),
		answersText("/broken", 400, '{"error":', "the start of an explanation before the connection breaks", {
			connection: "close",
			"content-length": "1000",
		}),
		neverEnds("/endless", 400, '{"error":', "the start of an explanation"),
	],
	function* ({ messageOf, messageOfEndless }) {
		const endless = yield* messageOfEndless("/endless");

		yield* outcomes([
			["long", () => messageOf("/long"), `RemoteHttpError: HTTP 400: GET api/long: ${"no ".repeat(682).trim()}…`],
			["binary", () => messageOf("/binary"), "RemoteHttpError: HTTP 400: GET api/binary"],
			["broken off", () => messageOf("/broken"), "RemoteHttpError: HTTP 400: GET api/broken"],
			["endless", endless, "RemoteHttpError: HTTP 400: GET api/endless"],
		]);
	},
);

outsideApi.it(
	"an integration whose address holds a token names the call itself, and reads an explanation longer than usual",
	[answers("/hooks/tok-private", 400, { error: "e".repeat(3000) })],
	function* ({ refusalLabelled }) {
		expect(yield* refusalLabelled("/hooks/tok-private", "/hooks/:token", 4096)).toStrictEqual({
			errorBody: { error: "e".repeat(3000) },
			path: "/hooks/:token",
		});
	},
);
