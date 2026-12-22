import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { written } from "#test/edits.ts";
import { changeset, starting } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const HOOK = `import { Effect, FileSystem } from "effect";
export default ({ root, plan }) => Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const { version } = JSON.parse(yield* fs.readFileString(\`\${root}/packages/dev/package.json\`));
	yield* fs.writeFileString(\`\${root}/hook.txt\`, \`planned \${plan.releases[0].to}, found \${version}\`);
});
`;

workspace.it(
	"the releases command prints the plan as JSON, applies it with the repository's hooks and exits with 1 on a refusal",
	[
		changeset("fix", { "@test/dev": "patch" }, "### Fixed\n\n- A fix.\n"),
		starting(written(".changeset/recordVersion.ts", HOOK)),
		starting(written(".changeset/changesets.config.ts", 'import hook from "./recordVersion.ts";\nexport default { hooks: [hook] };\n')),
	],
	function* ({ read, types }) {
		const plan = yield* types(["plan", "--json"]);
		const apply = yield* types(["apply"]);
		const check = yield* types(["check"]);

		expect(JSON.parse(plan.stdout)).toStrictEqual({
			changesets: [{ name: "fix.md", text: '---\n"@test/dev": patch\n---\n\n### Fixed\n\n- A fix.\n' }],
			releases: [{ bump: "patch", directory: "packages/dev", from: "1.0.0", name: "@test/dev", to: "1.0.1" }],
		});
		yield* outcomes([
			[
				"apply",
				apply,
				{
					exitCode: 0,
					stderr: "",
					stdout: "No breaking changes or new or stricter quality rules in this release.\n@test/dev: 1.0.0 -> 1.0.1 (patch)\n",
				},
			],
			["what the hook found", () => read("hook.txt"), "planned 1.0.1, found 1.0.1"],
			[
				"check",
				check,
				{
					exitCode: 1,
					stderr: "releases: A release needs deleted pending changesets from the base; restore versions and run releases apply.\n",
					stdout: "",
				},
			],
		]);
	},
);
