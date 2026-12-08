import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { recentQueries, signedIn } from "#test/recent-queries/story.tsx";

for (const source of ["screen", "loader"] as const) {
	recentQueries.it(
		`${source}: returning within five minutes shows stale data immediately, then the subscription's fresh result`,
		[signedIn],
		function* ({ answer, handOverWindowPasses, leave, open, pass, reads, shown, startLoader, untilRetained }) {
			if (source === "screen") {
				yield* open();
			} else {
				yield* startLoader();
			}
			yield* answer("Alice's original note");
			if (source === "screen") {
				yield* leave();
			} else {
				yield* handOverWindowPasses();
			}
			yield* untilRetained();
			yield* pass("4 minutes");

			yield* open();

			expect(yield* shown()).toStrictEqual({ stale: true, title: "Alice's original note" });

			yield* answer("Alice's fresh note");

			yield* outcomes([
				["shown note", shown, { stale: false, title: "Alice's fresh note" }],
				["subscription reads", reads, ["one", "one"]],
			]);
		},
	);
}

recentQueries.it(
	"a fresh route match whose query holds a retained value commits before the subscription answers its revalidation",
	[signedIn],
	function* ({ answer, leave, open, openRoute, shown, untilRetained }) {
		yield* open();
		yield* answer("Alice's original note");
		yield* leave();
		yield* untilRetained();

		yield* openRoute();

		expect(yield* shown()).toStrictEqual({ stale: true, title: "Alice's original note" });

		yield* answer("Alice's fresh note");

		expect(yield* shown()).toStrictEqual({ stale: false, title: "Alice's fresh note" });
	},
);

recentQueries.it(
	"returning after five minutes starts with an empty load",
	[signedIn],
	function* ({ answer, leave, open, pass, shown, untilRetained }) {
		yield* open();
		yield* answer("Expired note");
		yield* leave();
		yield* untilRetained();
		yield* pass("5 minutes");

		yield* open();

		expect(yield* shown()).toStrictEqual({ stale: false, title: "Loading" });

		yield* answer("Current note");

		expect(yield* shown()).toStrictEqual({ stale: false, title: "Current note" });
	},
);

for (const signedOut of [false, true]) {
	recentQueries.it(
		`${signedOut ? "signing out, then in" : "switching directly"} as bob discards alice's retained data`,
		[signedIn],
		function* ({ answer, leave, open, session, shown, untilRetained }) {
			yield* open();
			yield* answer("Alice's private note");
			expect((yield* shown()).title).toBe("Alice's private note");
			yield* leave();
			yield* untilRetained();
			if (signedOut) {
				yield* session(undefined);
			}

			yield* session("bob");
			yield* open();

			expect(yield* shown()).toStrictEqual({ stale: false, title: "Loading" });

			yield* answer("Bob's private note");

			expect(yield* shown()).toStrictEqual({ stale: false, title: "Bob's private note" });
		},
	);
}

recentQueries.it(
	"leaving a 101st idle query evicts the oldest of them and keeps a recent one",
	[signedIn],
	function* ({ answer, leave, open, shown }) {
		for (let note = 0; note <= 100; note += 1) {
			yield* open(`n${note}`);
			yield* answer(`Note ${note}`);
			yield* leave();
		}

		yield* open("n0");

		expect(yield* shown()).toStrictEqual({ stale: false, title: "Loading" });

		yield* answer("New note 0");
		yield* leave();
		yield* open("n100");

		expect(yield* shown()).toStrictEqual({ stale: true, title: "Note 100" });
	},
);

recentQueries.it(
	"reopening cancels the old expiry and leaving again starts a new window",
	[signedIn],
	function* ({ answer, leave, open, pass, shown, untilRetained }) {
		yield* open();
		yield* answer("First note");
		yield* leave();
		yield* untilRetained();
		yield* pass("4 minutes");
		yield* open();
		yield* answer("Fresh note");
		yield* pass("2 minutes");
		yield* leave();
		yield* untilRetained();

		yield* open();

		expect(yield* shown()).toStrictEqual({ stale: true, title: "Fresh note" });
	},
);
