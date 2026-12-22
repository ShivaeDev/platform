import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeFormatted, compilerInstalled, effectInstalled, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const CONFIG = `import { join } from "node:path";
import { TypeFlags } from "@typescript/native/sync";
import { Effect, Schema } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { defineConfig } from "@shivaedev/quality/config.ts";
import { defineRule } from "@shivaedev/quality/rule.ts";

const noLog = defineRule({
	check: ({ sources }) => sources.filter((file) => file.text.includes("console.log")).map((file) => ({ file: file.path, message: "logs to the console." })),
	description: "Log through the logger.",
	id: "local/no-console-log",
});
const paths = defineRule({
	check: ({ root }) => [{ file: "./src/dotted.ts", message: "dotted" }, { file: join(root, "src/absolute.ts"), message: "absolute" }, { file: "src\\\\backslashed.ts", message: "backslashed" }],
	description: "Names files three ways.",
	id: "local/paths",
});
const typedExports = defineRule({
	check: ({ root, sources }) => Effect.scoped(Effect.gen(function* () {
		const compiler = yield* Compiler;
		const { checker, program } = yield* compiler.packageProgram(root, ".", sources);
		return sources.flatMap((file) => {
			const source = program.getSourceFile(join(root, file.path));
			const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
			return (module === undefined ? [] : checker.getExportsOfModule(module))
				.filter((exported) => (checker.getTypeOfSymbol(exported).flags & TypeFlags.Any) !== 0)
				.map((exported) => ({ file: file.path, message: exported.name + " is any." }));
		});
	})),
	description: "Exports carry a known type.",
	id: "local/typed-exports",
});
const limit = (id: string) => defineRule({
	check: ({ options, readText, sources }) => Effect.gen(function* () {
		const notes = yield* readText("notes.md");
		const absent = yield* readText("absent.md");
		return [{ file: "notes.md", message: sources.length + " files against " + options.max + ", " + notes?.trim() + ", " + String(absent) }];
	}),
	description: "Compares the number of files with its option.",
	id,
	options: Schema.toStandardSchemaV1(Schema.Struct({ max: Schema.NumberFromString.pipe(Schema.withDecodingDefaultKey(Effect.succeed("2"))) })),
});

export default defineConfig({
	local: [noLog, paths, typedExports, limit("local/default"), limit("local/given")],
	rules: { "local/given": { options: { max: "5" } } },
	sources: ["src"],
});
`;

repositoryStory.it(
	"rules of the repository's own config report beside the built-in ones, with their options, the file system and the TypeScript compiler",
	[
		qualityInstalled(),
		effectInstalled(),
		compilerInstalled(),
		repositoryHas(
			{ content: CONFIG, path: "quality.config.ts" },
			{ content: "written down\n", path: "notes.md" },
			{ content: 'console.log("ready");\n', path: "src/log.ts" },
			{ content: 'export const limit = JSON.parse("3");\nexport const name = "ready";\n', path: "src/limit.ts" },
		),
		biomeFormatted(),
	],
	function* ({ outcome, runs, stdout }) {
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["lint", () => outcome(), "rejected"],
				[
					"a finding with the exception that would allow it",
					() => stdout(),
					expect.stringContaining(
						'error local/no-console-log (1)\n  Log through the logger.\n  src/log.ts  logs to the console. For a permanent exception, add to exceptions in quality.config.ts: {"files":["src/log.ts"],"reason":"Explain why this exception is permanent.","rules":["local/no-console-log"]}.',
					),
				],
				...["dotted", "absolute", "backslashed"].map(
					(form) => [`a file whose path is ${form}`, () => stdout(), expect.stringContaining(`  src/${form}.ts  ${form}`)] as const,
				),
				[
					"a finding from types",
					() => stdout(),
					expect.stringContaining("error local/typed-exports (1)\n  Exports carry a known type.\n  src/limit.ts  limit is any."),
				],
				["the default of an option", () => stdout(), expect.stringContaining("2 files against 2, written down, undefined")],
				["an option from the config", () => stdout(), expect.stringContaining("2 files against 5, written down, undefined")],
			]),
		);
	},
	CLI_TIMEOUT,
);
