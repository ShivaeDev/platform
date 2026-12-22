import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { refusal, refusalOf } from "#test/attempt.ts";
import { openDialog, waitScreen } from "#test/waitScreen.tsx";

waitScreen.it(
	"gone waits until its target hides or leaves with the whole React root, and passes at once without one",
	[],
	function* ({ click, finished, gone, progress, startsGone, unmount }) {
		yield* startsGone(".notice");
		expect(yield* progress()).toBe("waiting");
		yield* click({ name: "Hide", role: "button" });
		expect(yield* finished()).toBe("succeeded");

		yield* gone(".notice");

		yield* startsGone("main");
		expect(yield* progress()).toBe("waiting");
		yield* unmount();
		expect(yield* finished()).toBe("succeeded");
	},
);

waitScreen.it(
	"findText waits for visible text across inline elements and refuses text that two elements show",
	[],
	function* ({ click, find, findText, finished, progress, startsFindingText, text }) {
		yield* startsFindingText("Ready now");
		expect(yield* progress()).toBe("waiting");

		yield* click({ name: "Reveal", role: "button" });

		yield* outcomes([
			["the element", () => finished(), "ready"],
			["by regular expression", () => Effect.map(findText(/^ready now$/iu), (found) => found.className), "ready"],
			["an alert by its text", () => Effect.map(find({ name: "Account saved", role: "alert" }), (found) => found.textContent), "Account saved"],
			["the alert's text", () => text({ name: /account saved/iu, role: "alert" }), "Account saved"],
			["repeated text", () => refusal(findText("Draft", { timeout: 30 })), 'died: The screen has 2 matches for text "Draft".'],
		]);
	},
);

waitScreen.it(
	"verbs reach a dialog that React renders outside the root, until it closes; a scope inside the root does not",
	[openDialog],
	function* ({ click, enter, find, finished, select, startsGone, submit, text, within }) {
		const dialog = { name: "Preferences", role: "dialog" };
		expect((yield* find(dialog)).getAttribute("role")).toBe("dialog");
		expect(yield* refusalOf(() => within("main").text("select"))).toBe('threw: The screen has 0 matches for "select".');

		yield* select({ label: "Plan" }, "team");
		expect(text({ name: "Chosen plan", role: "status" })).toBe("team");

		yield* enter({ label: "City" }, "Paris");
		yield* submit({ name: "Preferences form", role: "form" });
		expect(text({ name: "Saved preferences", role: "status" })).toBe("Paris: team");

		yield* startsGone(dialog);
		yield* click({ name: "Close", role: "button" });
		expect(yield* finished()).toBe("succeeded");
	},
);

waitScreen.it(
	"navigatedAway waits for a path or an OAuth destination, through other pages, and knows one it already reached",
	[],
	function* ({ click, finished, location, navigatedAway, navigationObserver, progress, startsNavigation }) {
		yield* startsNavigation("/inside");
		yield* click({ name: "Internal page", role: "button" });
		expect(yield* finished()).toBe("succeeded");
		expect(location()).toBe("http://localhost:3000/inside");

		yield* startsNavigation("https://identity.test/authorize");
		yield* click({ name: "Internal page", role: "button" });
		expect(yield* progress()).toBe("waiting");
		yield* click({ name: "Sign in", role: "button" });
		expect(yield* finished()).toBe("succeeded");
		expect(location()).toBe("https://identity.test/authorize?client=screen");

		yield* navigatedAway("https://identity.test/authorize");
		expect(navigationObserver()).toBe("released");
	},
);

waitScreen.it(
	"a navigation wait that times out or is interrupted stops observing the location",
	[],
	function* ({ cancelWait, navigatedAway, navigationObserver, startsNavigation }) {
		yield* refusal(navigatedAway("https://missing.test/", { timeout: 30 }));
		expect(navigationObserver()).toBe("released");

		yield* startsNavigation("https://unused.test/");
		expect(navigationObserver()).toBe("observing");
		yield* cancelWait();
		expect(navigationObserver()).toBe("released");
	},
);
