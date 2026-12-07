import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas as cliRepositoryHas, qualityInstalled, repositoryStory } from "#test/repositoryStory.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { unusedWorktree } from "#test/unusedWorktree.ts";
import { assertThat } from "#testing/assertThat.ts";

repositoryStory.it(
	"quality surfaces knip's exit code and its failure to load a tool config without a schema error",
	[
		qualityInstalled(),
		cliRepositoryHas(
			{
				content: '{"name":"broken-app","type":"module","scripts":{"start":"node src/main.ts","test":"vitest"},"devDependencies":{"vitest":"5.1.2"}}',
				path: "package.json",
			},
			{ content: 'throw new Error("broken vitest config");', path: "vitest.config.ts" },
			{ content: "console.log(1);", path: "src/main.ts" },
		),
	],
	function* ({ runs, stdout }) {
		const answer = yield* runs("lint");

		yield* assertThat(answer.outcome, (actual) => actual.toBe("rejected"));
		const error = yield* stdout();
		yield* assertThat(error, (actual) => actual.toContain("knip exited 2 inconsistently with its report:"));
		yield* assertThat(error, (actual) => actual.toContain("Error loading vitest.config.ts (broken vitest config)"));
		yield* assertThat(error, (actual) => actual.not.toContain("SchemaError"));
	},
);

ruleStory.it(
	"code/unused uses the nested worktree's TypeScript config independently of the parent checkout and process cwd",
	[
		repositoryHas(
			{ content: "node_modules/\n.worktrees/\n", path: ".gitignore" },
			{ content: '{"name":"app","type":"module","scripts":{"start":"node src/main.ts"}}', path: "package.json" },
			{ content: '{"compilerOptions":{"paths":{"#app/*":["./src/*"]}},"include":["src"]}', path: "tsconfig.json" },
			{ content: 'import { value } from "#app/value.ts"; console.log(value);', path: "src/main.ts" },
			{ content: "export const value = 1;", path: "src/value.ts" },
		),
		unusedWorktree(),
	],
	function* ({ check, findings }) {
		yield* check(unusedCode, undefined, ".worktrees/app");

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	},
);
