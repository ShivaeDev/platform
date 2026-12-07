import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { inlineRunControl, launchControl, launchPending, ownership, strictLaunchControl } from "#test/action-ownership/story.tsx";

for (const mode of ["native", "runtime"] as const) {
	ownership.it(
		`${mode}: Launch shows its own refusal and replacing it clears that refusal`,
		[launchPending(mode)],
		function* ({ alert, cause, reject, switchCommand }) {
			yield* reject("Launch", "Launch was refused");

			expect(yield* alert()).toBe("Launch was refused");

			yield* switchCommand("Resume");

			yield* outcomes([
				["alert", () => alert(), ""],
				["cause", () => cause(), "none"],
			]);
		},
	);

	ownership.it(
		`${mode}: replacing Launch with Resume keeps the control disabled until Launch settles and hides its refusal`,
		[launchControl(mode)],
		function* ({ alert, cause, control, dispatch, reject, switchCommand }) {
			expect(yield* control()).toStrictEqual({ label: "Launch", state: "enabled" });

			yield* dispatch();

			expect(yield* control()).toStrictEqual({ label: "Launch", state: "disabled" });

			yield* switchCommand("Resume");

			expect(yield* control()).toStrictEqual({ label: "Resume", state: "disabled" });

			yield* reject("Launch", "The old action was refused");

			yield* outcomes([
				["control", () => control(), { label: "Resume", state: "enabled" }],
				["alert", () => alert(), ""],
				["cause", () => cause(), "none"],
			]);
		},
	);

	ownership.it(
		`${mode}: Resume sends its own input and shows its own result after Launch is refused`,
		[launchPending(mode)],
		function* ({ complete, dispatch, reject, sent, shown, switchCommand }) {
			yield* switchCommand("Resume");
			yield* reject("Launch", "The old action was refused");

			yield* dispatch();
			yield* complete("Resume", "Resumed the shoals");

			yield* outcomes([
				[
					"sent commands",
					() => sent(),
					[
						{ command: "Launch", input: "the-reef" },
						{ command: "Resume", input: "the-shoals" },
					],
				],
				["shown result", () => shown(), "Resumed the shoals"],
			]);
		},
	);

	ownership.it(`${mode}: Launch's success never appears on Resume`, [launchPending(mode)], function* ({ complete, shown, switchCommand }) {
		yield* switchCommand("Resume");

		yield* complete("Launch", "Launched the reef");

		expect(yield* shown()).toBe("");
	});

	ownership.it(
		`${mode}: another replacement keeps Launch pending until its answer`,
		[launchPending(mode)],
		function* ({ control, reject, switchCommand }) {
			yield* switchCommand("Resume");
			yield* switchCommand("Inspect");

			expect(yield* control()).toStrictEqual({ label: "Inspect", state: "disabled" });

			yield* reject("Launch", "The old action was refused");

			expect(yield* control()).toStrictEqual({ label: "Inspect", state: "enabled" });
		},
	);
}

ownership.it(
	"a control that writes its run function inline fails its next render with a message naming useAction, run and the fix",
	[inlineRunControl],
	function* ({ control, crash, parentRerenders }) {
		expect(yield* control()).toStrictEqual({ label: "Launch", state: "enabled" });

		yield* parentRerenders();

		expect(yield* crash()).toBe(
			"useAction received a new `run` function on 10 renders in a row. `run` is the action's identity and must stay the same function between renders: pass a bound command such as `api.rename` directly, or wrap your `run` in `useCallback` or `useMemo`.",
		);
	},
);

ownership.it(
	"inside StrictMode a runtime control swaps Launch for Resume and then Inspect without failing",
	[strictLaunchControl],
	function* ({ control, crash, switchCommand }) {
		yield* switchCommand("Resume");

		expect(yield* control()).toStrictEqual({ label: "Resume", state: "enabled" });

		yield* switchCommand("Inspect");

		yield* outcomes([
			["control", () => control(), { label: "Inspect", state: "enabled" }],
			["crash", () => crash(), ""],
		]);
	},
);
