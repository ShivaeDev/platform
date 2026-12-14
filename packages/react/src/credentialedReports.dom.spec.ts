import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { credentialedReports, pageOpened } from "#test/credentialed-reports/story.tsx";

const PATH = "/_platform/errors";
const accepted = { path: PATH, status: HttpStatus.fromLiteral("Accepted") };
const alice = { authorization: "Bearer alice-signed-credential", cookie: undefined };
const nobody = { authorization: undefined, cookie: undefined };

credentialedReports.it(
	"an error report to a named host carries the stored credential and not the cookie the page holds for that host",
	[pageOpened("answers alice's")],
	function* ({ answers, fails, received }) {
		yield* fails("Cannot open the note");

		yield* outcomes([
			["answers", () => answers(), [accepted]],
			["received", () => received(), [{ ...alice, message: "Cannot open the note" }]],
		]);
	},
);

credentialedReports.it(
	"a report that carries the stored credential does not follow the named host's redirect to another service",
	[pageOpened("answers alice's", "redirects reports elsewhere")],
	function* ({ answers, fails, received, receivedElsewhere }) {
		yield* fails("Cannot open the note");

		yield* outcomes([
			["answers", () => answers(), [{ path: PATH, status: "network error" }]],
			["received by the named host", () => received(), [{ ...alice, message: "Cannot open the note" }]],
			["received elsewhere", () => receivedElsewhere(), 0],
		]);
	},
);

credentialedReports.it(
	"a report waits 3 seconds for a credential lookup that never answers, then arrives without a credential",
	[pageOpened("never answers")],
	function* ({ givesUpOnCredential, received, waitsForCredential }) {
		yield* waitsForCredential("Cannot open the note");
		expect(yield* received()).toStrictEqual([]);

		yield* outcomes([
			["answers", () => givesUpOnCredential(), [accepted]],
			["received", () => received(), [{ ...nobody, message: "Cannot open the note" }]],
		]);
	},
);

credentialedReports.it(
	"a report arrives without a credential when the credential lookup throws",
	[pageOpened("throws")],
	function* ({ answers, fails, received }) {
		yield* fails("Cannot open the note");

		yield* outcomes([
			["answers", () => answers(), [accepted]],
			["received", () => received(), [{ ...nobody, message: "Cannot open the note" }]],
		]);
	},
);

credentialedReports.it(
	"an error the credential lookup raises is reported once and looks the credential up no further",
	[pageOpened("raises an error of its own")],
	function* ({ answers, credentialLookups, fails, received }) {
		yield* fails("Cannot open the note");

		yield* outcomes([
			["answers", () => answers(), [accepted, accepted]],
			[
				"received",
				() => received(),
				[
					{ ...alice, message: "Cannot open the note" },
					{ ...alice, message: "The keychain is locked" },
				],
			],
			["credential lookups", () => credentialLookups(), 1],
		]);
	},
);

credentialedReports.it(
	"an error the credential lookup raises 2 seconds later is reported without another lookup, and a real error a minute later is reported after a new one",
	[pageOpened("raises an error of its own 2 seconds later")],
	function* ({ aMinutePasses, credentialLookups, received, reports }) {
		yield* reports("Cannot open the note");
		yield* aMinutePasses();

		yield* outcomes([
			[
				"received",
				() => received(),
				[
					{ ...alice, message: "Cannot open the note" },
					{ ...alice, message: "The keychain is locked" },
				],
			],
			["credential lookups", () => credentialLookups(), 1],
		]);

		yield* reports("Cannot save the note");

		yield* outcomes([
			["last received", () => Effect.map(received(), (all) => all.at(-1)), { ...alice, message: "Cannot save the note" }],
			["credential lookups", () => credentialLookups(), 2],
		]);
	},
);

credentialedReports.it(
	"a credential lookup that still hangs a minute later is waited for again and not started a second time",
	[pageOpened("never answers")],
	function* ({ aMinutePasses, credentialLookups, givesUpOnCredential, received, waitsForCredential }) {
		yield* waitsForCredential("Cannot open the note");
		yield* givesUpOnCredential();
		yield* aMinutePasses();

		yield* waitsForCredential("Cannot save the note");

		yield* outcomes([
			["answers", () => givesUpOnCredential(), [accepted, accepted]],
			[
				"received",
				() => received(),
				[
					{ ...nobody, message: "Cannot open the note" },
					{ ...nobody, message: "Cannot save the note" },
				],
			],
			["credential lookups", () => credentialLookups(), 1],
		]);
	},
);
