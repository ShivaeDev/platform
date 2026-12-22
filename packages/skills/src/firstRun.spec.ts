import { expect } from "@effect/vitest";
import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { skills } from "#test/skills.ts";
import { selectsShipped } from "#test/traits.ts";

skills.it(
	"in a repository that never synced, the check command fails with the command to run, and after that command it passes",
	[selectsShipped],
	function* ({ installedVersion, run }) {
		expect(yield* run("check")).toStrictEqual({
			exit: 1,
			stderr:
				"shivaedev-skills: The shared skills are out of sync:\n- .agents/skills/.shivaedev-skills.json is missing.\nRun `shivaedev-skills sync` and commit the result.\n",
			stdout: "",
		});

		const sync = yield* run("sync");

		yield* outcomes([
			[
				"sync",
				() => Effect.succeed(sync),
				{ exit: 0, stderr: "", stdout: `Synced pr-description, story-testing from @shivaedev/skills ${installedVersion()}.\n` },
			],
			["check", () => run("check"), { exit: 0, stderr: "", stdout: `The shared skills match @shivaedev/skills ${installedVersion()}.\n` }],
		]);
	},
);
