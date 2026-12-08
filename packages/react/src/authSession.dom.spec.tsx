import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { lowestDraw, sessionLoading, sessionReady, sessions } from "#test/auth-session/story.tsx";

sessions.it("the initial session read makes the screen busy until it answers", [sessionLoading()], function* ({ answer, shown }) {
	expect(shown().busy).toBe("true");
	yield* answer();
	expect(shown()).toMatchObject({ busy: "false", text: expect.stringContaining("AliceUnverifiedReadyRename") });
});

sessions.it(
	"a name change awaits the busy session refresh before completing",
	[sessionReady()],
	function* ({ press, answer, shown, completedFrames, waitForMutation }) {
		yield* press("Rename");
		expect(shown()).toMatchObject({ busy: "true", text: expect.stringContaining("AliceUnverifiedSaving") });
		expect(completedFrames()).toStrictEqual([]);
		yield* answer();
		yield* waitForMutation();
		expect(shown()).toMatchObject({ busy: "false", text: expect.stringContaining("AliciaUnverifiedSaved") });
		expect(completedFrames().length).toBeGreaterThan(0);
		expect(completedFrames().every((frame) => frame.name === "Alicia" && !frame.busy)).toBe(true);
	},
);

sessions.it("email verification awaits the refreshed session", [sessionReady()], function* ({ press, answer, shown, waitForMutation }) {
	yield* press("Verify");
	expect(shown()).toMatchObject({ busy: "true", text: expect.stringContaining("UnverifiedSaving") });
	yield* answer();
	yield* waitForMutation();
	expect(shown()).toMatchObject({ busy: "false", text: expect.stringContaining("AliceVerifiedSaved") });
});

for (const failure of ["refuse", "reject"] as const) {
	sessions.it(`a ${failure} during refresh retains the session, fails the mutation and keeps checking`, [sessionReady()], function* (story) {
		yield* story.press("Rename");
		yield* story[failure]();
		yield* story.waitForMutation();
		expect(story.shown()).toMatchObject({ busy: "true", text: expect.stringContaining("AliceUnverifiedReadySession unavailable") });
		expect(story.completedFrames()).toStrictEqual([]);
	});
}

sessions.it("a refresh can settle with a signed-out session", [sessionReady()], function* ({ signOut, press, answer, shown }) {
	yield* signOut();
	yield* press("Refresh");
	yield* answer();
	expect(shown()).toMatchObject({ busy: "false", text: expect.stringContaining("Signed out") });
});

sessions.it(
	"malformed permissions make the session unavailable while it checks again",
	[sessionLoading()],
	function* ({ malformPermissions, shown }) {
		yield* malformPermissions();

		expect(shown()).toMatchObject({ busy: "true", text: expect.stringContaining("Session unavailable") });
	},
);

sessions.it(
	"a launch check that fails twice reads as pending, retries after 1 and 2 seconds and then shows alice's session",
	[sessionLoading()],
	function* ({ answer, passes, reject, sessionRequests, shown }) {
		yield* reject();
		expect(shown()).toMatchObject({ busy: "true", text: expect.stringContaining("Session unavailable") });
		yield* passes("999 millis");
		expect(yield* sessionRequests()).toStrictEqual(["get-session"]);
		yield* passes("1 millis");
		yield* reject();
		yield* passes("2 seconds");

		yield* answer();

		yield* outcomes([
			["screen", () => Effect.sync(shown), { busy: "false", text: expect.stringContaining("AliceUnverifiedReadyRename") }],
			["session requests", sessionRequests, ["get-session", "get-session", "get-session"]],
		]);
	},
);

sessions.it(
	"at the lowest random draw a failed launch check asks again after 800 milliseconds",
	[lowestDraw, sessionLoading()],
	function* ({ passes, reject, sessionRequests }) {
		yield* reject();
		yield* passes("799 millis");
		expect(yield* sessionRequests()).toStrictEqual(["get-session"]);

		yield* passes("1 millis");

		expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
	},
);

for (const event of ["online", "pageshow", "visibilitychange"] as const) {
	sessions.it(
		`${event} after a failed launch check asks again at once and shows alice's session`,
		[sessionLoading()],
		function* ({ answer, reject, resumes, sessionRequests, shown }) {
			yield* reject();

			yield* resumes(event);

			expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
			yield* answer();
			expect(shown()).toMatchObject({ busy: "false", text: expect.stringContaining("AliceUnverifiedReadyRename") });
		},
	);
}

sessions.it(
	"the native app coming back after a failed launch check asks again at once and shows alice's session",
	[sessionLoading()],
	function* ({ answer, nativeAppResumes, reject, sessionRequests, shown }) {
		yield* reject();

		yield* nativeAppResumes();

		expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
		yield* answer();
		expect(shown()).toMatchObject({ busy: "false", text: expect.stringContaining("AliceUnverifiedReadyRename") });
	},
);

sessions.it(
	"the native app coming back after the server ended alice's answered session checks again and shows her signed out",
	[sessionReady()],
	function* ({ answer, nativeAppResumes, sessionRequests, shown, signOut }) {
		yield* signOut();

		yield* nativeAppResumes();

		expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
		yield* answer();
		expect(shown()).toMatchObject({ busy: "false", text: expect.stringContaining("Signed out") });
	},
);

for (const event of ["online", "pageshow", "visibilitychange"] as const) {
	sessions.it(`every ${event} after alice's session answered checks it again`, [sessionReady()], function* ({ answer, resumes, sessionRequests }) {
		yield* resumes(event);
		yield* answer();

		yield* resumes(event);

		expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session", "get-session"]);
	});
}

sessions.it(
	"a burst of resume events after alice's session answered sends one check while it is on the wire",
	[sessionReady()],
	function* ({ answer, nativeAppResumes, resumes, sessionRequests }) {
		yield* resumes("visibilitychange");
		yield* resumes("pageshow");
		yield* resumes("online");
		yield* nativeAppResumes();

		expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
		yield* answer();
		expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
	},
);

sessions.it(
	"a burst of resume events before alice's session answered restarts the launch check once",
	[sessionLoading()],
	function* ({ resumes, sessionRequests }) {
		yield* resumes("visibilitychange");
		yield* resumes("pageshow");
		yield* resumes("online");

		expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
	},
);

sessions.it("a resume while the launch check is still on the wire asks again at once", [sessionLoading()], function* ({ resumes, sessionRequests }) {
	yield* resumes("pageshow");

	expect(yield* sessionRequests()).toStrictEqual(["get-session", "get-session"]);
});

sessions.it(
	"the client session read exposes typed permission grants without an application decoder",
	[sessionLoading()],
	function* ({ answer, shown }) {
		yield* answer();

		expect(shown().grants).toBe("notes.read:any");
	},
);
