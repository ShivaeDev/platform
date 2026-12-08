import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { app, behindHttpsProxy, signedIn } from "#modules/notes/test-support/application.ts";

app.it("behind an HTTPS proxy, alice creates a note", [behindHttpsProxy(), signedIn("alice")], function* ({ notesOf }) {
	expect(yield* notesOf("alice").list()).toStrictEqual([]);

	const note = yield* notesOf("alice").create("A note behind TLS");

	expect(yield* notesOf("alice").list()).toStrictEqual([note]);
});

app.it(
	"behind an HTTPS proxy, a page on a foreign origin is forbidden to use alice's cookie",
	[behindHttpsProxy(), signedIn("alice")],
	function* ({ foreignOriginCalls }) {
		const status = yield* foreignOriginCalls("alice");

		expect(status).toBe(HttpStatus.fromLiteral("Forbidden"));
	},
);
