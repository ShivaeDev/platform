import { DateTime, Effect } from "effect";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

export const browserReports = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const host = yield* startHost();
		const { headers, user } = yield* mintUser(AppAuth, host, "alice");
		return { headers, host, user };
	},
	layer: postgres,
	name: "browser reports",
	runIf: testDatabase,
	stages: [],
	verbs: ({ host, headers, user }, story) => ({
		exportTraces: () => {
			story.tell("the page exports its browser spans to the app");
			return Effect.promise(async () => {
				const response = await fetch(`${host.baseUrl}${BROWSER_TRACES_PATH}`, {
					body: JSON.stringify({ resourceSpans: [] }),
					headers: { "content-type": "application/json", origin: host.origin },
					method: "POST",
				});
				return response.status;
			});
		},
		recordedReports: () =>
			Effect.sync(() =>
				host.logs
					.filter((entry) => entry.annotations["browser.kind"] !== undefined)
					.map((entry) => ({
						level: entry.level,
						user: entry.annotations["user.id"] === user.id ? "alice" : entry.annotations["user.id"],
					})),
			),
		report: (signedIn: boolean) => {
			story.tell(`${signedIn ? "alice" : "a signed-out visitor"} reports a browser error`);
			return Effect.promise(async () => {
				const response = await fetch(`${host.baseUrl}/_platform/errors`, {
					body: JSON.stringify({ kind: "error", message: 'TypeError: "private words" is not a function', url: host.baseUrl }),
					headers: { "content-type": "application/json", origin: host.origin, ...(signedIn ? { cookie: headers.get("cookie") ?? "" } : {}) },
					method: "POST",
				});
				return response.status;
			});
		},
	}),
});
