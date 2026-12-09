import { ciEnvironment, unitFiles, vitestProjectsStory } from "#test/vitestProjectsStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const sharedModule = unitFiles(
	[
		{ content: "export const files: string[] = [];\n", path: "seen.ts" },
		...["first", "second"].map((name) => ({
			content: `import { it } from "vitest";\nimport { files } from "./seen.ts";\nit("records its file", () => {\n\tfiles.push(${JSON.stringify(name)});\n\tconsole.log(\`files seen: \${files.length}\`);\n});\n`,
			path: `${name}.test.ts`,
		})),
	],
	"two test files record themselves in a module they both import",
);

vitestProjectsStory.it(
	"test files that run on the same worker share one evaluation of the modules they import",
	[sharedModule, ciEnvironment("true")],
	function* ({ output, runsTestsInOneWorker }) {
		yield* runsTestsInOneWorker();

		yield* assertThat(yield* output(), (actual) => actual.toContain("files seen: 2"));
	},
);
