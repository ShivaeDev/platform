import { adapterImports } from "#rules/effect/adapterImports.ts";
import { effectBoundary } from "#rules/effect/boundary.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WORKSPACE = {
	"package.json": '{ "name": "@demo/workspace", "workspaces": ["packages/*"], "devDependencies": { "vitest": "*" } }',
	"packages/kit/package.json": '{ "name": "@demo/kit", "devDependencies": { "vitest": "*" }, "peerDependencies": { "vitest": "*" } }',
};

const TOOL_CONFIG = `import { defineConfig } from "vitest/config";
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";

const test = testProjects();
for (const project of test.projects ?? []) {
	if (typeof project === "object" && "test" in project && project.test?.name === "dom") {
		project.test.environment = fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts"));
	}
}

export default defineConfig({ test });
`;

const COMMAND = `import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Effect } from "effect";

const plan = Effect.sync(() => process.cwd());
`;

const HOSTED = {
	...WORKSPACE,
	"packages/kit/src/attempt.ts": `import process from "node:process";
import { fileURLToPath } from "node:url"; // reported
${COMMAND}if (fileURLToPath(import.meta.url) === process.argv[1]) {
	NodeRuntime.runMain(plan);
}
`,
	"packages/kit/src/cli.spec.ts": `import process from "node:process"; // reported
${COMMAND}NodeRuntime.runMain(plan);
`,
	"packages/kit/src/cli.ts": `#!/usr/bin/env node
import { readFileSync } from "node:fs"; // reported
import process from "node:process";
${COMMAND}`,
	"packages/kit/src/domEnvironment.config.ts": `import { fileURLToPath } from "node:url"; // reported
${TOOL_CONFIG}`,
	"packages/kit/src/plan.ts": `import process from "node:process";
${COMMAND}NodeRuntime.runMain(plan);
`,
	"packages/kit/src/run.ts": `import process from "node:process"; // reported
export const write = (line: string) => process.stdout.write(line);
`,
	"packages/kit/src/start.ts": `import process from "node:process"; // reported
${COMMAND}export function start() {
	NodeRuntime.runMain(plan);
}
`,
	"packages/kit/vitest.config.ts": `import { fileURLToPath } from "node:url";\n${TOOL_CONFIG}`,
	"vitest.config.ts": `import { fileURLToPath } from "node:url";\n${TOOL_CONFIG}`,
};

ruleStory.it(
	"effect/adapter-imports accepts Node imports in a config at a package's root and node:process where a program starts, and reports them everywhere else",
	[repositoryShows(HOSTED)],
	function* ({ check, marked }) {
		yield* check(adapterImports);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(HOSTED));
	},
);

const LOADED = {
	...WORKSPACE,
	"packages/kit/src/loader.config.ts": `export default async function workspace() { // reported: async function
	const { default: config } = await import("./other.config.ts"); // reported: await
	if (config === undefined) {
		throw new Error("expected a config"); // reported: throw statement
	}
	return config;
}
`,
	"packages/kit/vitest.config.ts": `export default async function workspace() {
	const { default: config } = await import("./other.config.ts");
	if (config === undefined) {
		throw new Error("expected a config");
	}
	return config;
}
`,
};

ruleStory.it(
	"effect/boundary accepts Promise syntax in a config at a package's root and reports it in a config deeper in src/",
	[repositoryShows(LOADED)],
	function* ({ check, marked }) {
		yield* check(effectBoundary);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(LOADED));
	},
);
