import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { COOKIE, CREDENTIAL } from "#test/native-page/openHost.ts";
import { brokenPageOpened, hostPageOpened, nativePage, nativePageOpened, signedInHostPageOpened } from "#test/native-page/story.tsx";

const ERRORS_PATH = "/_platform/errors";

for (const [description, page] of [
	[
		"from a declared native origin whose host is named after its tracer is made",
		nativePageOpened("https://localhost", { declared: ["capacitor://localhost", "https://localhost"] }),
	],
	[
		"from a declared native origin whose host is named before its tracer is made",
		nativePageOpened("https://localhost", { declared: ["https://localhost"], hostNamed: "before it makes its tracer" }),
	],
	["the host served", hostPageOpened],
] as const) {
	nativePage.it(`a page ${description} sends its error and its trace to the host, which records both`, [page], function* (story) {
		yield* story.fails("Cannot open the note");
		yield* story.saves();
		yield* story.hides();

		yield* outcomes([
			[
				"answers",
				() => story.answers(),
				[
					{ path: ERRORS_PATH, status: HttpStatus.fromLiteral("Accepted") },
					{ path: BROWSER_TRACES_PATH, status: HttpStatus.fromLiteral("OK") },
				],
			],
			["logged errors", () => story.loggedErrors(), [["Cannot open the note"]]],
			["collected spans", () => story.collectedSpans(), ["note saved"]],
		]);
	});
}

for (const [description, page] of [
	["the host served", hostPageOpened],
	["from a declared native origin", nativePageOpened("https://localhost", { declared: ["https://localhost"] })],
] as const) {
	nativePage.it(
		`a page ${description} that closes its registry sends its last trace and its next error to the host`,
		[page],
		function* ({ answers, closes, collectedSpans, fails, loggedErrors, savedSpanArrives, saves }) {
			yield* saves();
			expect(yield* collectedSpans()).toStrictEqual([]);

			yield* closes();
			yield* savedSpanArrives();
			yield* fails("Cannot open the note");

			yield* outcomes([
				["collected spans", () => collectedSpans(), ["note saved"]],
				[
					"answers",
					() => answers(),
					[
						{ path: BROWSER_TRACES_PATH, status: HttpStatus.fromLiteral("OK") },
						{ path: ERRORS_PATH, status: HttpStatus.fromLiteral("Accepted") },
					],
				],
				["logged errors", () => loggedErrors(), [["Cannot open the note"]]],
			]);
		},
	);
}

for (const from of ["the host", "an app bundle"] as const) {
	for (const layer of ["never finishes building", "fails to build"] as const) {
		nativePage.it(
			`a page from ${from} whose global layer ${layer} still sends its error to the host`,
			[brokenPageOpened(from, layer)],
			function* ({ answers, fails, loggedErrors }) {
				yield* fails("Cannot open the note");

				yield* outcomes([
					["answers", () => answers(), [{ path: ERRORS_PATH, status: HttpStatus.fromLiteral("Accepted") }]],
					["logged errors", () => loggedErrors(), [["Cannot open the note"]]],
				]);
			},
		);
	}
}

nativePage.it(
	"the host refuses the error and the trace of a page from an origin the auth policy does not declare, and records neither",
	[nativePageOpened("https://reader.example", { declared: ["https://localhost"] })],
	function* (story) {
		yield* story.fails("Cannot open the note");
		yield* story.saves();
		yield* story.hides();

		yield* outcomes([
			[
				"answers",
				() => story.answers(),
				[
					{ path: ERRORS_PATH, status: HttpStatus.fromLiteral("Forbidden") },
					{ path: BROWSER_TRACES_PATH, status: HttpStatus.fromLiteral("Forbidden") },
				],
			],
			["logged errors", () => story.loggedErrors(), []],
			["collected spans", () => story.collectedSpans(), []],
		]);
	},
);

nativePage.it(
	"a page from a declared native origin links its invites to the host",
	[nativePageOpened("https://localhost", { declared: ["https://localhost"] })],
	function* ({ hostUrl, inviteLink }) {
		expect(yield* inviteLink()).toBe(`${yield* hostUrl()}/join/alice`);
	},
);

nativePage.it("a page the host served links its invites to its own origin", [hostPageOpened], function* ({ hostUrl, inviteLink }) {
	expect(yield* inviteLink()).toBe(`${yield* hostUrl()}/join/alice`);
});

nativePage.it(
	"on a host that requires a session, alice's signed-in native page sends the credential it stores, and her error is logged under her name without the credential",
	[nativePageOpened("https://localhost", { declared: ["https://localhost"], requireSession: true, stored: "alice's credential" })],
	function* (story) {
		yield* story.fails("Cannot open the note");
		yield* story.saves();
		yield* story.hides();

		yield* outcomes([
			[
				"answers",
				() => story.answers(),
				[
					{ path: ERRORS_PATH, status: HttpStatus.fromLiteral("Accepted") },
					{ path: BROWSER_TRACES_PATH, status: HttpStatus.fromLiteral("OK") },
				],
			],
			["presented sessions", () => story.presented(), [{ authorization: `Bearer ${CREDENTIAL}`, cookie: undefined }]],
			["logged errors", () => story.loggedErrors(), [["Cannot open the note"]]],
			["reported by", () => story.reportedBy(), ["alice"]],
			["logs and exports that hold the credential", () => story.credentialMentions(), []],
		]);
	},
);

nativePage.it(
	"on a host that requires a session, a signed-out native page's error is refused and not logged",
	[nativePageOpened("https://localhost", { declared: ["https://localhost"], requireSession: true })],
	function* (story) {
		yield* story.fails("Cannot open the note");

		yield* outcomes([
			["answers", () => story.answers(), [{ path: ERRORS_PATH, status: HttpStatus.fromLiteral("Unauthorized") }]],
			["logged errors", () => story.loggedErrors(), []],
		]);
	},
);

for (const names of ["no host", "that host with no credential", "that host with a stored credential"] as const) {
	nativePage.it(
		`on a host that requires a session, the page the host served that names ${names} reports with alice's cookie and sends no credential`,
		[signedInHostPageOpened(names)],
		function* (story) {
			yield* story.fails("Cannot open the note");

			yield* outcomes([
				["answers", () => story.answers(), [{ path: ERRORS_PATH, status: HttpStatus.fromLiteral("Accepted") }]],
				["presented sessions", () => story.presented(), [{ authorization: undefined, cookie: COOKIE }]],
				["reported by", () => story.reportedBy(), ["alice"]],
			]);
		},
	);
}
