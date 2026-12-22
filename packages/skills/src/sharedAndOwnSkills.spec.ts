import { expect } from "@effect/vitest";
import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ALPHA, ALPHA_NOTES, BETA, GAMMA } from "#test/fixture.ts";
import { skills } from "#test/skills.ts";
import {
	claudeFolderLinked,
	deletedByHand,
	manifestConflicted,
	NEW_ALPHA,
	nowSelects,
	OWN_SKILL,
	ownSkill,
	packageUpdated,
	selected,
	synced,
	writtenByHand,
} from "#test/traits.ts";

const ALPHA_FOLDERS = {
	".agents/skills/alpha/references/notes.md": ALPHA_NOTES,
	".agents/skills/alpha/SKILL.md": ALPHA,
	".claude/skills/alpha": "link to ../../.agents/skills/alpha",
};
const BETA_FOLDERS = { ".agents/skills/beta/SKILL.md": BETA, ".claude/skills/beta": "link to ../../.agents/skills/beta" };
const GAMMA_FOLDERS = { ".agents/skills/gamma/SKILL.md": GAMMA, ".claude/skills/gamma": "link to ../../.agents/skills/gamma" };
const OWN_FOLDERS = { ".agents/skills/own/SKILL.md": OWN_SKILL, ".claude/skills/local/SKILL.md": OWN_SKILL };

skills.it(
	"the first sync gives the repository the skills it selected with all their files, a link for Claude, and a passing check",
	[selected("alpha")],
	function* ({ agentFolders, check, sync }) {
		const report = yield* sync();

		yield* outcomes([
			["report", () => Effect.succeed(report), "Synced alpha from @shivaedev/skills 1.2.0."],
			["skills in the repository", () => agentFolders(), ALPHA_FOLDERS],
			["check", () => check(), "The shared skills match @shivaedev/skills 1.2.0."],
		]);
	},
);

skills.it(
	"the check names every copy that somebody changed by hand, and a sync brings the shipped skills back",
	[
		selected("alpha", "beta", "gamma"),
		synced,
		deletedByHand("alpha/references/notes.md"),
		writtenByHand("beta/SKILL.md"),
		writtenByHand("beta/extra.md"),
		deletedByHand("gamma"),
	],
	function* ({ agentFolders, check, sync }) {
		expect(yield* check()).toBe(
			[
				"failed: The shared skills are out of sync:",
				"- .agents/skills/alpha differs from what shivaedev-skills synced. Shared skills change in @shivaedev/skills, not in the copy.",
				"- .agents/skills/beta differs from what shivaedev-skills synced. Shared skills change in @shivaedev/skills, not in the copy.",
				"- .agents/skills/gamma is missing.",
				"Run `shivaedev-skills sync` and commit the result.",
			].join("\n"),
		);

		yield* sync();

		expect(yield* agentFolders()).toStrictEqual({ ...ALPHA_FOLDERS, ...BETA_FOLDERS, ...GAMMA_FOLDERS });
	},
);

skills.it(
	"after an update and a changed selection, the check says what is out of date and one sync settles all of it",
	[selected("alpha", "beta"), synced, packageUpdated, nowSelects("alpha", "gamma")],
	function* ({ agentFolders, check, sync }) {
		expect(yield* check()).toBe(
			[
				"failed: The shared skills are out of sync:",
				"- The skills were synced from @shivaedev/skills 1.2.0, but 1.3.0 is installed.",
				'- gamma is selected in "shivaedevSkills" but not synced.',
				'- beta is synced but no longer selected in "shivaedevSkills".',
				"Run `shivaedev-skills sync` and commit the result.",
			].join("\n"),
		);

		const report = yield* sync();

		yield* outcomes([
			["report", () => Effect.succeed(report), "Synced alpha, gamma from @shivaedev/skills 1.3.0.\nRemoved beta."],
			["skills in the repository", () => agentFolders(), { ...ALPHA_FOLDERS, ...GAMMA_FOLDERS, ".agents/skills/alpha/SKILL.md": NEW_ALPHA }],
			["check", () => check(), "The shared skills match @shivaedev/skills 1.3.0."],
		]);
	},
);

skills.it(
	"a repository that stops using shared skills keeps its own",
	[ownSkill(".agents/skills/own"), ownSkill(".claude/skills/local"), selected("alpha", "beta"), synced, nowSelects()],
	function* ({ agentFolders, sync }) {
		expect(yield* agentFolders()).toStrictEqual({ ...ALPHA_FOLDERS, ...BETA_FOLDERS, ...OWN_FOLDERS });

		const report = yield* sync();

		yield* outcomes([
			["report", () => Effect.succeed(report), "Synced no skills from @shivaedev/skills 1.2.0.\nRemoved alpha, beta."],
			["skills in the repository", () => agentFolders(), OWN_FOLDERS],
		]);
	},
);

skills.it(
	"a sync never replaces the repository's own skills: it names each one in the way and copies nothing",
	[ownSkill(".agents/skills/alpha"), ownSkill(".claude/skills/beta"), selected("alpha", "beta", "gamma")],
	function* ({ agentFolders, sync }) {
		const refusal = yield* sync();

		yield* outcomes([
			[
				"refusal",
				() => Effect.succeed(refusal),
				[
					"failed: shivaedev-skills sync would overwrite what .agents/skills/.shivaedev-skills.json does not list:",
					"- .agents/skills/alpha",
					"- .claude/skills/beta",
					'Rename or remove these, or drop the skill from "shivaedevSkills", then sync again.',
				].join("\n"),
			],
			["skills in the repository", () => agentFolders(), { ".agents/skills/alpha/SKILL.md": OWN_SKILL, ".claude/skills/beta/SKILL.md": OWN_SKILL }],
		]);
	},
);

skills.it(
	"a repository whose Claude folder is a link to the other one is told to separate them, and nothing is copied",
	[claudeFolderLinked, selected("alpha")],
	function* ({ agentFolders, sync }) {
		const refusal = yield* sync();

		yield* outcomes([
			[
				"refusal",
				() => Effect.succeed(refusal),
				"failed: .agents/skills and .claude/skills resolve to the same directory. Use separate directories, then sync again.",
			],
			["skills in the repository", () => agentFolders(), {}],
		]);
	},
);

skills.it(
	"a merge conflict in the manifest is repaired by doing what the error says",
	[selected("alpha"), synced, manifestConflicted],
	function* ({ agentFolders, check, remove, sync }) {
		expect(yield* sync()).toContain(
			"failed: .agents/skills/.shivaedev-skills.json is not a manifest this package wrote. Delete it and the folders it listed, then sync.",
		);

		yield* remove(".agents/skills/.shivaedev-skills.json", ".agents/skills/alpha");
		yield* sync();

		yield* outcomes([
			["skills in the repository", () => agentFolders(), ALPHA_FOLDERS],
			["check", () => check(), "The shared skills match @shivaedev/skills 1.2.0."],
		]);
	},
);
