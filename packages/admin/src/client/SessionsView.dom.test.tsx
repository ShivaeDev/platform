import { expect } from "vitest";
import { expectNoReactWarnings } from "@shivaedev/test-story/client/adapters/react.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTimeElement } from "#test/browserTime.ts";
import { anotherPageOfSessions, sessionsScreen, sessionsViewOpen, unprivilegedViewer } from "#test/sessionsScreen.tsx";

expectNoReactWarnings();

const alice = {
	current: true,
	email: "alice@app.test",
	name: "alice",
	times: [
		browserTimeElement("2026-01-01T12:00:00.000Z", "Europe/Berlin"),
		browserTimeElement("2026-01-03T12:00:00.000Z", "Europe/Berlin"),
		browserTimeElement("2100-01-01T12:00:00.000Z", "Europe/Berlin"),
	],
};
const bob = {
	current: false,
	email: "bob@app.test",
	name: "bob",
	times: [
		browserTimeElement("2026-01-01T12:00:00.000Z", "Europe/Berlin"),
		browserTimeElement("2026-01-02T12:00:00.000Z", "Europe/Berlin"),
		browserTimeElement("2100-01-01T12:00:00.000Z", "Europe/Berlin"),
	],
};

sessionsScreen.it(
	"lists signed-in users with started, last activity and expiry in the browser's locale and time zone over their UTC instants, marking only the current session",
	[sessionsViewOpen],
	function* ({ shownSessions }) {
		expect(yield* shownSessions()).toStrictEqual([alice, bob]);
	},
);

sessionsScreen.it(
	"requesting revocation focuses the confirmation and leaves the session listed",
	[sessionsViewOpen],
	function* ({ requestRevoke, shownSessions, confirmation, confirmationFocused }) {
		yield* requestRevoke("bob");

		yield* outcomes([
			["confirmation", () => confirmation(), expect.stringContaining("End the session for bob@app.test?")],
			["focused", () => confirmationFocused(), true],
			["sessions", () => shownSessions(), [alice, bob]],
		]);
	},
);

sessionsScreen.it(
	"cancelling revocation closes the confirmation and leaves the session listed",
	[sessionsViewOpen],
	function* ({ requestRevoke, cancelRevoke, shownSessions, confirmation }) {
		yield* requestRevoke("bob");

		yield* cancelRevoke();

		yield* outcomes([
			["confirmation", () => confirmation(), "no confirmation"],
			["sessions", () => shownSessions(), [alice, bob]],
		]);
	},
);

sessionsScreen.it(
	"confirming revocation removes bob's session from the list",
	[sessionsViewOpen],
	function* ({ requestRevoke, confirmRevoke, shownSessions }) {
		expect(yield* shownSessions()).toStrictEqual([alice, bob]);
		yield* requestRevoke("bob");

		yield* confirmRevoke();

		expect(yield* shownSessions()).toStrictEqual([alice]);
	},
);

sessionsScreen.it(
	"revoking the current session warns the viewer and hands off to sign-out",
	[sessionsViewOpen],
	function* ({ requestRevoke, confirmRevoke, content, confirmation }) {
		yield* requestRevoke("alice");
		expect(yield* confirmation()).toContain("This signs you out.");

		yield* confirmRevoke();

		expect(yield* content()).toBe("Signed out");
	},
);

sessionsScreen.it(
	"a viewer without the sessions permission sees the refused read worded as a refusal and no sessions",
	[unprivilegedViewer, sessionsViewOpen],
	function* ({ content, shownSessions }) {
		yield* outcomes([
			["content", () => content(), "Refresh sessionsYou do not have permission to do this. Retry"],
			["sessions", () => shownSessions(), []],
		]);
	},
);

sessionsScreen.it(
	"paging forward reaches bob and paging back restores the first page",
	[anotherPageOfSessions, sessionsViewOpen],
	function* ({ shownEmails, nextSessions, previousSessions }) {
		const firstPage = yield* shownEmails();
		expect(firstPage).toStrictEqual(
			expect.arrayContaining(["alice@app.test", ...Array.from({ length: 19 }, (_, index) => `guest-${index}@app.test`)]),
		);

		yield* nextSessions();

		expect(yield* shownEmails()).toStrictEqual(["bob@app.test"]);

		yield* previousSessions();

		expect(yield* shownEmails()).toStrictEqual(firstPage);
	},
);

sessionsScreen.it(
	"revoking the last session on a page shows the empty state and allows returning to the first page",
	[anotherPageOfSessions, sessionsViewOpen],
	function* ({ nextSessions, requestRevoke, confirmRevoke, content, previousSessions, shownEmails }) {
		yield* nextSessions();
		expect(yield* shownEmails()).toStrictEqual(["bob@app.test"]);
		yield* requestRevoke("bob");

		yield* confirmRevoke();

		expect(yield* content()).toContain("No signed-in sessions.");

		yield* previousSessions();

		expect(yield* shownEmails()).toContain("alice@app.test");
	},
);

sessionsScreen.it(
	"a stale confirmation reports the refused revoke and refresh removes the ended session",
	[sessionsViewOpen],
	function* ({ requestRevoke, revokeElsewhere, confirmRevoke, alerts, refreshSessions, shownSessions }) {
		yield* requestRevoke("bob");
		yield* revokeElsewhere("bob");

		yield* confirmRevoke();

		expect(yield* alerts()).toContain("Could not revoke the session. Refresh and try again.");

		yield* refreshSessions();

		expect(yield* shownSessions()).toStrictEqual([alice]);
	},
);
