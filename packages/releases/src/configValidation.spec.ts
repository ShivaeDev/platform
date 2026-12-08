import { expect } from "@effect/vitest";
import { CORE } from "#test/fixture.ts";
import { configured, directoryInstructions, renamed } from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

for (const { config, description, refusal } of [
	{ config: "null", description: "exports null", refusal: ".changeset/changesets.config.ts: export a config object with defineConfig." },
	{
		config: '{ hooks: ["echo hello"] }',
		description: "configures a shell string as a hook",
		refusal: ".changeset/changesets.config.ts: hooks must be Effect functions, not shell strings.",
	},
]) {
	workspace.it(
		`apply refuses a config that ${description} and explains the expected shape`,
		[configured(description, `export default ${config};\n`)],
		function* ({ apply }) {
			expect(yield* apply()).toBe(`refused: ${refusal}`);
		},
	);
}

workspace.it(`check refuses two workspace packages named ${CORE}`, [renamed("@test/dev", CORE)], function* ({ check }) {
	expect(yield* check()).toBe("refused: Workspace package names must be unique; fix package.json names.");
});

workspace.it("plan reads .changeset/README.md as instructions, not as a changeset", [directoryInstructions], function* ({ plan }) {
	expect(yield* plan()).toStrictEqual(["No pending releases."]);
});
